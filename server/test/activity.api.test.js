import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity } from '../src/models/index.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });
const API = '/api/v1/incidents';

let actor;
let engineer;
const as = (req, who = actor) => req.set('X-User-Id', String(who._id));
const activityOf = async (id) => (await request(app).get(`${API}/${id}/activity`)).body.data;

beforeEach(async () => {
  actor = await createMember({ name: 'Reporter' });
  engineer = await createMember({ name: 'Engineer' });
});

async function create(body = {}) {
  const res = await as(request(app).post(API)).send({ title: 'Queue backlog', severity: 'Medium', ...body });
  return res.body.data;
}

describe('activity history', () => {
  it('logs created (and assigned when created with an assignee)', async () => {
    const inc = await create({ assignee: String(engineer._id) });
    const log = await activityOf(inc.key);
    expect(log.map((a) => a.type)).toEqual(['assigned', 'created']);
    expect(log[0].changes).toEqual([
      { field: 'assignee', from: null, to: { id: String(engineer._id), name: 'Engineer' } },
    ]);
    expect(log[1].actor).toMatchObject({ name: 'Reporter' });
  });

  it('logs one entry per kind of change, newest first, attributed to the actor', async () => {
    const inc = await create();
    await as(request(app).patch(`${API}/${inc.id}`), engineer).send({
      status: 'Investigating',
      severity: 'Critical',
      assignee: String(engineer._id),
      title: 'Queue backlog growing',
    });

    const log = await activityOf(inc.id);
    expect(log.map((a) => a.type)).toEqual([
      'updated',
      'assigned',
      'severity_changed',
      'status_changed',
      'created',
    ]);
    expect(log[0].changes).toEqual([
      { field: 'title', from: 'Queue backlog', to: 'Queue backlog growing' },
    ]);
    expect(log.slice(0, 4).every((a) => a.actor.name === 'Engineer')).toBe(true);
  });

  it('logs unassigned with the previous assignee', async () => {
    const inc = await create({ assignee: String(engineer._id) });
    await as(request(app).patch(`${API}/${inc.id}`)).send({ assignee: null });
    const [latest] = await activityOf(inc.id);
    expect(latest).toMatchObject({
      type: 'unassigned',
      changes: [{ field: 'assignee', from: { name: 'Engineer' }, to: null }],
    });
  });

  it('logs nothing for an update that changes nothing', async () => {
    const inc = await create();
    await as(request(app).patch(`${API}/${inc.id}`)).send({ severity: 'Medium' });
    expect((await activityOf(inc.id)).map((a) => a.type)).toEqual(['created']);
  });

  it('logs deleted, and the history is then hidden with the incident', async () => {
    const inc = await create();
    await as(request(app).delete(`${API}/${inc.id}`));
    expect(await Activity.countDocuments({ incident: inc.id, type: 'deleted' })).toBe(1);
    const res = await request(app).get(`${API}/${inc.id}/activity`);
    expect(res.status).toBe(404);
  });

  it('returns 404 for an unknown incident and 400 for a malformed id', async () => {
    expect((await request(app).get(`${API}/INC-9999/activity`)).status).toBe(404);
    expect((await request(app).get(`${API}/oops/activity`)).body.error.code).toBe('INVALID_ID');
  });
});
