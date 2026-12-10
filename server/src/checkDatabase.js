import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase, databaseErrorMessage } from './database.js';

try {
  const connection = await connectDatabase();
  console.log('MongoDB connection verified for database:', connection.name);
} catch (error) {
  console.error(databaseErrorMessage(error));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
