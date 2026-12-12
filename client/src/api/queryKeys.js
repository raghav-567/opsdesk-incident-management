/** Every TanStack Query key in one place, so invalidation stays consistent. */
export const queryKeys = {
  /** Prefix of every team query: invalidating it refreshes both lists. */
  team: ['team-members'],
  teamAll: ['team-members', 'all'],
  incidents: ['incidents'],
  incidentList: (params) => ['incidents', 'list', params],
  incident: (key) => ['incident', key],
  comments: (key) => ['comments', key],
  activity: (key) => ['activity', key],
  stats: ['stats'],
};
