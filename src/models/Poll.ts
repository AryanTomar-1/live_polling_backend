import mongoose, { Document, Schema } from 'mongoose';

export interface IPoll extends Document {
  question: string;
  options: string[];
  answers: Map<string, number> | Record<number, number>;
  active: boolean;
  startTime: number;
  duration: number;
  createdAt: Date;
}

const PollSchema: Schema = new Schema<IPoll>(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    answers: { type: Map, of: Number, default: {} },
    active: { type: Boolean, default: true },
    startTime: { type: Number, required: true },
    duration: { type: Number, required: true },
  },
  { timestamps: { createdAt: 'createdAt' } }
);

const Poll = mongoose.models.Poll || mongoose.model<IPoll>('Poll', PollSchema);
export default Poll;
