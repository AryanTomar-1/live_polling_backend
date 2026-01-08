import mongoose, { Document, Schema } from 'mongoose';

export interface ITeacher extends Document {
  teacherId: string;
  socketId: string;
}

const TeacherSchema: Schema = new Schema<ITeacher>({
  teacherId: { type: String, required: true, unique: true },
  socketId: { type: String, required: true },
});

const Teacher = mongoose.models.Teacher || mongoose.model<ITeacher>('Teacher', TeacherSchema);
export default Teacher;
