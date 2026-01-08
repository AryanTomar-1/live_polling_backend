import mongoose, { Document, Schema } from 'mongoose';

export interface IStudent extends Document {
  studentId: string;
  name: string;
  socketId: string;
  answered: boolean;
}

const StudentSchema: Schema = new Schema<IStudent>({
  studentId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  socketId: { type: String, required: true },
  answered: { type: Boolean, default: false },
});

const Student = mongoose.models.Student || mongoose.model<IStudent>('Student', StudentSchema);
export default Student;
