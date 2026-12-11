import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { getDashboardStats } from '../src/modules/stats/stats.service.js';
import { assert, assertLacks, assertMatch } from './helpers/assert.js';
import { backdate, createMember, insertIncident } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

const NOW = new Date('2026-12-10T12:00:00Z');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Inserts an incident with an exact createdAt (and resolvedAt, when resolved). */
async function at(reporter, createdAt, fields = {}, resolvedAt) {
  const inc = await insertIncident(reporter, fields);
  await backdate(inc, resolvedAt ? { createdAt, resolvedAt } : { createdAt });
  return inc;
}

async function fixture() {
  const ana = await createMember({ name: 'Ana' });
  const bo = await createMember({ name: 'Bo' });
  const t = (msAgo) => new Date(NOW.getTime() - msAgo);

  await at(ana, t(1 * HOUR), { severity: 'Critical', status: 'Open', assignee: ana._id });
  await at(ana, t(2 * HOUR), { severity: 'High', status: 'Investigating', assignee: ana._id });
  await at(ana, t(1 * DAY), { severity: 'High', status: 'Open', assignee: bo._id });
  await at(ana, t(2 * DAY), { severity: 'Low', status: 'Open' });
  // Resolved: 2h and 4h to resolve → MTTR 3h.
  await at(ana, t(3 * DAY), { severity: 'Medium', status: 'Resolved' }, t(3 * DAY - 2 * HOUR));
  await at(ana, t(10 * DAY), { severity: 'Low', status: 'Resolved' }, t(10 * DAY - 4 * HOUR));
  // Deleted: must be ignored everywhere.
  const gone = await at(ana, t(1 * HOUR), { severity: 'Critical', status: 'Open' });
  gone.deletedAt = new Date();
  await gone.save();
  return { ana, bo };
}

describe('getDashboardStats', () => {
  it('computes totals and breakdowns over live incidents', async () => {
    await fixture();
    const s = await getDashboardStats({ now: NOW });

    assert.equal(s.total, 6);
    assert.deepEqual(s.byStatus, { Open: 3, Investigating: 1, Resolved: 2 });
    assert.deepEqual(s.bySeverity, { Critical: 1, High: 2, Medium: 1, Low: 2 });
    assert.deepEqual(s.openBySeverity, { Critical: 1, High: 2, Medium: 0, Low: 1 });
  });

  it('computes workload of unresolved incidents per assignee, including unassigned', async () => {
    await fixture();
    const s = await getDashboardStats({ now: NOW });
    // Busiest first; ties ordered by assignee id, where Mongo sorts null (unassigned) first.
    assert.deepEqual(s.workload.map((w) => [w.assignee?.name ?? null, w.open]), [
      ['Ana', 2],
      [null, 1],
      ['Bo', 1],
    ]);
    assert.equal(s.workload.reduce((n, w) => n + w.open, 0), 4);
  });

  it('computes MTTR in hours from resolved incidents', async () => {
    await fixture();
    const s = await getDashboardStats({ now: NOW });
    assert.equal(s.resolvedCount, 2);
    assert.equal(s.mttrHours, 3);
  });

  it('counts incidents created per UTC day for the last 7 days, oldest first', async () => {
    await fixture();
    const s = await getDashboardStats({ now: NOW });
    assert.deepEqual(s.createdLast7Days, [
      { date: '2026-12-04', count: 0 },
      { date: '2026-12-05', count: 0 },
      { date: '2026-12-06', count: 0 },
      { date: '2026-12-07', count: 1 },
      { date: '2026-12-08', count: 1 },
      { date: '2026-12-09', count: 1 },
      { date: '2026-12-10', count: 2 },
    ]);
  });

  it('returns the five most recent incidents with assignee names', async () => {
    await fixture();
    const s = await getDashboardStats({ now: NOW });
    assert.equal(s.recent.length, 5);
    assertMatch(s.recent[0], { severity: 'Critical', status: 'Open', assignee: { name: 'Ana' } });
    assert.match(String(s.recent[0].id), /^[a-f\d]{24}$/);
    assertLacks(s.recent[0], '_id');
  });

  it('returns zeros and null MTTR for an empty database', async () => {
    const s = await getDashboardStats({ now: NOW });
    assertMatch(s, {
      total: 0,
      byStatus: { Open: 0, Investigating: 0, Resolved: 0 },
      workload: [],
      resolvedCount: 0,
      mttrHours: null,
      recent: [],
    });
    assert.equal(s.createdLast7Days.length, 7);
  });
});

describe('GET /api/v1/stats/dashboard', () => {
  it('serves the stats envelope', async () => {
    await fixture();
    const res = await request(createApp({ nodeEnv: 'test' })).get('/api/v1/stats/dashboard');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.total, 6);
    assert.equal(res.body.data.createdLast7Days.length, 7);
  });
});
