import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Incident } from '../src/models/index.js';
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
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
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
    expect(res.body.data.reporter).not.toHaveProperty('email');
    expect(res.body.data.assignee).not.toHaveProperty('email');
  });

  it('numbers incidents sequentially', async () => {
    await createIncident();
    const res = await createIncident();
    expect(res.body.data.key).toBe('INC-0002');
  });

  it('requires an acting user', async () => {
    const res = await request(app).post(API).send({ title: 'No actor', severity: 'Low' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ACTOR_REQUIRED');
  });

  it('returns 400 with field errors for invalid input', async () => {
    const res = await createIncident({ title: 'x', severity: 'Urgent', status: 'Closed' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.details.fieldErrors).sort()).toEqual([
      'severity',
      'status',
      'title',
    ]);
  });

  it('rejects an assignee who is not an active member', async () => {
    const res = await createIncident({ assignee: MISSING_ID });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.assignee).toBeDefined();
  });

  it('rejects attempts to set server-owned fields', async () => {
    const res = await createIncident({ key: 'INC-9999' });
    expect(res.status).toBe(400);
  });
});

describe('GET /incidents/:id', () => {
  it('finds an incident by id and by key (case-insensitive)', async () => {
    const { body } = await createIncident();
    const byId = await request(app).get(`${API}/${body.data.id}`);
    const byKey = await request(app).get(`${API}/inc-0001`);
    expect(byId.status).toBe(200);
    expect(byKey.status).toBe(200);
    expect(byKey.body.data.id).toBe(body.data.id);
  });

  it('returns 404 for a missing incident and 400 for a malformed id', async () => {
    const missing = await request(app).get(`${API}/${MISSING_ID}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    const bad = await request(app).get(`${API}/not-an-id`);
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_ID');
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
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      severity: 'Critical',
      severityRank: 1,
      status: 'Resolved',
      assignee: { name: 'Engineer' },
    });
    expect(res.body.data.resolvedAt).toEqual(expect.any(String));
  });

  it('reopens a resolved incident and clears resolvedAt', async () => {
    const { body } = await createIncident({ status: 'Resolved' });
    const res = await as(request(app).patch(`${API}/${body.data.id}`)).send({ status: 'Open' });
    expect(res.body.data).toMatchObject({ status: 'Open', resolvedAt: null });
  });

  it('unassigns with null', async () => {
    const { body } = await createIncident({ assignee: String(engineer._id) });
    const res = await as(request(app).patch(`${API}/${body.data.id}`)).send({ assignee: null });
    expect(res.body.data.assignee).toBeNull();
  });

  it('rejects an empty update and unknown fields', async () => {
    const { body } = await createIncident();
    const empty = await as(request(app).patch(`${API}/${body.data.id}`)).send({});
    expect(empty.status).toBe(400);
    const unknown = await as(request(app).patch(`${API}/${body.data.id}`)).send({
      deletedAt: null,
    });
    expect(unknown.status).toBe(400);
  });

  it('returns 404 for a missing incident', async () => {
    const res = await as(request(app).patch(`${API}/${MISSING_ID}`)).send({ title: 'Hello' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /incidents/:id', () => {
  it('soft-deletes: 204, then hidden from get and list, but kept in the database', async () => {
    const { body } = await createIncident();
    const del = await as(request(app).delete(`${API}/${body.data.id}`));
    expect(del.status).toBe(204);

    expect((await request(app).get(`${API}/${body.data.id}`)).status).toBe(404);
    const list = await request(app).get(API);
    expect(list.body.meta.total).toBe(0);

    const stored = await Incident.findById(body.data.id);
    expect(stored.deletedAt).toBeInstanceOf(Date);
  });

  it('returns 404 when deleting twice', async () => {
    const { body } = await createIncident();
    await as(request(app).delete(`${API}/${body.data.id}`));
    expect((await as(request(app).delete(`${API}/${body.data.id}`))).status).toBe(404);
  });

  it('requires an acting user', async () => {
    const { body } = await createIncident();
    expect((await request(app).delete(`${API}/${body.data.id}`)).status).toBe(400);
  });
});

describe('GET /incidents', () => {
  it('lists newest first with pagination meta', async () => {
    for (let i = 0; i < 3; i += 1) await createIncident({ title: `Incident number ${i}` });
    const res = await request(app).get(`${API}?limit=2`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.key)).toEqual(['INC-0003', 'INC-0002']);
    expect(res.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });
});
