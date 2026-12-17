import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, setupDB, clearDB, teardownDB, registerUser } from './helpers.js';
import User from '../src/models/User.js';

describe('Auth API', () => {
  before(setupDB);
  after(teardownDB);
  beforeEach(clearDB);

  it('registers a user, hashes the password and never returns it', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Ved', email: 'Ved@Example.com ', password: 'secret123' });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'ved@example.com'); // normalised
    assert.equal(res.body.user.password, undefined);

    const stored = await User.findOne({ email: 'ved@example.com' }).select('+password');
    assert.notEqual(stored.password, 'secret123');
    assert.match(stored.password, /^\$2[aby]\$/); // bcrypt hash
  });

  it('rejects invalid registration input with field-level details', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'V', email: 'not-an-email', password: 'short' });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Validation failed');
    const fields = res.body.error.details.map((d) => d.field);
    assert.ok(fields.includes('name'));
    assert.ok(fields.includes('email'));
    assert.ok(fields.includes('password'));
  });

  it('returns 409 for a duplicate email', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'DUP@example.com', password: 'password1' });
    assert.equal(res.status, 409);
  });

  it('logs in with correct credentials and rejects wrong ones', async () => {
    const { user, password } = await registerUser();

    const ok = await api().post('/api/auth/login').send({ email: user.email, password });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);

    const bad = await api().post('/api/auth/login').send({ email: user.email, password: 'wrongpass1' });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.error.message, 'Invalid email or password');

    const unknown = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.body.error.message, 'Invalid email or password');
  });

  it('protects /me and returns the current user with a valid token', async () => {
    const noToken = await api().get('/api/auth/me');
    assert.equal(noToken.status, 401);

    const badToken = await api().get('/api/auth/me').set('Authorization', 'Bearer garbage');
    assert.equal(badToken.status, 401);

    const { auth, user } = await registerUser();
    const res = await api().get('/api/auth/me').set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, user.email);
  });

  it('returns 400 for malformed JSON and 404 for unknown routes', async () => {
    const malformed = await api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.error.message, 'Malformed JSON in request body');

    const missing = await api().get('/api/does-not-exist');
    assert.equal(missing.status, 404);
  });
});
