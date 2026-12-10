import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMember, insertIncident } from './helpers/fixtures.js';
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
    inc.set({ createdAt: new Date(t0 + i * 60_000) });
    await inc.save({ timestamps: false });
  }
});

describe('search', () => {
  it('matches partial words in title or description, case-insensitively', async () => {
    expect(keys(await list('?q=DATA'))).toEqual(['INC-0003', 'INC-0001']);
  });

  it('matches incident keys', async () => {
    expect(keys(await list('?q=inc-0002'))).toEqual(['INC-0002']);
  });

  it('treats regex characters literally', async () => {
    expect(keys(await list('?q=a.b'))).toEqual(['INC-0004']);
    expect(keys(await list(`?q=${encodeURIComponent('(p99)')}`))).toEqual(['INC-0002']);
    expect((await list(`?q=${encodeURIComponent('.*(')}`)).status).toBe(200);
  });
});

describe('filters', () => {
  it('filters by several statuses and severities', async () => {
    expect(keys(await list('?status=Open,Investigating')).sort()).toEqual([
      'INC-0001',
      'INC-0003',
      'INC-0004',
    ]);
    expect(keys(await list('?severity=High&status=Resolved'))).toEqual(['INC-0005']);
  });

  it('filters by assignee and by unassigned', async () => {
    expect(keys(await list(`?assignee=${ana.id}`)).sort()).toEqual(['INC-0001', 'INC-0004']);
    expect(keys(await list('?assignee=unassigned')).sort()).toEqual(['INC-0003', 'INC-0005']);
  });

  it('combines search with filters', async () => {
    expect(keys(await list('?q=database&status=Open'))).toEqual(['INC-0001']);
  });

  it('never returns soft-deleted incidents', async () => {
    await request(app).delete('/api/v1/incidents/INC-0001').set('X-User-Id', ana.id);
    expect(keys(await list('?q=failover'))).toEqual([]);
  });
});

describe('sorting', () => {
  it('defaults to newest first', async () => {
    expect(keys(await list())).toEqual(['INC-0005', 'INC-0004', 'INC-0003', 'INC-0002', 'INC-0001']);
  });

  it('sorts severity semantically: desc = most severe first, ties newest first', async () => {
    expect(keys(await list('?sort=severity&order=desc'))).toEqual([
      'INC-0001',
      'INC-0005',
      'INC-0003',
      'INC-0004',
      'INC-0002',
    ]);
    expect(keys(await list('?sort=severity&order=asc'))[0]).toBe('INC-0002');
  });

  it('sorts status in lifecycle order', async () => {
    const res = await list('?sort=status&order=asc');
    expect(res.body.data.map((i) => i.status)).toEqual([
      'Open',
      'Open',
      'Investigating',
      'Resolved',
      'Resolved',
    ]);
    expect(res.body.data[0]).not.toHaveProperty('statusRank');
  });

  it('sorts titles case-insensitively', async () => {
    expect(keys(await list('?sort=title&order=asc'))).toEqual([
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
    expect(keys(page2)).toEqual(['INC-0003', 'INC-0002']);
    expect(page2.body.meta).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('returns an empty page past the end', async () => {
    const res = await list('?limit=2&page=9');
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(5);
  });

  it('rejects invalid params with 400', async () => {
    for (const qs of ['?page=0', '?limit=500', '?sort=reporter', '?order=up', '?assignee=me']) {
      const res = await list(qs);
      expect(res.status, qs).toBe(400);
    }
  });
});
