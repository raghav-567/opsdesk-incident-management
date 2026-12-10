import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });

describe('team members API', () => {
  it('lists only active members, sorted by name', async () => {
    await createMember({ name: 'Zed' });
    await createMember({ name: 'Amy' });
    await createMember({ name: 'Gone', isActive: false });

    const res = await request(app).get('/api/v1/team-members');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m) => m.name)).toEqual(['Amy', 'Zed']);
    expect(res.body.data[0]).toHaveProperty('id');
    expect(res.body.data[0]).not.toHaveProperty('_id');
  });

  it('creates a member with a normalised email and default role', async () => {
    const res = await request(app)
      .post('/api/v1/team-members')
      .send({ name: 'Linus', email: 'Linus@Ops.IO' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Linus', email: 'linus@ops.io', role: 'engineer' });
  });

  it('returns 409 CONFLICT for a duplicate email', async () => {
    await createMember({ email: 'dup@ops.io' });
    const res = await request(app)
      .post('/api/v1/team-members')
      .send({ name: 'Dup', email: 'DUP@ops.io' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'CONFLICT', details: { fields: ['email'] } });
  });

  it('returns 400 for an invalid member', async () => {
    const res = await request(app).post('/api/v1/team-members').send({ name: 'A', email: 'x' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details.fieldErrors).sort()).toEqual(['email', 'name']);
  });
});
