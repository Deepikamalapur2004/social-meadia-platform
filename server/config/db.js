import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

const connectDB = async () => {
  try {
    const connUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/social_media_db';
    
    // Set mongoose connection options
    mongoose.set('strictQuery', false);

    try {
      // Try connecting to provided MONGO_URI with a 2-second timeout
      const conn = await mongoose.connect(connUri, {
        serverSelectionTimeoutMS: 2500
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (err) {
      console.warn('Could not connect to external MongoDB instance. Starting MongoDB Memory Server...');
      mongoMemoryServer = await MongoMemoryServer.create();
      const uri = mongoMemoryServer.getUri();
      const conn = await mongoose.connect(uri);
      console.log(`MongoDB Memory Server Connected: ${conn.connection.host}`);
    }
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
