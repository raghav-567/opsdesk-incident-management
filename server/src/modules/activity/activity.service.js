import { Activity, MEMBER_SUMMARY } from '../../models/index.js';
import { findLiveIncident } from '../incidents/incident.lookup.js';

/**
 * Appends activity entries for one incident. Written right after the incident change; there is
 * no transaction (that needs a replica set), so a crash in between can lose an entry.
 */
export async function logActivities(incidentId, actor, entries) {
  if (!entries.length) return [];
  return Activity.insertMany(
    entries.map(({ type, changes = [] }) => ({
      incident: incidentId,
      actor: actor._id,
      type,
      changes,
    })),
  );
}

export const logActivity = (incidentId, actor, type, changes = []) =>
  logActivities(incidentId, actor, [{ type, changes }]);

/** Newest first. 404 if the incident does not exist or was deleted. */
export async function listActivityForIncident(idOrKey) {
  const incident = await findLiveIncident(idOrKey);
  return Activity.find({ incident: incident._id })
    .sort({ createdAt: -1, _id: -1 })
    .populate('actor', MEMBER_SUMMARY);
}
