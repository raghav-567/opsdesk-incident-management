import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertApiError, assertMatch } from './helpers/assert.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });
const API = '/api/v1/incidents';
const MISSING_ID = '65a1f0c2e4b0a1b2c3d4e5f6';

let lead;
let oncall;
const as = (req, who = lead) => req.set('X-User-Id', String(who._id));
const patch = (id, body, who) => as(request(app).patch(`${API}/${id}`), who).send(body);

beforeEach(async () => {
  lead = await createMember({ name: 'Incident Lead' });
  oncall = await createMember({ name: 'On-call Engineer' });
});

describe('incident lifecycle, end to end through the API', () => {
  it('create → filter → severity → status → assign → comment → resolve → delete', async () => {
    // 1. Create.
    const created = await as(request(app).post(API)).send({
      title: 'Checkout 502s from payments gateway',
      description: 'Error rate 12% since 14:05 UTC',
      severity: 'High',
      service: 'payments',
      tags: ['Payments', 'p1'],
    });
    assert.equal(created.status, 201);
    const inc = created.body.data;
    assertMatch(inc, { key: 'INC-0001', status: 'Open', severity: 'High', assignee: null });
    assert.deepEqual(inc.tags, ['payments', 'p1']);

    // 2. View and filter: it appears under its own filters and not under others.
    const open = await request(app).get(`${API}?status=Open&severity=High&q=checkout`);
    assert.deepEqual(open.body.data.map((i) => i.key), ['INC-0001']);
    const resolved = await request(app).get(`${API}?status=Resolved`);
    assert.equal(resolved.body.meta.total, 0);

    // 3. Update severity, then status.
    const sev = await patch(inc.key, { severity: 'Critical' });
    assertMatch(sev.body.data, { severity: 'Critical', severityRank: 1 });
    const inv = await patch(inc.key, { status: 'Investigating' });
    assertMatch(inv.body.data, { status: 'Investigating', resolvedAt: null });

    // 4. Assign.
    const assigned = await patch(inc.key, { assignee: String(oncall._id) });
    assertMatch(assigned.body.data, { assignee: { name: 'On-call Engineer' } });
    const mine = await request(app).get(`${API}?assignee=${oncall._id}`);
    assert.deepEqual(mine.body.data.map((i) => i.key), ['INC-0001']);

    // 5. Comment, as the assignee.
    const comment = await as(request(app).post(`${API}/${inc.key}/comments`), oncall).send({
      body: 'Rolled back gateway to v2.3.1',
    });
    assert.equal(comment.status, 201);
    assertMatch(comment.body.data, { author: { name: 'On-call Engineer' } });

    // 6. Resolve.
    const done = await patch(inc.key, { status: 'Resolved' }, oncall);
    assert.equal(done.body.data.status, 'Resolved');
    assert.ok(!Number.isNaN(Date.parse(done.body.data.resolvedAt)));
    const stats = await request(app).get('/api/v1/stats/dashboard');
    assertMatch(stats.body.data, { total: 1, byStatus: { Resolved: 1 }, resolvedCount: 1 });

    // The whole story is in the activity log, newest first.
    const log = (await request(app).get(`${API}/${inc.key}/activity`)).body.data;
    assert.deepEqual(log.map((a) => a.type), [
      'status_changed',
      'commented',
      'assigned',
      'status_changed',
      'severity_changed',
      'created',
    ]);

    // 7. Delete: gone from detail, list, comments and stats.
    assert.equal((await as(request(app).delete(`${API}/${inc.key}`))).status, 204);
    assertApiError(await request(app).get(`${API}/${inc.key}`), 404, 'NOT_FOUND');
    assert.equal((await request(app).get(API)).body.meta.total, 0);
    assertApiError(await request(app).get(`${API}/${inc.key}/comments`), 404, 'NOT_FOUND');
    assert.equal((await request(app).get('/api/v1/stats/dashboard')).body.data.total, 0);
  });
});

describe('status changes', () => {
  it('allows every transition, logging from/to and setting or clearing resolvedAt', async () => {
    const { body } = await as(request(app).post(API)).send({ title: 'Disk pressure', severity: 'Low' });
    const id = body.data.id;
    const steps = [
      ['Open', 'Investigating', false],
      ['Investigating', 'Resolved', true],
      ['Resolved', 'Open', false], // reopen
      ['Open', 'Resolved', true], // straight to resolved
    ];
    for (const [from, to, resolved] of steps) {
      const res = await patch(id, { status: to });
      assert.equal(res.status, 200, `${from} → ${to}`);
      assert.equal(res.body.data.status, to);
      assert.equal(res.body.data.resolvedAt !== null, resolved, `resolvedAt after ${from} → ${to}`);
      const [latest] = (await request(app).get(`${API}/${id}/activity`)).body.data;
      assertMatch(latest, { type: 'status_changed', changes: [{ field: 'status', from, to }] });
    }
  });

  it('rejects an unknown status with a field error and leaves the incident unchanged', async () => {
    const { body } = await as(request(app).post(API)).send({ title: 'Disk pressure', severity: 'Low' });
    const res = await patch(body.data.id, { status: 'Closed' });
    assertApiError(res, 400, 'VALIDATION_ERROR');
    assert.ok(res.body.error.details.fieldErrors.status);
    assert.equal((await request(app).get(`${API}/${body.data.id}`)).body.data.status, 'Open');
  });
});

describe('missing and malformed incident ids, on every route', () => {
  const routes = [
    ['get', (id) => `${API}/${id}`],
    ['patch', (id) => `${API}/${id}`, { title: 'Valid title' }],
    ['delete', (id) => `${API}/${id}`],
    ['get', (id) => `${API}/${id}/comments`],
    ['post', (id) => `${API}/${id}/comments`, { body: 'hello' }],
    ['get', (id) => `${API}/${id}/activity`],
  ];

  for (const [method, url, body] of routes) {
    const label = `${method.toUpperCase()} ${url(':id')}`;

    it(`${label}: 404 NOT_FOUND for an unknown ObjectId and an unknown key`, async () => {
      for (const id of [MISSING_ID, 'INC-9999']) {
        const res = await as(request(app)[method](url(id))).send(body);
        assertApiError(res, 404, 'NOT_FOUND');
      }
    });

    it(`${label}: 400 INVALID_ID for a malformed id`, async () => {
      for (const id of ['123', 'not-an-id', 'INC-', '65a1f0c2e4b0a1b2c3d4e5fZ']) {
        const res = await as(request(app)[method](url(id))).send(body);
        assertApiError(res, 400, 'INVALID_ID');
      }
    });
  }
});
