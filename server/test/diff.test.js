import { describe, expect, it } from 'vitest';
import { diffIncident } from '../src/utils/diff.js';

const base = {
  title: 'DB down',
  description: 'Primary unreachable',
  severity: 'High',
  status: 'Open',
  assignee: null,
  service: 'orders-db',
  tags: ['db'],
};
const ana = { id: 'a'.repeat(24), name: 'Ana' };
const bo = { id: 'b'.repeat(24), name: 'Bo' };

describe('diffIncident', () => {
  it('returns nothing when nothing changed', () => {
    expect(diffIncident(base, { ...base, tags: ['db'] })).toEqual([]);
  });

  it('emits status_changed and severity_changed separately', () => {
    expect(diffIncident(base, { ...base, status: 'Investigating', severity: 'Critical' })).toEqual([
      { type: 'status_changed', changes: [{ field: 'status', from: 'Open', to: 'Investigating' }] },
      { type: 'severity_changed', changes: [{ field: 'severity', from: 'High', to: 'Critical' }] },
    ]);
  });

  it('emits assigned on assign and reassign, unassigned on clear', () => {
    expect(diffIncident(base, { ...base, assignee: ana })[0]).toEqual({
      type: 'assigned',
      changes: [{ field: 'assignee', from: null, to: ana }],
    });
    expect(diffIncident({ ...base, assignee: ana }, { ...base, assignee: bo })[0].type).toBe(
      'assigned',
    );
    expect(diffIncident({ ...base, assignee: ana }, base)[0]).toEqual({
      type: 'unassigned',
      changes: [{ field: 'assignee', from: ana, to: null }],
    });
  });

  it('ignores a change of assignee name when the id is the same', () => {
    expect(
      diffIncident({ ...base, assignee: ana }, { ...base, assignee: { ...ana, name: 'X' } }),
    ).toEqual([]);
  });

  it('groups other fields into one updated entry, without description text', () => {
    expect(
      diffIncident(base, { ...base, title: 'DB back', description: 'Long text', tags: ['db', 'p1'] }),
    ).toEqual([
      {
        type: 'updated',
        changes: [
          { field: 'title', from: 'DB down', to: 'DB back' },
          { field: 'description' },
          { field: 'tags', from: ['db'], to: ['db', 'p1'] },
        ],
      },
    ]);
  });
});
