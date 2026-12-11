import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertMatch } from './helpers/assert.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });
const API = '/api/v1/incidents';

let actor;
let other;
let incident;
const as = (req, who = actor) => req.set('X-User-Id', String(who._id));

beforeEach(async () => {
  actor = await createMember({ name: 'Ana' });
  other = await createMember({ name: 'Bo' });
  const res = await as(request(app).post(API)).send({ title: 'Disk almost full', severity: 'Low' });
  incident = res.body.data;
});

describe('comments API', () => {
  it('adds a comment by the acting user and logs it', async () => {
    const res = await as(request(app).post(`${API}/${incident.key}/comments`)).send({
      body: '  Clearing old logs now.  ',
    });
    assert.equal(res.status, 201);
    assertMatch(res.body.data, {
      body: 'Clearing old logs now.',
      incident: incident.id,
      author: { name: 'Ana' },
    });

    const activity = await request(app).get(`${API}/${incident.id}/activity`);
    assertMatch(activity.body.data[0], { type: 'commented', actor: { name: 'Ana' } });
  });

  it('lists comments oldest first with authors', async () => {
    await as(request(app).post(`${API}/${incident.id}/comments`)).send({ body: 'first' });
    await as(request(app).post(`${API}/${incident.id}/comments`), other).send({ body: 'second' });

    const res = await request(app).get(`${API}/${incident.id}/comments`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((c) => [c.body, c.author.name]), [
      ['first', 'Ana'],
      ['second', 'Bo'],
    ]);
  });

  it('rejects blank, oversized and extra-field comments', async () => {
    const url = `${API}/${incident.id}/comments`;
    assert.equal((await as(request(app).post(url)).send({ body: '   ' })).status, 400);
    assert.equal((await as(request(app).post(url)).send({ body: 'x'.repeat(2001) })).status, 400);
    assert.equal((await as(request(app).post(url)).send({ body: 'ok', author: other.id })).status, 400);
  });

  it('requires an acting user', async () => {
    const res = await request(app).post(`${API}/${incident.id}/comments`).send({ body: 'hi' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'ACTOR_REQUIRED');
  });

  it('returns 404 for missing or deleted incidents', async () => {
    assert.equal((await request(app).get(`${API}/INC-9999/comments`)).status, 404);
    await as(request(app).delete(`${API}/${incident.id}`));
    const res = await as(request(app).post(`${API}/${incident.id}/comments`)).send({ body: 'hi' });
    assert.equal(res.status, 404);
  });
});
