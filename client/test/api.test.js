import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotesApi, resolveApiBase } from '../src/api.js';
import { readFileSync } from 'node:fs';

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

test('production builds use the same-origin API proxy even with a stale remote API URL', () => {
  assert.equal(resolveApiBase({ PROD: true, VITE_API_URL: 'https://old-api.example/api' }), '/api');
  assert.equal(resolveApiBase({ PROD: false, VITE_API_URL: 'http://localhost:5000/api/' }), 'http://localhost:5000/api');
});

test('Vercel rewrite preserves the backend API path', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(config.rewrites, [{
    source: '/api/:path*',
    destination: 'https://notegrid-api.vercel.app/api/:path*'
  }]);
});
