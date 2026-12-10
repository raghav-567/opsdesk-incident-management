/** Every TanStack Query key in one place, so invalidation stays consistent. */
export const queryKeys = {
  team: ['team-members'],
  incidents: ['incidents'],
  incidentList: (params) => ['incidents', 'list', params],
  incident: (key) => ['incident', key],
  comments: (key) => ['comments', key],
  activity: (key) => ['activity', key],
  stats: ['stats'],
};
