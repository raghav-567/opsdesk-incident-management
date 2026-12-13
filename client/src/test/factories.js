import { MEMBERS } from './mockApi.js';

let n = 0;

/** A server-shaped incident for client tests. */
export function makeIncident(overrides = {}) {
  n += 1;
  const key = `INC-${String(n).padStart(4, '0')}`;
  return {
    id: `65b1f0c2e4b0a1b2c3d4${String(n).padStart(4, '0')}`,
    key,
    title: `Incident ${n}`,
    description: '',
    severity: 'High',
    severityRank: 2,
    status: 'Open',
    assignee: null,
    reporter: MEMBERS[0],
    service: 'checkout-api',
    tags: [],
    resolvedAt: null,
    createdAt: new Date(Date.now() - 3_600_000).toISOString(),
    updatedAt: new Date(Date.now() - 600_000).toISOString(),
    ...overrides,
  };
}

export const listResponse = (items, meta = {}) => ({
  data: items,
  meta: { page: 1, limit: 20, total: items.length, totalPages: items.length ? 1 : 0, ...meta },
});
