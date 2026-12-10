import { TeamMember } from '../../models/index.js';

export function listActiveMembers() {
  return TeamMember.find({ isActive: true }).sort({ name: 1 });
}

/** Duplicate emails surface as Mongo 11000, which the error handler maps to 409 CONFLICT. */
export function createMember(data) {
  return TeamMember.create(data);
}
