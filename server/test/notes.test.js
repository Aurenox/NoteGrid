import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createNotesApi } from '../../client/src/api.js';
import Note from '../src/models/Note.js';
import { validateNote } from '../src/routes/notes.js';
import { createApp } from '../src/app.js';

test('normalizes note fields and ignores unknown input', () => {
  const result = validateNote({ title: '  My note  ', tags: ['todo', ' todo ', ''], unknown: 'ignored' });
  assert.deepEqual(result.data, { title: 'My note', content: '', category: 'Personal', tags: ['todo'], pinned: false });
});

test('rejects invalid notes', () => {
  for (const input of [null, [], {}, { title: ' ' }, { title: 'x'.repeat(121) }, { title: 'Test', category: 'Unknown' }, { title: 'Test', tags: 'not an array' }, { title: 'Test', pinned: 1 }, { title: 'Test', content: 42 }]) {
    assert.ok(validateNote(input).error);
  }
});

test('Mongoose model validates and serializes note IDs', () => {
  const note = new Note({ title: 'Test', category: 'Study', tags: ['mern'] });
  assert.equal(note.validateSync(), undefined);
  const data = note.toJSON();
  assert.equal(data.id, note._id.toString());
  assert.equal(data._id, undefined);
  assert.equal(data.pinned, false);
  assert.ok(new Note({ title: '', category: 'Unknown' }).validateSync());
  assert.ok(Note.schema.indexes().some(([fields]) => fields.category === 1));
});

test('REST API supports the note lifecycle and rejects malformed requests', async (t) => {
  const notes = new Map();
  const repository = {
    list: async () => [...notes.values()],
    get: async id => notes.get(id),
    create: async data => {
      const note = { ...data, id: new mongoose.Types.ObjectId().toString() };
      notes.set(note.id, note);
      return note;
    },
    update: async (id, data) => {
      if (!notes.has(id)) return null;
      const note = { ...notes.get(id), ...data };
      notes.set(id, note);
      return note;
    },
    remove: async id => {
      const note = notes.get(id);
      notes.delete(id);
      return note;
    },
  };
  const server = createApp({ repository }).listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (path, method = 'GET', data) => fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json' },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {})
  });
  assert.equal((await request('/api/health')).status, 200);
  assert.equal((await request('/api/notes', 'POST', { title: '' })).status, 400);
  const created = await request('/api/notes', 'POST', { title: 'First note', category: 'Study', tags: ['test'] });
  assert.equal(created.status, 201);
  const note = await created.json();
  const path = '/api/notes/' + note.id;
  assert.equal((await (await request('/api/notes')).json()).length, 1);
  assert.equal((await (await request(path)).json()).title, 'First note');
  const updated = await request(path, 'PUT', { title: 'Updated', category: 'Work', pinned: true });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).pinned, true);
  assert.equal((await request('/api/notes/bad-id')).status, 400);
  assert.equal((await request(path, 'DELETE')).status, 204);
  assert.equal((await request(path)).status, 404);
  assert.deepEqual(await (await request('/api/notes')).json(), []);
  // Exercise the browser API module against the actual Express routes.
  const api = createNotesApi({ baseUrl: base + '/api' });
  const saved = await api.create({ title: 'From the client', category: 'Personal' });
  assert.equal((await api.list())[0].id, saved.id);
  const changed = await api.update(saved.id, { title: 'Updated by client', pinned: true });
  assert.equal(changed.pinned, true);
  await api.remove(saved.id);
  assert.deepEqual(await api.list(), []);
});

