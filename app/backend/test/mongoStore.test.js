'use strict';

// Runs against a real MongoDB. scripts/unit-tests.sh starts one; without it these tests are skipped.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: sleep } = require('node:timers/promises');
const { createMongoStore } = require('../src/mongoStore');

const uri = process.env.MONGO_URI;
const missing = '0123456789abcdef01234567';

test('tasks are kept in MongoDB', { skip: !uri && 'MONGO_URI is not set' }, async (t) => {
  const store = createMongoStore(uri);
  t.after(() => store.close());

  // The database may still be starting, so this also checks that the store keeps trying.
  for (let i = 0; i < 60 && !(await store.ping()); i += 1) await sleep(500);
  assert.equal(await store.ping(), true);

  const late = await store.add({ title: 'late', subject: 'DevOps', dueDate: '2027-02-01', done: false });
  const early = await store.add({ title: 'early', subject: 'DevOps', dueDate: '2027-01-01', done: false });
  assert.deepEqual((await store.list()).map((task) => task.title), ['early', 'late']);

  assert.equal((await store.setDone(early.id, true)).done, true);
  assert.deepEqual((await store.list()).map((task) => task.title), ['late', 'early']);

  assert.equal(await store.setDone(missing, true), null);
  assert.equal(await store.setDone('not-an-id', true), null);
  assert.equal(await store.remove(missing), false);
  assert.equal(await store.remove('not-an-id'), false);

  assert.equal(await store.remove(late.id), true);
  assert.equal(await store.remove(early.id), true);
  assert.deepEqual(await store.list(), []);
});
