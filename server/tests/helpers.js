import './setupEnv.js';

import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';

let mongod;

export async function setupDB() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  // Make sure unique indexes (e.g. user email) exist before tests run.
  await mongoose.connection.syncIndexes();
}

export async function clearDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function teardownDB() {
  await mongoose.disconnect();
  await mongod?.stop();
}

export const app = createApp();
export const api = () => request(app);

let counter = 0;
/** Registers a fresh user and returns { token, user, auth } where auth is the header value. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'password1',
    ...overrides,
  };
  const res = await api().post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { ...res.body, auth: `Bearer ${res.body.token}`, password: body.password };
}
