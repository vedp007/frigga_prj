import { startServer } from './startServer.js';

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  console.error('Is MongoDB running? Set MONGO_URI in server/.env, or use `npm run dev:memory`.');
  process.exit(1);
});
