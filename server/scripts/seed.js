/** Seeds the database in MONGO_URI with a demo user and sample applications. */
import env from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDemoData } from './seedData.js';

await connectDB(env.mongoUri);
await seedDemoData();
await disconnectDB();
