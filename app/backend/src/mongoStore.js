'use strict';

const { MongoClient, ObjectId } = require('mongodb');

const toTask = ({ _id, ...rest }) => ({ id: _id.toString(), ...rest });
const toId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null);

// Connects on first use and reconnects by itself, so the API can start before the database.
// Until then /api/health answers 503 and Kubernetes sends no visitors to this pod.
function createMongoStore(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 2000 });
  const db = client.db();
  const tasks = db.collection('tasks');

  return {
    async ping() {
      try {
        await db.command({ ping: 1 });
        return true;
      } catch {
        return false;
      }
    },
    async list() {
      const rows = await tasks.find().sort({ done: 1, dueDate: 1, _id: 1 }).toArray();
      return rows.map(toTask);
    },
    async add(task) {
      const row = { ...task, createdAt: new Date().toISOString() };
      const { insertedId } = await tasks.insertOne(row);
      return toTask({ ...row, _id: insertedId });
    },
    async setDone(id, done) {
      const _id = toId(id);
      if (!_id) return null;
      const row = await tasks.findOneAndUpdate({ _id }, { $set: { done } }, { returnDocument: 'after' });
      return row ? toTask(row) : null;
    },
    async remove(id) {
      const _id = toId(id);
      if (!_id) return false;
      const { deletedCount } = await tasks.deleteOne({ _id });
      return deletedCount === 1;
    },
    close: () => client.close(),
  };
}

module.exports = { createMongoStore };
