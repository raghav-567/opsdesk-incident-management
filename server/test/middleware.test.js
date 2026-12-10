import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { incidentCreateSchema, incidentIdParamSchema, incidentListQuerySchema } from '@opsdesk/shared';
import { requireActor } from '../src/middleware/actor.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { validate } from '../src/middleware/validate.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

function makeApp() {
  const app = express();
  app.use(express.json());
  app.get('/items', validate({ query: incidentListQuerySchema }), (req, res) =>
    res.json({ query: req.valid.query, raw: req.query }),
  );
  app.post(
    '/items/:id',
    validate({ params: incidentIdParamSchema, body: incidentCreateSchema }),
    (req, res) => res.json(req.valid),
  );
  app.post('/acting', requireActor, (req, res) => res.json({ actor: req.actor.name }));
  app.use(errorHandler('test'));
  return app;
}

const app = makeApp();
const OID = '65a1f0c2e4b0a1b2c3d4e5f6';

describe('validate middleware', () => {
  it('puts parsed, coerced values on req.valid and leaves req.query untouched', async () => {
    const res = await request(app).get('/items?page=2&status=Open,Resolved');
    expect(res.status).toBe(200);
    expect(res.body.query).toMatchObject({ page: 2, status: ['Open', 'Resolved'], limit: 20 });
    expect(res.body.raw).toEqual({ page: '2', status: 'Open,Resolved' });
  });

  it('returns 400 VALIDATION_ERROR with fieldErrors for a bad body', async () => {
    const res = await request(app).post(`/items/${OID}`).send({ title: 'x', severity: 'Nope' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.details.fieldErrors).sort()).toEqual(['severity', 'title']);
  });

  it('returns 400 INVALID_ID for a bad route param before checking the body', async () => {
    const res = await request(app).post('/items/123').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  it('rejects operator objects smuggled into the body', async () => {
    const res = await request(app)
      .post(`/items/${OID}`)
      .send({ title: 'Valid title', severity: 'Low', assignee: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.assignee).toBeDefined();
  });

  it('rejects an unknown sort field in the query', async () => {
    const res = await request(app).get('/items?sort=password');
    expect(res.status).toBe(400);
    expect(res.body.error.details.fieldErrors.sort).toBeDefined();
  });
});

describe('requireActor middleware', () => {
  it('requires the X-User-Id header', async () => {
    const res = await request(app).post('/acting');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ACTOR_REQUIRED');
  });

  it('rejects malformed and unknown ids', async () => {
    const bad = await request(app).post('/acting').set('X-User-Id', 'nope');
    expect(bad.body.error.code).toBe('INVALID_ACTOR');
    const unknown = await request(app).post('/acting').set('X-User-Id', OID);
    expect(unknown.body.error.code).toBe('INVALID_ACTOR');
  });

  it('rejects inactive members', async () => {
    const m = await createMember({ isActive: false });
    const res = await request(app).post('/acting').set('X-User-Id', String(m._id));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ACTOR');
  });

  it('attaches an active member as req.actor', async () => {
    const m = await createMember({ name: 'Grace' });
    const res = await request(app).post('/acting').set('X-User-Id', String(m._id));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ actor: 'Grace' });
  });
});
