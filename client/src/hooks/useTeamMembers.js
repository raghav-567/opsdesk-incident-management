import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../api/queryKeys.js';
import { listTeamMembers } from '../api/team.js';

export function useTeamMembers() {
  return useQuery({
    queryKey: queryKeys.team,
    queryFn: ({ signal }) => listTeamMembers({ signal }),
    staleTime: 5 * 60_000,
  });
}
