import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createIncident, deleteIncident, updateIncident } from '../api/incidents.js';
import { queryKeys } from '../api/queryKeys.js';

/** Everything an incident change can make stale: lists, its detail, its timeline, the dashboard. */
function invalidateAfterChange(queryClient, key) {
  queryClient.invalidateQueries({ queryKey: queryKeys.incidents });
  queryClient.invalidateQueries({ queryKey: queryKeys.stats });
  if (key) queryClient.invalidateQueries({ queryKey: queryKeys.activity(key) });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createIncident,
    onSuccess: (incident) => {
      queryClient.setQueryData(queryKeys.incident(incident.key), incident);
      invalidateAfterChange(queryClient, incident.key);
    },
  });
}

/**
 * PATCH an incident. With `optimistic: true` the cached detail is updated immediately and rolled
 * back if the server rejects the change (used for inline status changes).
 */
export function useUpdateIncident(key, { optimistic = false } = {}) {
  const queryClient = useQueryClient();
  const detailKey = queryKeys.incident(key);
  return useMutation({
    mutationFn: (changes) => updateIncident(key, changes),
    onMutate: async (changes) => {
      if (!optimistic) return undefined;
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previous = queryClient.getQueryData(detailKey);
      if (previous) queryClient.setQueryData(detailKey, { ...previous, ...changes });
      return { previous };
    },
    onError: (_err, _changes, context) => {
      if (context?.previous) queryClient.setQueryData(detailKey, context.previous);
    },
    onSuccess: (incident) => queryClient.setQueryData(detailKey, incident),
    onSettled: () => invalidateAfterChange(queryClient, key),
  });
}

export function useDeleteIncident(key) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteIncident(key),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.incident(key) });
      invalidateAfterChange(queryClient);
    },
  });
}
