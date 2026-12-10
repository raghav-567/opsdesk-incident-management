import { describe, expect, it } from 'vitest';
import { Activity, Counter, Incident, TeamMember } from '../src/models/index.js';
import { createMember, insertIncident } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

describe('Incident model', () => {
  it('derives severityRank from severity on create and on change', async () => {
    const me = await createMember();
    const inc = await insertIncident(me, { severity: 'Critical' });
    expect(inc.severityRank).toBe(1);

    inc.set({ severity: 'Low' });
    await inc.save();
    expect(inc.severityRank).toBe(4);
  });

  it('sets resolvedAt when resolved and clears it when reopened', async () => {
    const me = await createMember();
    const inc = await insertIncident(me);
    expect(inc.status).toBe('Open');
    expect(inc.resolvedAt).toBeNull();

    inc.set({ status: 'Resolved' });
    await inc.save();
    expect(inc.resolvedAt).toBeInstanceOf(Date);

    inc.set({ status: 'Open' });
    await inc.save();
    expect(inc.resolvedAt).toBeNull();
  });

  it('keeps the first resolvedAt when other fields change while resolved', async () => {
    const me = await createMember();
    const inc = await insertIncident(me, { status: 'Resolved' });
    const first = inc.resolvedAt;
    expect(first).toBeInstanceOf(Date);

    inc.set({ title: 'Renamed incident' });
    await inc.save();
    expect(inc.resolvedAt).toEqual(first);
  });

  it('rejects an unknown severity', async () => {
    const me = await createMember();
    await expect(insertIncident(me, { severity: 'Urgent' })).rejects.toThrow(/severity/);
  });

  it('serialises with id and without _id/__v', async () => {
    const me = await createMember();
    const json = (await insertIncident(me)).toJSON();
    expect(json.id).toMatch(/^[a-f\d]{24}$/);
    expect(json._id).toBeUndefined();
    expect(json.__v).toBeUndefined();
  });
});

describe('Counter', () => {
  it('hands out unique, consecutive values under concurrency', async () => {
    const values = await Promise.all(Array.from({ length: 10 }, () => Counter.next('incident')));
    expect([...values].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe('TeamMember model', () => {
  it('enforces a unique, lower-cased email', async () => {
    await TeamMember.create({ name: 'Ana', email: 'Ana@Ops.io' });
    await expect(TeamMember.create({ name: 'Ana 2', email: 'ana@ops.io' })).rejects.toMatchObject({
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
    expect(a.toJSON().changes).toEqual([{ field: 'status', from: 'Open', to: 'Investigating' }]);
    expect(a.createdAt).toBeInstanceOf(Date);
  });
});

describe('indexes', () => {
  it('creates the planned Incident indexes', async () => {
    const indexes = await Incident.collection.indexes();
    const keys = indexes.map((i) => JSON.stringify(i.key));
    expect(keys).toContain(
      JSON.stringify({ deletedAt: 1, status: 1, severityRank: 1, createdAt: -1 }),
    );
    expect(keys).toContain(JSON.stringify({ key: 1 }));
    expect(keys).toContain(JSON.stringify({ assignee: 1 }));
  });
});
