'use strict';

const express = require('express');
const { parseTask } = require('./validate');

// The store is passed in, so the tests can run without a database.
function createApp(store) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', async (_req, res) => {
    const database = await store.ping();
    res.status(database ? 200 : 503).json({
      status: database ? 'ok' : 'unavailable',
      database: database ? 'connected' : 'disconnected',
    });
  });

  app.get('/api/tasks', async (_req, res) => {
    res.json(await store.list());
  });

  app.post('/api/tasks', async (req, res) => {
    const { task, error } = parseTask(req.body);
    if (error) return res.status(400).json({ error });
    return res.status(201).json(await store.add(task));
  });

  app.patch('/api/tasks/:id', async (req, res) => {
    if (typeof req.body?.done !== 'boolean') {
      return res.status(400).json({ error: 'done must be true or false.' });
    }
    const task = await store.setDone(req.params.id, req.body.done);
    return task ? res.json(task) : res.status(404).json({ error: 'Task not found.' });
  });

  app.delete('/api/tasks/:id', async (req, res) => {
    const removed = await store.remove(req.params.id);
    return removed ? res.status(204).end() : res.status(404).json({ error: 'Task not found.' });
  });

  app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

  app.use((err, _req, res, _next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'Invalid request.' });
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong.' });
  });

  return app;
}

module.exports = { createApp };
