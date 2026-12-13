import { describe, it } from 'node:test';
import { diffIncident } from '../src/utils/diff.js';
import { assert } from './helpers/assert.js';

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
    assert.deepEqual(diffIncident(base, { ...base, tags: ['db'] }), []);
  });

  it('emits status_changed and severity_changed separately', () => {
    assert.deepEqual(diffIncident(base, { ...base, status: 'Investigating', severity: 'Critical' }), [
      { type: 'status_changed', changes: [{ field: 'status', from: 'Open', to: 'Investigating' }] },
      { type: 'severity_changed', changes: [{ field: 'severity', from: 'High', to: 'Critical' }] },
    ]);
  });

  it('emits assigned on assign and reassign, unassigned on clear', () => {
    assert.deepEqual(diffIncident(base, { ...base, assignee: ana })[0], {
      type: 'assigned',
      changes: [{ field: 'assignee', from: null, to: ana }],
    });
    assert.equal(diffIncident({ ...base, assignee: ana }, { ...base, assignee: bo })[0].type, 'assigned');
    assert.deepEqual(diffIncident({ ...base, assignee: ana }, base)[0], {
      type: 'unassigned',
      changes: [{ field: 'assignee', from: ana, to: null }],
    });
  });

  it('ignores a change of assignee name when the id is the same', () => {
    assert.deepEqual(
      diffIncident({ ...base, assignee: ana }, { ...base, assignee: { ...ana, name: 'X' } }),
      [],
    );
  });

  it('groups other fields into one updated entry, without description text', () => {
    assert.deepEqual(
      diffIncident(base, { ...base, title: 'DB back', description: 'Long text', tags: ['db', 'p1'] }),
      [
        {
          type: 'updated',
          changes: [
            { field: 'title', from: 'DB down', to: 'DB back' },
            { field: 'description' },
            { field: 'tags', from: ['db'], to: ['db', 'p1'] },
          ],
        },
      ],
    );
  });
});
