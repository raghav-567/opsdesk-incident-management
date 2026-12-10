import { http } from './http.js';

export const listTeamMembers = async ({ signal } = {}) =>
  (await http('/team-members', { signal })).data;
