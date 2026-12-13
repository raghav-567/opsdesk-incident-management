import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Incident } from '../src/models/index.js';
import { assert, assertLacks, assertMatch } from './helpers/assert.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });
const API = '/api/v1/incidents';
const MISSING_ID = '65a1f0c2e4b0a1b2c3d4e5f6';

let actor;
let engineer;
const as = (req) => req.set('X-User-Id', String(actor._id));

beforeEach(async () => {
  actor = await createMember({ name: 'Reporter' });
  engineer = await createMember({ name: 'Engineer' });
});

const createIncident = (body = {}) =>
  as(request(app).post(API)).send({ title: 'API latency spike', severity: 'High', ...body });

describe('POST /incidents', () => {
  it('creates an incident with a key, defaults and populated people', async () => {
    const res = await createIncident({ assignee: String(engineer._id), tags: ['API'] });
    assert.equal(res.status, 201);
    assertMatch(res.body.data, {
      key: 'INC-0001',
      title: 'API latency spike',
      severity: 'High',
      severityRank: 2,
      status: 'Open',
      tags: ['api'],
      resolvedAt: null,
      reporter: { name: 'Reporter' },
      assignee: { name: 'Engineer' },
    });
  });

  it('does not expose member emails on populated people', async () => {
    const res = await createIncident({ assignee: String(engineer._id) });
    assertLacks(res.body.data.reporter, 'email');
    assertLacks(res.body.data.assignee, 'email');
  });

  it('numbers incidents sequentially', async () => {
    await createIncident();
    const res = await createIncident();
    assert.equal(res.body.data.key, 'INC-0002');
  });

  it('requires an acting user', async () => {
    const res = await request(app).post(API).send({ title: 'No actor', severity: 'Low' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'ACTOR_REQUIRED');
  });

  it('returns 400 with field errors for invalid input', async () => {
    const res = await createIncident({ title: 'x', severity: 'Urgent', status: 'Closed' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(res.body.error.details.fieldErrors).sort(), [
      'severity',
      'status',
      'title',
    ]);
  });

  it('rejects an assignee who is not an active member', async () => {
    const res = await createIncident({ assignee: MISSING_ID });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.fieldErrors.assignee);
  });

  it('rejects attempts to set server-owned fields', async () => {
    const res = await createIncident({ key: 'INC-9999' });
    assert.equal(res.status, 400);
  });
});

describe('GET /incidents/:id', () => {
  it('finds an incident by id and by key (case-insensitive)', async () => {
    const { body } = await createIncident();
    const byId = await request(app).get(`${API}/${body.data.id}`);
    const byKey = await request(app).get(`${API}/inc-0001`);
    assert.equal(byId.status, 200);
    assert.equal(byKey.status, 200);
    assert.equal(byKey.body.data.id, body.data.id);
  });

  it('returns 404 for a missing incident and 400 for a malformed id', async () => {
    const missing = await request(app).get(`${API}/${MISSING_ID}`);
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, 'NOT_FOUND');
    const bad = await request(app).get(`${API}/not-an-id`);
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'INVALID_ID');
  });
});

describe('PATCH /incidents/:id', () => {
  it('updates fields and keeps derived fields in sync', async () => {
    const { body } = await createIncident();
    const res = await as(request(app).patch(`${API}/${body.data.key}`)).send({
      severity: 'Critical',
      status: 'Resolved',
      assignee: String(engineer._id),
    });
    assert.equal(res.status, 200);
    assertMatch(res.body.data, {
      severity: 'Critical',
      severityRank: 1,
      status: 'Resolved',
      assignee: { name: 'Engineer' },
    });
    assert.equal(typeof res.body.data.resolvedAt, 'string');
  });

  it('reopens a resolved incident and clears resolvedAt', async () => {
    const { body } = await createIncident({ status: 'Resolved' });
    const res = await as(request(app).patch(`${API}/${body.data.id}`)).send({ status: 'Open' });
    assertMatch(res.body.data, { status: 'Open', resolvedAt: null });
  });

  it('unassigns with null', async () => {
    const { body } = await createIncident({ assignee: String(engineer._id) });
    const res = await as(request(app).patch(`${API}/${body.data.id}`)).send({ assignee: null });
    assert.equal(res.body.data.assignee, null);
  });

  it('rejects an empty update and unknown fields', async () => {
    const { body } = await createIncident();
    const empty = await as(request(app).patch(`${API}/${body.data.id}`)).send({});
    assert.equal(empty.status, 400);
    const unknown = await as(request(app).patch(`${API}/${body.data.id}`)).send({
      deletedAt: null,
    });
    assert.equal(unknown.status, 400);
  });

  it('returns 404 for a missing incident', async () => {
    const res = await as(request(app).patch(`${API}/${MISSING_ID}`)).send({ title: 'Hello' });
    assert.equal(res.status, 404);
  });
});

describe('DELETE /incidents/:id', () => {
  it('soft-deletes: 204, then hidden from get and list, but kept in the database', async () => {
    const { body } = await createIncident();
    const del = await as(request(app).delete(`${API}/${body.data.id}`));
    assert.equal(del.status, 204);

    assert.equal((await request(app).get(`${API}/${body.data.id}`)).status, 404);
    const list = await request(app).get(API);
    assert.equal(list.body.meta.total, 0);

    const stored = await Incident.findById(body.data.id);
    assert.ok(stored.deletedAt instanceof Date);
  });

  it('returns 404 when deleting twice', async () => {
    const { body } = await createIncident();
    await as(request(app).delete(`${API}/${body.data.id}`));
    assert.equal((await as(request(app).delete(`${API}/${body.data.id}`))).status, 404);
  });

  it('requires an acting user', async () => {
    const { body } = await createIncident();
    assert.equal((await request(app).delete(`${API}/${body.data.id}`)).status, 400);
  });
});

describe('GET /incidents', () => {
  it('lists newest first with pagination meta', async () => {
    for (let i = 0; i < 3; i += 1) await createIncident({ title: `Incident number ${i}` });
    const res = await request(app).get(`${API}?limit=2`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((i) => i.key), ['INC-0003', 'INC-0002']);
    assert.deepEqual(res.body.meta, { page: 1, limit: 2, total: 3, totalPages: 2 });
  });
});
