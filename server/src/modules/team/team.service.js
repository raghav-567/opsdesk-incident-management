import { TeamMember } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';

/** Active members by name; with `includeInactive`, active ones first, then deactivated ones. */
export function listMembers({ includeInactive = false } = {}) {
  return includeInactive
    ? TeamMember.find().sort({ isActive: -1, name: 1 })
    : TeamMember.find({ isActive: true }).sort({ name: 1 });
}

/** Duplicate emails surface as Mongo 11000, which the error handler maps to 409 CONFLICT. */
export function createMember(data) {
  return TeamMember.create(data);
}

/**
 * Renames, re-roles, changes the email of, or (de)activates a member. Deactivating keeps the
 * member's history and existing assignments, but they can no longer act or be assigned.
 * The last active member cannot be deactivated: nobody could make changes afterwards.
 */
export async function updateMember(id, changes) {
  const member = await TeamMember.findById(id);
  if (!member) throw ApiError.notFound('Team member');

  if (changes.isActive === false && member.isActive) {
    const othersActive = await TeamMember.exists({ _id: { $ne: member._id }, isActive: true });
    if (!othersActive) {
      throw ApiError.conflict('At least one team member must stay active', {
        fields: ['isActive'],
      });
    }
  }

  member.set(changes);
  await member.save();
  return member;
}
