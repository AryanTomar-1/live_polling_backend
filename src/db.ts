import mongoose from 'mongoose';
import dbService from './services/dbService';
const MONGODB_URI = process.env.MONGODB_URI_PROD || 'mongodb://localhost:27017/live-polling';

export async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      // useNewUrlParser and useUnifiedTopology are defaults in mongoose >=6
    });
    console.log('Connected to MongoDB');
    dbService.resetDatabase();
  } catch (err) {
    console.error('MongoDB connection error:', err);
    throw err;
  }
}

export default mongoose;
