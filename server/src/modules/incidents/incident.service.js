import { formatIncidentKey } from '@opsdesk/shared';
import { Counter, Incident, TeamMember } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { diffIncident } from '../../utils/diff.js';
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

export async function listIncidents({ page, limit }) {
  const filter = { deletedAt: null };
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(INCIDENT_POPULATE),
    Incident.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
