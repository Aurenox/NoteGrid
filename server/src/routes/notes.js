import { Router } from 'express';
import { categories } from '../models/Note.js';

export function validateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'A note object is required.' };
  const { title, content = '', category = 'Personal', tags = [], pinned = false } = body;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) return { error: 'Title must contain 1 to 120 characters.' };
  if (typeof content !== 'string' || content.length > 20000) return { error: 'Content must be a string of up to 20,000 characters.' };
  if (!categories.includes(category)) return { error: 'Choose a valid category.' };
  if (!Array.isArray(tags) || tags.length > 20 || tags.some(tag => typeof tag !== 'string' || tag.trim().length > 40)) return { error: 'Use up to 20 tags, each at most 40 characters.' };
  if (typeof pinned !== 'boolean') return { error: 'Pinned must be true or false.' };
  return { data: { title: title.trim(), content: content.trim(), category, tags: [...new Set(tags.map(tag => tag.trim()).filter(Boolean))], pinned } };
}

export function createNotesRouter(repository) {
  const router = Router();

  router.param('id', (req, res, next, id) => {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) return res.status(400).json({ message: 'Invalid note ID.' });
    next();
  });

  router.get('/', async (_req, res) => {
    res.json(await repository.list());
  });

  router.get('/:id', async (req, res) => {
    const note = await repository.get(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    res.json(note);
  });

  router.post('/', async (req, res) => {
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ message: error });
    const note = await repository.create(data);
    res.status(201).json(note);
  });

  router.put('/:id', async (req, res) => {
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ message: error });
    const note = await repository.update(req.params.id, data);
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    res.json(note);
  });

  router.delete('/:id', async (req, res) => {
    const note = await repository.remove(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    res.status(204).end();
  });

  return router;
}
