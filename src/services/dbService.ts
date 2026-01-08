import { Types } from 'mongoose';
import Student, { IStudent } from '../models/Student';
import Teacher, { ITeacher } from '../models/Teacher';
import Poll, { IPoll } from '../models/Poll';
import ChatMessage, { IChatMessage } from '../models/ChatMessage';

const dbService = {
  // Teacher
  async upsertTeacher(teacherId: string, socketId: string) {
    return Teacher.findOneAndUpdate({ teacherId }, { teacherId, socketId }, { upsert: true, new: true }).lean<ITeacher | null>().exec();
  },

  async getTeacher() {
    return Teacher.findOne().lean<ITeacher | null>().exec();
  },

  async getTeacherBySocket(socketId: string) {
    return Teacher.findOne({ socketId }).lean<ITeacher | null>().exec();
  },

  async deleteTeacherBySocket(socketId: string) {
    console.log('Deleting teacher by socketId:', socketId);
    dbService.deleteAllChatMessages();
    dbService.deleteAllPolls();
    return Teacher.deleteOne({ socketId }).exec();
  },

  async markStudentAnswered(studentId: string) {
    return Student.findOneAndUpdate({ studentId }, { answered: true }).exec();
  },

  // Student
  async upsertStudent(studentId: string, name: string, socketId: string) {
    return Student.findOneAndUpdate({ studentId }, { studentId, name, socketId, answered: false }, { upsert: true, new: true }).lean<IStudent | null>().exec();
  },

  async getStudents() {
    return Student.find().lean<IStudent[]>().exec();
  },

  async deleteStudentById(studentId: string) {
    console.log('Deleting student by studentId:', studentId);
    return Student.deleteOne({ studentId }).exec();
  },

  async deleteStudentBySocket(socketId: string) {
    return Student.deleteOne({ socketId }).exec();
  },

  // Chat
  async createChatMessage(sender: string, message: string) {
    return ChatMessage.create({ sender, message });
  },

  async getChatMessages(limit = 50) {
    return ChatMessage.find().sort({ timestamp: -1 }).limit(limit).lean<IChatMessage[]>().exec();
  },

  // Polls
  async createPoll(question: string, options: string[], duration: number) {
    const answers: Record<string, number> = {};
    for (let i = 0; i < options.length; i++) answers[String(i)] = 0;

    return Poll.create({ question, options, answers, active: true, startTime: Date.now(), duration });
  },

  async getActivePoll() {
    return Poll.findOne({ active: true }).lean<IPoll | null>().exec();
  },

  async closePoll(pollId: Types.ObjectId | string) {
    return Poll.findByIdAndUpdate(pollId, { active: false }, { new: true }).lean<IPoll | null>().exec();
  },

  async incrementPollAnswer(pollId: Types.ObjectId | string, option: number) {
    const key = `answers.${option}`;
    return Poll.updateOne({ _id: pollId }, { $inc: { [key]: 1 } }).exec();
  },

  async getPollById(pollId: Types.ObjectId | string) {
    return Poll.findById(pollId).lean<IPoll | null>().exec();
  },

  async getAllPolls() {
    return Poll.find().sort({ createdAt: -1 }).lean<IPoll[]>().exec();
  },

  // destructive ops
  async deleteAllChatMessages() {
    console.log('Deleting all chat messages');
    return ChatMessage.deleteMany({}).exec();
  },

  async deleteAllPolls() {
    console.log('Deleting all polls');
    return Poll.deleteMany({}).exec();
  },

  async resetDatabase() { // because of that project consider only one teacher and many students if server is reset then 
    // socket ids are lost so we need to clear the teacher database
    // if teacher reconnects a new entry will be created
    // if teacher data is reset then all remaining data have not much meaning
    console.log('Resetting database: deleting all students, teachers, polls, and chat messages');
    await Student.deleteMany({}).exec();
    await Teacher.deleteMany({}).exec();
    await Poll.deleteMany({}).exec();
    await ChatMessage.deleteMany({}).exec();
  }
};

export default dbService;
