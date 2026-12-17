// Imported first by helpers.js. ESM imports are hoisted, so setting NODE_ENV inline in
// helpers.js would run *after* config/env.js had already been evaluated.
process.env.NODE_ENV = 'test';
