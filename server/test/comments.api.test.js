import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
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
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      body: 'Clearing old logs now.',
      incident: incident.id,
      author: { name: 'Ana' },
    });

    const activity = await request(app).get(`${API}/${incident.id}/activity`);
    expect(activity.body.data[0]).toMatchObject({ type: 'commented', actor: { name: 'Ana' } });
  });

  it('lists comments oldest first with authors', async () => {
    await as(request(app).post(`${API}/${incident.id}/comments`)).send({ body: 'first' });
    await as(request(app).post(`${API}/${incident.id}/comments`), other).send({ body: 'second' });

    const res = await request(app).get(`${API}/${incident.id}/comments`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => [c.body, c.author.name])).toEqual([
      ['first', 'Ana'],
      ['second', 'Bo'],
    ]);
  });

  it('rejects blank, oversized and extra-field comments', async () => {
    const url = `${API}/${incident.id}/comments`;
    expect((await as(request(app).post(url)).send({ body: '   ' })).status).toBe(400);
    expect((await as(request(app).post(url)).send({ body: 'x'.repeat(2001) })).status).toBe(400);
    expect((await as(request(app).post(url)).send({ body: 'ok', author: other.id })).status).toBe(
      400,
    );
  });

  it('requires an acting user', async () => {
    const res = await request(app).post(`${API}/${incident.id}/comments`).send({ body: 'hi' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ACTOR_REQUIRED');
  });

  it('returns 404 for missing or deleted incidents', async () => {
    expect((await request(app).get(`${API}/INC-9999/comments`)).status).toBe(404);
    await as(request(app).delete(`${API}/${incident.id}`));
    const res = await as(request(app).post(`${API}/${incident.id}/comments`)).send({ body: 'hi' });
    expect(res.status).toBe(404);
  });
});
