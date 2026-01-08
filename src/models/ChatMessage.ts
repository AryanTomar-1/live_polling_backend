import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage extends Document {
  sender: string;
  message: string;
  timestamp: Date;
}

const ChatMessageSchema: Schema = new Schema<IChatMessage>({
  sender: { type: String, required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: () => new Date() },
});

const ChatMessage = mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);
export default ChatMessage;
