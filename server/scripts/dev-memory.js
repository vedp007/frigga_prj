/**
 * Runs the API against a throwaway in-memory MongoDB (mongodb-memory-server).
 * Handy for demos/reviewers who don't have MongoDB installed. Data is lost on exit.
 */
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { startServer } from '../src/startServer.js';
import { seedDemoData } from './seedData.js';

// Reuse the binary cached by the test suite (server/node_modules/.cache) instead of
// downloading it again into the user's home directory.
const downloadDir = fileURLToPath(new URL('../node_modules/.cache/mongodb-memory-server', import.meta.url));
const mongod = await MongoMemoryServer.create({ binary: { downloadDir } });
const uri = mongod.getUri('applytrack');
console.log('Started in-memory MongoDB (data will not persist)');

await startServer(uri, { onShutdown: () => mongod.stop() });
await seedDemoData();
