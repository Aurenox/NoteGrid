import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDatabase, databaseErrorMessage } from './database.js';

const port = Number(process.env.PORT || 5000);
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map(origin => origin.trim()).filter(Boolean);

async function start() {
  const connection = await connectDatabase();
  console.log('MongoDB connected:', connection.name);
  const server = createApp({ origins, databaseReady: () => mongoose.connection.readyState === 1 })
    .listen(port, () => console.log('NoteGrid API running on port ' + port));
  const shutdown = () => server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(async error => {
  console.error(databaseErrorMessage(error));
  await mongoose.disconnect();
  process.exitCode = 1;
});
