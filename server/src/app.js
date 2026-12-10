import express from 'express';
import cors from 'cors';
import { createNotesRouter } from './routes/notes.js';
import { noteRepository } from './repositories/noteRepository.js';

export function createApp({ repository = noteRepository, origins = ['http://localhost:5173', 'http://127.0.0.1:5173'], databaseReady = () => true } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({
    origin(origin, callback) {
      callback(null, !origin || origins.includes(origin));
    }
  }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => databaseReady() ? res.json({ status: 'ok' }) : res.status(503).json({ status: 'unavailable' }));
  app.use('/api/notes', (_req, res, next) => databaseReady() ? next() : res.status(503).json({ message: 'Database temporarily unavailable.' }), createNotesRouter(repository));
  app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid note data.' });
    console.error('Request failed:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });

  return app;
}

