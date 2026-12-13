import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { Incident, TeamMember } from '../../models/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const UNRESOLVED = { status: { $ne: 'Resolved' } };

const countBy = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

/** Turns `[{ _id, count }]` into `{ key: count }` with every known key present (0 if absent). */
const toCounts = (keys, rows) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const r of rows) if (r._id in out) out[r._id] = r.count;
  return out;
};

const memberLookup = (localField, as) => ({
  $lookup: {
    from: TeamMember.collection.name,
    localField,
    foreignField: '_id',
    as,
    pipeline: [{ $project: { name: 1 } }],
  },
});

const memberRef = (list) => (list?.[0] ? { id: String(list[0]._id), name: list[0].name } : null);

/** UTC calendar days, oldest first, ending today: ['2026-12-04', …, '2026-12-10']. */
function lastDays(now, n) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: n }, (_, i) =>
    new Date(today - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );
}

/**
 * Every dashboard number in one aggregation over live (not deleted) incidents.
 * `now` is injectable so the 7-day window is testable.
 */
export async function getDashboardStats({ now = new Date() } = {}) {
  const days = lastDays(now, 7);
  const windowStart = new Date(`${days[0]}T00:00:00.000Z`);

  const [facets] = await Incident.aggregate([
    { $match: { deletedAt: null } },
    {
      $facet: {
        total: [{ $count: 'n' }],
        byStatus: countBy('status'),
        bySeverity: countBy('severity'),
        openBySeverity: [{ $match: UNRESOLVED }, ...countBy('severity')],
        workload: [
          { $match: UNRESOLVED },
          ...countBy('assignee'),
          memberLookup('_id', 'member'),
          { $sort: { count: -1, _id: 1 } },
        ],
        mttr: [
          { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
          {
            $group: {
              _id: null,
              avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
              n: { $sum: 1 },
            },
          },
        ],
        createdByDay: [
          { $match: { createdAt: { $gte: windowStart } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
              count: { $sum: 1 },
            },
          },
        ],
        recent: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          memberLookup('assignee', 'assigneeDoc'),
          {
            $project: {
              key: 1,
              title: 1,
              severity: 1,
              status: 1,
              createdAt: 1,
              assigneeDoc: 1,
            },
          },
        ],
      },
    },
  ]);

  const perDay = Object.fromEntries(facets.createdByDay.map((r) => [r._id, r.count]));
  const mttr = facets.mttr[0];

  return {
    total: facets.total[0]?.n ?? 0,
    byStatus: toCounts(STATUSES, facets.byStatus),
    bySeverity: toCounts(SEVERITIES, facets.bySeverity),
    openBySeverity: toCounts(SEVERITIES, facets.openBySeverity),
    workload: facets.workload.map((r) => ({ assignee: memberRef(r.member), open: r.count })),
    resolvedCount: mttr?.n ?? 0,
    mttrHours: mttr ? Math.round((mttr.avgMs / 3_600_000) * 10) / 10 : null,
    createdLast7Days: days.map((date) => ({ date, count: perDay[date] ?? 0 })),
    recent: facets.recent.map(({ _id, assigneeDoc, ...rest }) => ({
      id: String(_id),
      ...rest,
      assignee: memberRef(assigneeDoc),
    })),
  };
}
