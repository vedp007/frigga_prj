import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

/** Connects to MongoDB, starts the HTTP server and wires up graceful shutdown. */
export async function startServer(mongoUri = env.mongoUri, { onShutdown } = {}) {
  await connectDB(mongoUri);
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close();
    await disconnectDB();
    if (onShutdown) await onShutdown();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}
