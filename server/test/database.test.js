import test from 'node:test';
import assert from 'node:assert/strict';
import { readDatabaseConfig, databaseErrorMessage } from '../src/database.js';
import { createApp } from '../src/app.js';

test('database config accepts local and Atlas URIs', () => {
  assert.deepEqual(readDatabaseConfig({ MONGODB_URI: 'mongodb://localhost:27017' }), { uri: 'mongodb://localhost:27017', dbName: 'notegrid' });
  const uri = 'mongodb+srv://user:password@cluster.example.net/';
  assert.equal(readDatabaseConfig({ MONGODB_URI: uri, MONGODB_DATABASE: 'workspace' }).dbName, 'workspace');
});
test('rejects missing, invalid or placeholder database settings', () => {
  for (const uri of ['', 'http://example.com', 'mongodb+srv://user:<password>@cluster.example.net/']) {
    assert.throws(() => readDatabaseConfig({ MONGODB_URI: uri }));
  }
  assert.throws(() => readDatabaseConfig({ MONGODB_URI: 'mongodb://localhost', MONGODB_DATABASE: 'bad/name' }));
});
test('database errors do not include raw driver connection details', () => {
  const error = new Error('secret credentials and connection details');
  error.name = 'MongoServerError'; error.code = 18;
  assert.match(databaseErrorMessage(error), /authentication failed/);
  assert.doesNotMatch(databaseErrorMessage(error), /secret/);
});
test('API reports unavailable database status without querying notes', async (t) => {
  const server = createApp({ databaseReady: () => false }).listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(url + '/api/health')).status, 503);
  assert.equal((await fetch(url + '/api/notes')).status, 503);
});

test('Vercel-style app prepares the database before serving API requests', async (t) => {
  let prepared = false;
  const server = createApp({
    prepareDatabase: async () => { prepared = true; },
    databaseReady: () => prepared
  }).listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');
  assert.equal(response.status, 200);
  assert.equal(prepared, true);
});

test('Vercel-style app returns 503 if the database is unavailable', async (t) => {
  const server = createApp({
    prepareDatabase: async () => { throw new Error('test failure'); }
  }).listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { message: 'Database temporarily unavailable.' });
});
