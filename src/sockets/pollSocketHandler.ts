import { Server, Socket } from 'socket.io';
import pollService from '../services/pollService';

export function registerSocketHandlers(socket: Socket, io: Server) {
  socket.on('teacher_joined', async ({ id }: { id: string }, callback?: (resp: any) => void) => {
    try {
      await pollService.teacherJoined(id, socket.id);
      // Notify other connected clients that a teacher is online
      try {
        io.emit('teacher_online', { socketId: socket.id });
      } catch (emitErr) {
        console.error('Error emitting teacher_online:', emitErr);
      }
      if (typeof callback === 'function') callback({ ok: true, socketId: socket.id });
    } catch (err) {
      console.error('Error in teacher_joined handler:', err);
      if (typeof callback === 'function') callback({ ok: false, error: 'Unable to complete teacher join' });
      socket.emit('server_error', { message: 'Unable to complete teacher join. Try again later.' });
    }
  });

  socket.on('student_joined', async ({ id, name }: { id: string; name: string }) => {
    try {
      await pollService.studentJoined({ id, name, socketId: socket.id }, io);
    } catch (err) {
      console.error('Error in student_joined handler:', err);
      socket.emit('server_error', { message: 'Unable to join as student. Try again later.' });
    }
  });

  socket.on('chat_message', async (msgData: any) => {
    try {
      await pollService.handleChatMessage(msgData, socket, io);
    } catch (err) {
      console.error('Error in chat_message handler:', err);
      socket.emit('server_error', { message: 'Unable to send chat message.' });
    }
  });

  socket.on('get_chat_history', async () => {
    try {
      const history = await pollService.getChatHistory();
      socket.emit('chat_history', history);
    } catch (err) {
      console.error('Error fetching chat history:', err);
      socket.emit('server_error', { message: 'Unable to fetch chat history. Try again later.' });
    }
  });

  socket.on('kick_student', async (id: string, studentSocketId: string) => {
    try {
      await pollService.kickStudent(id, studentSocketId, io);
    } catch (err) {
      console.error('Error in kick_student handler:', err);
      socket.emit('server_error', { message: 'Unable to kick student. Try again later.' });
    }
  });

  socket.on('create_poll', async (payload: any) => {
    try {
      await pollService.createPoll(payload, io);
    } catch (err) {
      console.error('Error in create_poll handler:', err);
      socket.emit('server_error', { message: 'Unable to create poll. Try again later.' });
    }
  });

  socket.on('submit_answer', async (payload: { id: string; option: number }) => {
    try {
      await pollService.submitAnswer(payload, io);
    } catch (err) {
      console.error('Error in submit_answer handler:', err);
      socket.emit('server_error', { message: 'Unable to submit answer. Try again later.' });
    }
  });

  socket.on('disconnect', async () => {
    try {
      await pollService.handleDisconnect(socket.id);
    } catch (err) {
      console.error('Error in disconnect handler:', err);
    }
  });
}

export default registerSocketHandlers;
