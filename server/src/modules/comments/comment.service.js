import { Comment, MEMBER_SUMMARY } from '../../models/index.js';
import { logActivity } from '../activity/activity.service.js';
import { findLiveIncident } from '../incidents/incident.lookup.js';

/** Oldest first, so the thread reads top to bottom. 404 for a missing or deleted incident. */
export async function listComments(idOrKey) {
  const incident = await findLiveIncident(idOrKey);
  return Comment.find({ incident: incident._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('author', MEMBER_SUMMARY);
}

export async function addComment(idOrKey, { body }, actor) {
  const incident = await findLiveIncident(idOrKey);
  const comment = await Comment.create({ incident: incident._id, author: actor._id, body });
  await logActivity(incident._id, actor, 'commented');
  return comment.populate('author', MEMBER_SUMMARY);
}
