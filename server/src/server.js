import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 5000);
const uri = process.env.MONGODB_URI;
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map(origin => origin.trim()).filter(Boolean);

async function start() {
  if (!uri) throw new Error('Set MONGODB_URI in your .env file first.');
  await mongoose.connect(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected');
  const server = createApp({ origins }).listen(port, () => console.log('NoteGrid API running on port ' + port));
  const shutdown = () => server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(error => {
  console.error('Unable to start NoteGrid API:', error.message);
  process.exitCode = 1;
});
