'use strict';

const { createApp } = require('./app');
const { createMongoStore } = require('./mongoStore');

const port = Number(process.env.PORT) || 3000;

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is not set.');
  process.exit(1);
}

const store = createMongoStore(process.env.MONGO_URI);
const server = createApp(store).listen(port, () => console.log(`API listening on port ${port}`));

const stop = () => server.close(() => store.close().finally(() => process.exit(0)));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
