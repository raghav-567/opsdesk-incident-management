import { OBJECT_ID_REGEX, formatIncidentKey } from '@opsdesk/shared';
import { Counter, Incident, MEMBER_SUMMARY, TeamMember } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';

const POPULATE = [
  { path: 'assignee', select: MEMBER_SUMMARY },
  { path: 'reporter', select: MEMBER_SUMMARY },
];

/** Builds the filter for an `:id` that may be an ObjectId or a key like INC-0042. */
function idFilter(idOrKey) {
  return OBJECT_ID_REGEX.test(idOrKey) ? { _id: idOrKey } : { key: idOrKey.toUpperCase() };
}

/** Loads a live (not soft-deleted) incident document or throws 404. */
export async function findLiveIncident(idOrKey) {
  const doc = await Incident.findOne({ ...idFilter(idOrKey), deletedAt: null });
  if (!doc) throw ApiError.notFound('Incident');
  return doc;
}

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

export async function createIncident(data, actor) {
  await assertAssignable(data.assignee);
  const key = formatIncidentKey(await Counter.next('incident'));
  const doc = await Incident.create({ ...data, key, reporter: actor._id });
  return doc.populate(POPULATE);
}

export async function getIncident(idOrKey) {
  const doc = await findLiveIncident(idOrKey);
  return doc.populate(POPULATE);
}

/**
 * Applies a partial update with doc.set() + doc.save() so the model's derived-field hook
 * (severityRank, resolvedAt) always runs. Returns the document before and after the change.
 */
export async function updateIncident(idOrKey, changes) {
  const doc = await findLiveIncident(idOrKey);
  if ('assignee' in changes) await assertAssignable(changes.assignee);
  const before = doc.toObject();
  doc.set(changes);
  await doc.save();
  return { before, incident: await doc.populate(POPULATE) };
}

export async function deleteIncident(idOrKey) {
  const doc = await findLiveIncident(idOrKey);
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export async function listIncidents({ page, limit }) {
  const filter = { deletedAt: null };
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(POPULATE),
    Incident.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
