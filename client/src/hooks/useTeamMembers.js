import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../api/queryKeys.js';
import { createTeamMember, listTeamMembers, updateTeamMember } from '../api/team.js';

/** Active members: the Acting-as selector and assignee pickers. */
export function useTeamMembers() {
  return useQuery({
    queryKey: queryKeys.team,
    queryFn: ({ signal }) => listTeamMembers({ signal }),
    staleTime: 5 * 60_000,
  });
}

/** Every member, deactivated ones included (Team page). */
export function useAllTeamMembers() {
  return useQuery({
    queryKey: queryKeys.teamAll,
    queryFn: ({ signal }) => listTeamMembers({ includeInactive: true, signal }),
  });
}

/** A member change can rename people shown on incidents and the dashboard, so refresh those too. */
function invalidateAfterMemberChange(queryClient) {
  queryClient.invalidateQueries({ queryKey: queryKeys.team });
  queryClient.invalidateQueries({ queryKey: queryKeys.incidents });
  queryClient.invalidateQueries({ queryKey: ['incident'] });
  queryClient.invalidateQueries({ queryKey: queryKeys.stats });
}

export function useCreateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTeamMember,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.team }),
  });
}

export function useUpdateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }) => updateTeamMember(id, changes),
    onSuccess: () => invalidateAfterMemberChange(queryClient),
  });
}
