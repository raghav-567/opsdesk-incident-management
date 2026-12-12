import { http } from './http.js';

/** Active members by default; `includeInactive` adds deactivated ones (for the Team page). */
export const listTeamMembers = async ({ includeInactive = false, signal } = {}) =>
  (
    await http('/team-members', {
      query: includeInactive ? { includeInactive } : undefined,
      signal,
    })
  ).data;

export const createTeamMember = async (body) =>
  (await http('/team-members', { method: 'POST', body })).data;

export const updateTeamMember = async (id, body) =>
  (await http(`/team-members/${encodeURIComponent(id)}`, { method: 'PATCH', body })).data;
