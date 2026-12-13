import { OBJECT_ID_REGEX } from '@opsdesk/shared';
import { TeamMember } from '../models/TeamMember.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Resolves the "acting as" team member from the X-User-Id header onto `req.actor`.
 * This is attribution for the activity log, not authentication (plan decision D1).
 */
export async function requireActor(req, _res, next) {
  const id = req.get('X-User-Id');
  if (!id) {
    throw new ApiError(
      400,
      'ACTOR_REQUIRED',
      'Choose who you are acting as (X-User-Id header is missing)',
    );
  }
  if (!OBJECT_ID_REGEX.test(id)) {
    throw new ApiError(400, 'INVALID_ACTOR', 'X-User-Id is not a valid team member id');
  }
  const actor = await TeamMember.findOne({ _id: id, isActive: true });
  if (!actor) {
    throw new ApiError(400, 'INVALID_ACTOR', 'X-User-Id does not match an active team member');
  }
  req.actor = actor;
  next();
}
