import 'dotenv/config';

/**
 * Centralised, validated access to environment variables.
 * Failing fast on a missing secret is better than a confusing runtime error later.
 */
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/applytrack',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  // Development/test fallback so the app runs out of the box.
  env.jwtSecret = 'dev-only-insecure-secret-change-me';
}

export const isTest = env.nodeEnv === 'test';
export default env;
