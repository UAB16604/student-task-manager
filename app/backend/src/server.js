'use strict';

const { createApp } = require('./app');
const { connectMongo } = require('./mongoStore');

const port = Number(process.env.PORT) || 3000;

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set.');
  const store = await connectMongo(process.env.MONGO_URI);
  const server = createApp(store).listen(port, () => console.log(`API listening on port ${port}`));

  const stop = () => server.close(() => store.close().finally(() => process.exit(0)));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((err) => {
  console.error('Could not start:', err.message);
  process.exit(1);
});
