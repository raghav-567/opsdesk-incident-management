import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertLacks } from './helpers/assert.js';
import { backdate, createMember, insertIncident } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });
const list = (qs = '') => request(app).get(`/api/v1/incidents${qs}`);
const keys = (res) => res.body.data.map((i) => i.key);

let ana;
let bo;

/** INC-0001..0005, created one minute apart so createdAt order is deterministic. */
beforeEach(async () => {
  ana = await createMember({ name: 'Ana' });
  bo = await createMember({ name: 'Bo' });
  const t0 = Date.now() - 60 * 60_000;
  const rows = [
    { title: 'Database failover', severity: 'Critical', status: 'Open', assignee: ana._id },
    { title: 'api latency (p99)', severity: 'Low', status: 'Resolved', assignee: bo._id },
    {
      title: 'Cache misses',
      severity: 'High',
      status: 'Investigating',
      description: 'Redis database evictions',
    },
    { title: 'Broken a.b config', severity: 'Medium', status: 'Open', assignee: ana._id },
    { title: 'axb rollout', severity: 'High', status: 'Resolved' },
  ];
  for (const [i, row] of rows.entries()) {
    const inc = await insertIncident(ana, row);
    await backdate(inc, { createdAt: new Date(t0 + i * 60_000) });
  }
});

describe('search', () => {
  it('matches partial words in title or description, case-insensitively', async () => {
    assert.deepEqual(keys(await list('?q=DATA')), ['INC-0003', 'INC-0001']);
  });

  it('matches incident keys', async () => {
    assert.deepEqual(keys(await list('?q=inc-0002')), ['INC-0002']);
  });

  it('treats regex characters literally', async () => {
    assert.deepEqual(keys(await list('?q=a.b')), ['INC-0004']);
    assert.deepEqual(keys(await list(`?q=${encodeURIComponent('(p99)')}`)), ['INC-0002']);
    assert.equal((await list(`?q=${encodeURIComponent('.*(')}`)).status, 200);
  });
});

describe('filters', () => {
  it('filters by several statuses and severities', async () => {
    assert.deepEqual(keys(await list('?status=Open,Investigating')).sort(), [
      'INC-0001',
      'INC-0003',
      'INC-0004',
    ]);
    assert.deepEqual(keys(await list('?severity=High&status=Resolved')), ['INC-0005']);
  });

  it('filters by assignee and by unassigned', async () => {
    assert.deepEqual(keys(await list(`?assignee=${ana.id}`)).sort(), ['INC-0001', 'INC-0004']);
    assert.deepEqual(keys(await list('?assignee=unassigned')).sort(), ['INC-0003', 'INC-0005']);
  });

  it('combines search with filters', async () => {
    assert.deepEqual(keys(await list('?q=database&status=Open')), ['INC-0001']);
  });

  it('never returns soft-deleted incidents', async () => {
    await request(app).delete('/api/v1/incidents/INC-0001').set('X-User-Id', ana.id);
    assert.deepEqual(keys(await list('?q=failover')), []);
  });
});

describe('sorting', () => {
  it('defaults to newest first', async () => {
    assert.deepEqual(keys(await list()), ['INC-0005', 'INC-0004', 'INC-0003', 'INC-0002', 'INC-0001']);
  });

  it('sorts severity semantically: desc = most severe first, ties newest first', async () => {
    assert.deepEqual(keys(await list('?sort=severity&order=desc')), [
      'INC-0001',
      'INC-0005',
      'INC-0003',
      'INC-0004',
      'INC-0002',
    ]);
    assert.equal(keys(await list('?sort=severity&order=asc'))[0], 'INC-0002');
  });

  it('sorts status in lifecycle order', async () => {
    const res = await list('?sort=status&order=asc');
    assert.deepEqual(res.body.data.map((i) => i.status), [
      'Open',
      'Open',
      'Investigating',
      'Resolved',
      'Resolved',
    ]);
    assertLacks(res.body.data[0], 'statusRank');
  });

  it('sorts titles case-insensitively', async () => {
    assert.deepEqual(keys(await list('?sort=title&order=asc')), [
      'INC-0002',
      'INC-0005',
      'INC-0004',
      'INC-0003',
      'INC-0001',
    ]);
  });
});

describe('pagination', () => {
  it('pages through results with meta', async () => {
    const page2 = await list('?limit=2&page=2');
    assert.deepEqual(keys(page2), ['INC-0003', 'INC-0002']);
    assert.deepEqual(page2.body.meta, { page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('returns an empty page past the end', async () => {
    const res = await list('?limit=2&page=9');
    assert.deepEqual(res.body.data, []);
    assert.equal(res.body.meta.total, 5);
  });

  it('rejects invalid params with 400', async () => {
    for (const qs of ['?page=0', '?limit=500', '?sort=reporter', '?order=up', '?assignee=me']) {
      const res = await list(qs);
      assert.equal(res.status, 400, qs);
    }
  });
});
