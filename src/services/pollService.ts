import { Server, Socket } from 'socket.io';
import dbService from './dbService';

// Local in-memory fallbacks (replace deprecated `dataStore` module)
let localPoll: any = null;
const localQuestionHistory: any[] = [];
const localChatHistory: any[] = [];
const localStudents: Record<string, { id: string; name: string; answered: boolean; socketId: string }> = {};
let teacherSocketId: string | null = null;

interface PollPayload {
  question: string;
  options: string[];
  duration: number;
}

const pollService = {
  async teacherJoined(id: string, socketId: string) {
    try {
      await dbService.upsertTeacher(id, socketId);
      console.log(`Teacher joined (db): ${id}`);
      teacherSocketId = socketId;
    } catch (err) {
      // On DB failure, do not persist to local storage — just log and return an error state
      console.error('teacherJoined failed:', err);
    }
  },

  async studentJoined(payload: { id: string; name: string; socketId: string }, io: Server) {
    try {
      await dbService.upsertStudent(payload.id, payload.name, payload.socketId);

      // If there's an active poll, send it to the newly joined student
      const currentPoll = await dbService.getActivePoll();
      if (currentPoll) io.to(payload.socketId).emit('new_poll', currentPoll);
      console.log(`Student joined (db): ${payload.name} (${payload.socketId})`);
    } catch (err) {
      console.error('studentJoined failed:', err);
      try {
        io.to(payload.socketId).emit('server_error', { message: 'Unable to register student due to server error' });
      } catch (e) {
        console.error('Error emitting server_error to student after join failure', e);
      }
    }
  },

  async handleChatMessage(msgData: any, socket: Socket, io: Server) {
    try {
      await dbService.createChatMessage(msgData.sender, msgData.message);

      const short = (s: string) => (s.length > 30 ? `${s.substring(0, 30)}...` : s);
      const notify = { sender: msgData.sender, message: short(msgData.message) };

      const teacher = await dbService.getTeacher();
      if (teacher?.socketId && socket.id !== teacher.socketId) io.to(teacher.socketId).emit('chat_notify', notify);

      const students = await dbService.getStudents();
      for (const stud of students) {
        if (stud.socketId && stud.socketId !== socket.id) io.to(stud.socketId).emit('chat_notify', notify);
      }

      io.emit('chat_message', msgData);
    } catch (err) {
      // On DB failure, do NOT persist locally — send an error back to the sender
      console.error('handleChatMessage failed:', err);
      try {
        socket.emit('server_error', { message: 'Unable to save chat message. Try again later.' });
        if (teacherSocketId) io.to(teacherSocketId).emit('server_error', { message: 'Realtime chat messages are temporarily unavailable.' });
      } catch (e) {
        console.error('Error emitting server_error after chat failure', e);
      }
    }
  },

  async getChatHistory(limit = 50) {
    try {
      return await dbService.getChatMessages(limit);
    } catch (err) {
      console.error('getChatHistory failed:', err);
      // Signal failure to caller by throwing so socket handler can emit an error
      throw new Error('Unable to fetch chat history');
    }
  },

  async kickStudent(id: string, studentSocketId: string, io: Server) {
    try {
      const teacher = await dbService.getTeacher();
      console.log(`Kick requested for studentId=${id} studentSocketId=${studentSocketId} teacherSocketId=${teacher?.socketId}`);
      await dbService.deleteStudentById(id);
      if (studentSocketId && studentSocketId !== teacher?.socketId) {
        io.to(studentSocketId).emit('kicked');
        io.sockets.sockets.get(studentSocketId)?.disconnect(true);
      } else {
        console.warn('Kick requested for a socket equal to teacher or missing; skipping socket disconnect');
      }
    } catch (err) {
      console.error('kickStudent failed:', err);
      try {
        if (studentSocketId) io.to(studentSocketId).emit('server_error', { message: 'Unable to kick student due to server error' });
      } catch (e) {
        console.error('Error emitting server_error after kick failure', e);
      }
    }
  },

  async createPoll(payload: PollPayload, io: Server) {
    const startTime = Date.now();
    try {
      const answers: Record<string, number> = {};
      for (let i = 0; i < payload.options.length; i++) answers[String(i)] = 0;

      const pollDoc = await dbService.createPoll(payload.question, payload.options, payload.duration);

      // notify students
      const students = await dbService.getStudents();
      for (const stud of students) if (stud.socketId) io.to(stud.socketId).emit('new_poll', pollDoc);

      // close poll after duration
      setTimeout(async () => {
        try {
          const updated = await dbService.closePoll(pollDoc._id);
          io.emit('poll_results', updated?.answers || {});
        } catch (err) {
          console.error('Error closing poll:', err);
        }
      }, payload.duration * 1000);
    } catch (err) {
      console.error('createPoll failed:', err);
      try {
        io.emit('server_error', { message: 'Unable to create poll at the moment. Try again later.' });
      } catch (e) {
        console.error('Error emitting server_error after createPoll failure', e);
      }
    }
  },

  async submitAnswer(payload: { id: string; option: number }, io: Server) {
    try {
      const poll = await dbService.getActivePoll();
      if (!poll) return;

      // increment the answer count atomically
      // increment the answer count atomically
      await dbService.incrementPollAnswer((poll as any)._id, payload.option);

      // mark student answered
      await dbService.markStudentAnswered(payload.id);

      const updated = await dbService.getPollById((poll as any)._id);
      const teacher = await dbService.getTeacher();
      if (teacher?.socketId) io.to(teacher.socketId).emit('live_results', updated?.answers || {});
    } catch (err) {
      console.error('submitAnswer failed:', err);
      try {
        io.emit('server_error', { message: 'Unable to submit answer at the moment. Try again later.' });
      } catch (e) {
        console.error('Error emitting server_error after submitAnswer failure', e);
      }
    }
  },

  async handleDisconnect(socketId: string) {
    try {
      const teacher = await dbService.getTeacherBySocket(socketId);
      if (teacher) {
        await dbService.deleteTeacherBySocket(socketId);
        console.log('Teacher disconnected (db):', socketId);

        // When teacher is removed, also clear persisted chat and poll history
        try {
          await dbService.deleteAllChatMessages();
          await dbService.deleteAllPolls();
          // clear in-memory copies as well
          localChatHistory.length = 0;
          localQuestionHistory.length = 0;
          console.log('Cleared chat and poll history after teacher disconnect');
        } catch (cleanupErr) {
          console.error('Error clearing chat/poll history after teacher disconnect', cleanupErr);
        }

        return;
      }

      await dbService.deleteStudentBySocket(socketId);
      console.log('Client disconnected (db):', socketId);
    } catch (err) {
      // On DB error during disconnect handling, do not attempt local cleanup; just log the error
      console.error('handleDisconnect encountered an error while processing disconnect:', err);
    }
  },
};

export default pollService;
