import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertApiError, assertHas, assertLacks, assertMatch } from './helpers/assert.js';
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
    assert.deepEqual(
      res.body.data.map((m) => m.name),
      ['Amy', 'Zed'],
    );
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

  it('lists inactive members too with includeInactive=true, active first', async () => {
    await createMember({ name: 'Zed' });
    await createMember({ name: 'Amy', isActive: false });
    const res = await request(app).get('/api/v1/team-members?includeInactive=true');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.data.map((m) => [m.name, m.isActive]),
      [
        ['Zed', true],
        ['Amy', false],
      ],
    );
    assertApiError(
      await request(app).get('/api/v1/team-members?includeInactive=yes'),
      400,
      'VALIDATION_ERROR',
    );
  });
});

describe('PATCH /team-members/:id', () => {
  const patch = (id, body, actor) => {
    const req = request(app).patch(`/api/v1/team-members/${id}`);
    if (actor) req.set('X-User-Id', String(actor._id));
    return req.send(body);
  };

  it('renames, re-roles and changes the email of a member', async () => {
    const actor = await createMember();
    const target = await createMember({ name: 'Old Name' });
    const res = await patch(
      target._id,
      { name: 'New Name', role: 'lead', email: 'New@Ops.IO' },
      actor,
    );
    assert.equal(res.status, 200);
    assertMatch(res.body.data, {
      name: 'New Name',
      role: 'lead',
      email: 'new@ops.io',
      isActive: true,
    });
  });

  it('deactivates and reactivates; inactive members cannot act or be assigned', async () => {
    const actor = await createMember();
    const target = await createMember();
    assert.equal((await patch(target._id, { isActive: false }, actor)).body.data.isActive, false);

    const list = await request(app).get('/api/v1/team-members');
    assert.ok(!list.body.data.some((m) => m.id === String(target._id)));
    assertApiError(await patch(actor._id, { name: 'Nope' }, target), 400, 'INVALID_ACTOR');
    const assign = await request(app)
      .post('/api/v1/incidents')
      .set('X-User-Id', String(actor._id))
      .send({ title: 'Disk full', severity: 'High', assignee: String(target._id) });
    assertApiError(assign, 400, 'VALIDATION_ERROR');

    assert.equal((await patch(target._id, { isActive: true }, actor)).body.data.isActive, true);
  });

  it('refuses to deactivate the last active member (409), even yourself', async () => {
    const only = await createMember();
    await createMember({ isActive: false });
    const res = await patch(only._id, { isActive: false }, only);
    assertApiError(res, 409, 'CONFLICT');
    assert.match(res.body.error.message, /at least one team member must stay active/i);
  });

  it('returns 409 for an email another member already uses', async () => {
    const actor = await createMember({ email: 'taken@ops.io' });
    const target = await createMember();
    assertApiError(await patch(target._id, { email: 'TAKEN@ops.io' }, actor), 409, 'CONFLICT');
  });

  it('validates the id, the body and the actor', async () => {
    const actor = await createMember();
    assertApiError(await patch('not-an-id', { name: 'Ana' }, actor), 400, 'INVALID_ID');
    assertApiError(
      await patch('0123456789abcdef01234567', { name: 'Ana' }, actor),
      404,
      'NOT_FOUND',
    );
    assertApiError(await patch(actor._id, {}, actor), 400, 'VALIDATION_ERROR');
    assertApiError(
      await patch(actor._id, { name: 'Ana', isAdmin: true }, actor),
      400,
      'VALIDATION_ERROR',
    );
    assertApiError(await patch(actor._id, { isActive: 'no' }, actor), 400, 'VALIDATION_ERROR');
    assertApiError(await patch(actor._id, { name: 'Ana' }), 400, 'ACTOR_REQUIRED');
  });
});
