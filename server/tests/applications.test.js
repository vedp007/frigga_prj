import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, setupDB, clearDB, teardownDB, registerUser } from './helpers.js';
import Application from '../src/models/Application.js';

const BASE = '/api/applications';

describe('Applications API', () => {
  let auth;

  before(setupDB);
  after(teardownDB);
  beforeEach(async () => {
    await clearDB();
    ({ auth } = await registerUser());
  });

  const create = (body, token = auth) => api().post(BASE).set('Authorization', token).send(body);

  it('requires authentication', async () => {
    const res = await api().get(BASE);
    assert.equal(res.status, 401);
  });

  it('creates an application with defaults and records initial status history', async () => {
    const res = await create({ company: '  Frigga Cloud ', role: 'SDE Intern' });

    assert.equal(res.status, 201);
    const app = res.body.application;
    assert.equal(app.company, 'Frigga Cloud'); // trimmed
    assert.equal(app.status, 'applied'); // default
    assert.equal(app.statusHistory.length, 1);
    assert.equal(app.statusHistory[0].status, 'applied');

    // Verify it was actually persisted.
    const inDb = await Application.findById(app._id);
    assert.equal(inDb.role, 'SDE Intern');
  });

  it('validates input: required fields, enum, URL, unknown fields', async () => {
    const missing = await create({ role: 'Intern' });
    assert.equal(missing.status, 400);
    assert.ok(missing.body.error.details.some((d) => d.field === 'company'));

    const badStatus = await create({ company: 'A', role: 'B', status: 'ghosted' });
    assert.equal(badStatus.status, 400);

    const badUrl = await create({ company: 'A', role: 'B', jobUrl: 'javascript:alert(1)' });
    assert.equal(badUrl.status, 400);

    const extra = await create({ company: 'A', role: 'B', user: 'someone-else' });
    assert.equal(extra.status, 400, 'client must not be able to set the owner');

    const badDate = await create({ company: 'A', role: 'B', appliedDate: 'yesterday-ish' });
    assert.equal(badDate.status, 400);
  });

  it('lists with status filter, search, sort and pagination', async () => {
    await create({ company: 'Alpha', role: 'Frontend Intern', status: 'applied' });
    await create({ company: 'Beta', role: 'Backend Intern', status: 'interview' });
    await create({ company: 'Gamma', role: 'Frontend Dev', status: 'applied' });

    const all = await api().get(BASE).set('Authorization', auth);
    assert.equal(all.status, 200);
    assert.equal(all.body.pagination.total, 3);

    const applied = await api().get(`${BASE}?status=applied`).set('Authorization', auth);
    assert.equal(applied.body.items.length, 2);

    const search = await api().get(`${BASE}?search=frontend`).set('Authorization', auth);
    assert.deepEqual(search.body.items.map((a) => a.company).sort(), ['Alpha', 'Gamma']);

    const sorted = await api().get(`${BASE}?sort=company`).set('Authorization', auth);
    assert.deepEqual(sorted.body.items.map((a) => a.company), ['Alpha', 'Beta', 'Gamma']);

    const page2 = await api().get(`${BASE}?sort=company&limit=2&page=2`).set('Authorization', auth);
    assert.deepEqual(page2.body.items.map((a) => a.company), ['Gamma']);
    assert.equal(page2.body.pagination.pages, 2);

    const badQuery = await api().get(`${BASE}?limit=1000`).set('Authorization', auth);
    assert.equal(badQuery.status, 400);
  });

  it('treats regex characters in search literally', async () => {
    await create({ company: 'C++ Shop', role: 'Intern' });
    await create({ company: 'Other', role: 'Intern' });
    const res = await api().get(`${BASE}?search=${encodeURIComponent('C++')}`).set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.items.map((a) => a.company), ['C++ Shop']);
  });

  it('updates fields and appends to status history only when status changes', async () => {
    const { body } = await create({ company: 'A', role: 'B' });
    const id = body.application._id;

    const notesOnly = await api().patch(`${BASE}/${id}`).set('Authorization', auth).send({ notes: 'Called HR' });
    assert.equal(notesOnly.status, 200);
    assert.equal(notesOnly.body.application.statusHistory.length, 1);

    const moved = await api().patch(`${BASE}/${id}`).set('Authorization', auth).send({ status: 'interview' });
    assert.equal(moved.body.application.status, 'interview');
    assert.deepEqual(moved.body.application.statusHistory.map((h) => h.status), ['applied', 'interview']);

    const empty = await api().patch(`${BASE}/${id}`).set('Authorization', auth).send({});
    assert.equal(empty.status, 400);
  });

  it('can clear an optional date with an empty string', async () => {
    const { body } = await create({ company: 'A', role: 'B', followUpDate: '2030-01-01' });
    const id = body.application._id;
    assert.ok(body.application.followUpDate);

    const res = await api().patch(`${BASE}/${id}`).set('Authorization', auth).send({ followUpDate: '' });
    assert.equal(res.status, 200);
    assert.equal(res.body.application.followUpDate, null);
  });

  it('deletes an application', async () => {
    const { body } = await create({ company: 'A', role: 'B' });
    const id = body.application._id;

    const del = await api().delete(`${BASE}/${id}`).set('Authorization', auth);
    assert.equal(del.status, 204);
    assert.equal(await Application.countDocuments(), 0);

    const again = await api().get(`${BASE}/${id}`).set('Authorization', auth);
    assert.equal(again.status, 404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await api().get(`${BASE}/not-an-id`).set('Authorization', auth);
    assert.equal(res.status, 400);
  });

  it("isolates users: cannot read, update or delete someone else's application", async () => {
    const { body } = await create({ company: 'Private', role: 'Secret' });
    const id = body.application._id;
    const other = await registerUser();

    const read = await api().get(`${BASE}/${id}`).set('Authorization', other.auth);
    const update = await api().patch(`${BASE}/${id}`).set('Authorization', other.auth).send({ notes: 'x' });
    const del = await api().delete(`${BASE}/${id}`).set('Authorization', other.auth);
    const list = await api().get(BASE).set('Authorization', other.auth);

    assert.equal(read.status, 404);
    assert.equal(update.status, 404);
    assert.equal(del.status, 404);
    assert.equal(list.body.items.length, 0);
    assert.equal(await Application.countDocuments({ _id: id }), 1);
  });

  it('computes dashboard stats', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await create({ company: 'A', role: 'R', status: 'wishlist' });
    await create({ company: 'B', role: 'R', status: 'applied', followUpDate: soon });
    await create({ company: 'C', role: 'R', status: 'interview' });
    await create({ company: 'D', role: 'R', status: 'rejected' });

    const res = await api().get(`${BASE}/stats`).set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 4);
    assert.deepEqual(res.body.byStatus, { wishlist: 1, applied: 1, interview: 1, offer: 0, rejected: 1 });
    // 3 sent (excluding wishlist), 2 got a response -> 67%
    assert.equal(res.body.responseRate, 67);
    assert.deepEqual(res.body.upcomingFollowUps.map((a) => a.company), ['B']);
  });
});
