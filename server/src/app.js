import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import env, { isTest } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

/**
 * Builds the Express app without starting a server or connecting to the DB,
 * so tests can import it and drive it with supertest.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (!isTest) app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({ status: 'ok', db: dbStates[mongoose.connection.readyState] ?? 'unknown' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
