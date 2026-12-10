import { OBJECT_ID_REGEX } from '@opsdesk/shared';
import { Incident, MEMBER_SUMMARY } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';

export const INCIDENT_POPULATE = [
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
