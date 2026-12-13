import { describe, it } from 'node:test';
import { Activity, Counter, Incident, TeamMember } from '../src/models/index.js';
import { assert } from './helpers/assert.js';
import { createMember, insertIncident } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

describe('Incident model', () => {
  it('derives severityRank from severity on create and on change', async () => {
    const me = await createMember();
    const inc = await insertIncident(me, { severity: 'Critical' });
    assert.equal(inc.severityRank, 1);

    inc.set({ severity: 'Low' });
    await inc.save();
    assert.equal(inc.severityRank, 4);
  });

  it('sets resolvedAt when resolved and clears it when reopened', async () => {
    const me = await createMember();
    const inc = await insertIncident(me);
    assert.equal(inc.status, 'Open');
    assert.equal(inc.resolvedAt, null);

    inc.set({ status: 'Resolved' });
    await inc.save();
    assert.ok(inc.resolvedAt instanceof Date);

    inc.set({ status: 'Open' });
    await inc.save();
    assert.equal(inc.resolvedAt, null);
  });

  it('keeps the first resolvedAt when other fields change while resolved', async () => {
    const me = await createMember();
    const inc = await insertIncident(me, { status: 'Resolved' });
    const first = inc.resolvedAt;
    assert.ok(first instanceof Date);

    inc.set({ title: 'Renamed incident' });
    await inc.save();
    assert.equal(inc.resolvedAt.getTime(), first.getTime());
  });

  it('rejects an unknown severity', async () => {
    const me = await createMember();
    await assert.rejects(insertIncident(me, { severity: 'Urgent' }), /severity/);
  });

  it('serialises with id and without _id/__v', async () => {
    const me = await createMember();
    const json = (await insertIncident(me)).toJSON();
    assert.match(json.id, /^[a-f\d]{24}$/);
    assert.equal(json._id, undefined);
    assert.equal(json.__v, undefined);
  });
});

describe('Counter', () => {
  it('hands out unique, consecutive values under concurrency', async () => {
    const values = await Promise.all(Array.from({ length: 10 }, () => Counter.next('incident')));
    assert.deepEqual([...values].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe('TeamMember model', () => {
  it('enforces a unique, lower-cased email', async () => {
    await TeamMember.create({ name: 'Ana', email: 'Ana@Ops.io' });
    await assert.rejects(TeamMember.create({ name: 'Ana 2', email: 'ana@ops.io' }), {
      code: 11000,
    });
  });
});

describe('Activity model', () => {
  it('stores changes without per-change _id', async () => {
    const me = await createMember();
    const inc = await insertIncident(me);
    const a = await Activity.create({
      incident: inc._id,
      actor: me._id,
      type: 'status_changed',
      changes: [{ field: 'status', from: 'Open', to: 'Investigating' }],
    });
    // Round-trip through JSON: that is what the API sends.
    assert.deepEqual(JSON.parse(JSON.stringify(a)).changes, [
      { field: 'status', from: 'Open', to: 'Investigating' },
    ]);
    assert.ok(a.createdAt instanceof Date);
  });
});

describe('indexes', () => {
  it('creates the planned Incident indexes', async () => {
    const indexes = await Incident.collection.indexes();
    const keys = indexes.map((i) => JSON.stringify(i.key));
    assert.ok(keys.includes(JSON.stringify({ deletedAt: 1, status: 1, severityRank: 1, createdAt: -1 })));
    assert.ok(keys.includes(JSON.stringify({ key: 1 })));
    assert.ok(keys.includes(JSON.stringify({ assignee: 1 })));
  });
});
