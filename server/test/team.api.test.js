import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertHas, assertLacks, assertMatch } from './helpers/assert.js';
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
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((m) => m.name), ['Amy', 'Zed']);
    assertHas(res.body.data[0], 'id');
    assertLacks(res.body.data[0], '_id');
  });

  it('creates a member with a normalised email and default role', async () => {
    const res = await request(app)
      .post('/api/v1/team-members')
      .send({ name: 'Linus', email: 'Linus@Ops.IO' });
    assert.equal(res.status, 201);
    assertMatch(res.body.data, { name: 'Linus', email: 'linus@ops.io', role: 'engineer' });
  });

  it('returns 409 CONFLICT for a duplicate email', async () => {
    await createMember({ email: 'dup@ops.io' });
    const res = await request(app)
      .post('/api/v1/team-members')
      .send({ name: 'Dup', email: 'DUP@ops.io' });
    assert.equal(res.status, 409);
    assertMatch(res.body.error, { code: 'CONFLICT', details: { fields: ['email'] } });
  });

  it('returns 400 for an invalid member', async () => {
    const res = await request(app).post('/api/v1/team-members').send({ name: 'A', email: 'x' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.details.fieldErrors).sort(), ['email', 'name']);
  });
});
