'use strict';

const { randomUUID } = require('node:crypto');

// Same interface as mongoStore. Used by the unit tests and by "npm run dev".
function createMemoryStore() {
  const tasks = new Map();
  return {
    ping: async () => true,
    list: async () =>
      [...tasks.values()].sort((a, b) => a.done - b.done || a.dueDate.localeCompare(b.dueDate)),
    async add(task) {
      const row = { id: randomUUID(), ...task, createdAt: new Date().toISOString() };
      tasks.set(row.id, row);
      return row;
    },
    async setDone(id, done) {
      const row = tasks.get(id);
      if (!row) return null;
      row.done = done;
      return row;
    },
    remove: async (id) => tasks.delete(id),
    close: async () => {},
  };
}

module.exports = { createMemoryStore };
