'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/memoryStore');

let server;
let base;

const send = (method, path, body) =>
  fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const sample = { title: 'Finish lab report', subject: 'DevOps', dueDate: '2026-12-31' };

before(async () => {
  server = createApp(createMemoryStore()).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('health reports the database', async () => {
  const res = await send('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', database: 'connected' });
});

test('health answers 503 while the database is away', async () => {
  const { createMongoStore } = require('../src/mongoStore');
  const store = createMongoStore('mongodb://127.0.0.1:1/tasks');
  const app = createApp(store).listen(0);
  await new Promise((resolve) => app.once('listening', resolve));
  const res = await fetch(`http://127.0.0.1:${app.address().port}/api/health`);
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { status: 'unavailable', database: 'disconnected' });
  await new Promise((resolve) => app.close(resolve));
  await store.close();
});

test('a task can be added, completed and deleted', async () => {
  const created = await (await send('POST', '/api/tasks', sample)).json();
  assert.equal(created.title, sample.title);
  assert.equal(created.done, false);

  const done = await (await send('PATCH', `/api/tasks/${created.id}`, { done: true })).json();
  assert.equal(done.done, true);

  assert.equal((await send('DELETE', `/api/tasks/${created.id}`)).status, 204);
  assert.deepEqual(await (await send('GET', '/api/tasks')).json(), []);
});

test('open tasks are listed by due date, finished ones last', async () => {
  const add = async (title, dueDate) =>
    (await send('POST', '/api/tasks', { ...sample, title, dueDate })).json();
  const first = await add('early', '2026-01-01');
  await add('late', '2026-03-01');
  await add('middle', '2026-02-01');
  await send('PATCH', `/api/tasks/${first.id}`, { done: true });

  const titles = (await (await send('GET', '/api/tasks')).json()).map((t) => t.title);
  assert.deepEqual(titles, ['middle', 'late', 'early']);
});

test('invalid tasks are rejected', async () => {
  for (const change of [{ title: '  ' }, { title: 'x'.repeat(121) }, { subject: '' }, { dueDate: '2026-02-31' }, { dueDate: 5 }]) {
    const res = await send('POST', '/api/tasks', { ...sample, ...change });
    assert.equal(res.status, 400, JSON.stringify(change));
  }
  assert.equal((await send('PATCH', '/api/tasks/1', { done: 'yes' })).status, 400);
});

test('unknown tasks and paths return 404', async () => {
  assert.equal((await send('PATCH', '/api/tasks/nope', { done: true })).status, 404);
  assert.equal((await send('DELETE', '/api/tasks/nope')).status, 404);
  assert.equal((await send('GET', '/api/nope')).status, 404);
});
