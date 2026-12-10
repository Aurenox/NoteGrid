import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotesApi } from '../src/api.js';

test('calls the correct REST endpoint and serializes note mutations', async () => {
  const calls = [];
  const api = createNotesApi({ baseUrl: 'http://test/api', fetcher: async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ id: 'test' }), { status: 200 });
  }});
  const data = { title: 'Study notes', category: 'Study', pinned: false };
  await api.list();
  await api.create(data);
  await api.update('abc', data);
  assert.deepEqual(calls.map(c => [c.url, c.options.method]), [
    ['http://test/api/notes', 'GET'], ['http://test/api/notes', 'POST'], ['http://test/api/notes/abc', 'PUT']
  ]);
  assert.deepEqual(JSON.parse(calls[1].options.body), data);
});
test('handles delete responses without trying to parse an empty body', async () => {
  const api = createNotesApi({ fetcher: async () => new Response(null, { status: 204 }) });
  assert.equal(await api.remove('example'), null);
});
test('preserves backend validation messages and reports network failures', async () => {
  const invalidApi = createNotesApi({ fetcher: async () => new Response(JSON.stringify({ message: 'Title is required.' }), { status: 400 }) });
  await assert.rejects(() => invalidApi.create({}), /Title is required/);
  const offline = createNotesApi({ fetcher: async () => { throw new TypeError('Network failure'); } });
  await assert.rejects(() => offline.list(), /Cannot connect/);
});
