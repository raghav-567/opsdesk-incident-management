import { formatIncidentKey } from '@opsdesk/shared';
import { Counter, Incident, TeamMember } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { diffIncident } from '../../utils/diff.js';
import { escapeRegex } from '../../utils/escapeRegex.js';
import { logActivities, logActivity } from '../activity/activity.service.js';
import { INCIDENT_POPULATE, findLiveIncident } from './incident.lookup.js';

export { findLiveIncident };

async function assertAssignable(assigneeId) {
  if (!assigneeId) return;
  const exists = await TeamMember.exists({ _id: assigneeId, isActive: true });
  if (!exists) {
    throw ApiError.validation({
      formErrors: [],
      fieldErrors: { assignee: ['Assignee must be an active team member'] },
    });
  }
}

const memberRef = (m) => (m ? { id: String(m._id), name: m.name } : null);

/** Plain snapshot of the fields the activity log tracks. Expects a populated document. */
function snapshot(doc) {
  return {
    title: doc.title,
    description: doc.description,
    severity: doc.severity,
    status: doc.status,
    assignee: memberRef(doc.assignee),
    service: doc.service,
    tags: [...(doc.tags ?? [])],
  };
}

export async function createIncident(data, actor) {
  await assertAssignable(data.assignee);
  const key = formatIncidentKey(await Counter.next('incident'));
  const doc = await Incident.create({ ...data, key, reporter: actor._id });
  await doc.populate(INCIDENT_POPULATE);

  const entries = [{ type: 'created' }];
  if (doc.assignee) {
    entries.push({
      type: 'assigned',
      changes: [{ field: 'assignee', from: null, to: memberRef(doc.assignee) }],
    });
  }
  await logActivities(doc._id, actor, entries);
  return doc;
}

export async function getIncident(idOrKey) {
  const doc = await findLiveIncident(idOrKey);
  return doc.populate(INCIDENT_POPULATE);
}

/**
 * Applies a partial update with doc.set() + doc.save() so the model's derived-field hook
 * (severityRank, resolvedAt) always runs, then logs one activity entry per kind of change.
 */
export async function updateIncident(idOrKey, changes, actor) {
  const doc = await findLiveIncident(idOrKey);
  if ('assignee' in changes) await assertAssignable(changes.assignee);
  await doc.populate(INCIDENT_POPULATE);
  const before = snapshot(doc);

  doc.set(changes);
  await doc.save();
  await doc.populate(INCIDENT_POPULATE);

  await logActivities(doc._id, actor, diffIncident(before, snapshot(doc)));
  return doc;
}

export async function deleteIncident(idOrKey, actor) {
  const doc = await findLiveIncident(idOrKey);
  doc.deletedAt = new Date();
  await doc.save();
  await logActivity(doc._id, actor, 'deleted');
  return doc;
}

/** Builds the Mongo filter from validated list params. Live incidents only. */
export function buildListFilter({ q, status, severity, assignee }) {
  const filter = { deletedAt: null };
  if (status?.length) filter.status = { $in: status };
  if (severity?.length) filter.severity = { $in: severity };
  if (assignee) filter.assignee = assignee === 'unassigned' ? null : assignee;
  if (q) {
    // Case-insensitive substring match; $text would miss partial words ("data" ≠ "database").
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { key: rx }];
  }
  return filter;
}

/**
 * Maps the public sort field to stored fields. Rank fields make severity and status sort
 * semantically: severity `desc` = most severe first; status `asc` = Open → Resolved.
 */
export function buildSort(sort, order) {
  const dir = order === 'asc' ? 1 : -1;
  switch (sort) {
    case 'severity':
      return { severityRank: -dir, createdAt: -1, _id: -1 };
    case 'status':
      return { statusRank: dir, createdAt: -1, _id: -1 };
    default:
      return { [sort]: dir, _id: dir };
  }
}

export async function listIncidents({ page, limit, sort, order, ...filters }) {
  const filter = buildListFilter(filters);
  let query = Incident.find(filter)
    .sort(buildSort(sort, order))
    .skip((page - 1) * limit)
    .limit(limit)
    .populate(INCIDENT_POPULATE);
  if (sort === 'title') query = query.collation({ locale: 'en', strength: 2 });

  const [items, total] = await Promise.all([query, Incident.countDocuments(filter)]);
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
