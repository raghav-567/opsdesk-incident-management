import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listActivity } from '../api/activity.js';
import { addComment, listComments } from '../api/comments.js';
import { getIncident } from '../api/incidents.js';
import { queryKeys } from '../api/queryKeys.js';

export function useIncident(key) {
  return useQuery({
    queryKey: queryKeys.incident(key),
    queryFn: ({ signal }) => getIncident(key, { signal }),
  });
}

export function useComments(key, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.comments(key),
    queryFn: ({ signal }) => listComments(key, { signal }),
    enabled,
  });
}

export function useActivity(key, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.activity(key),
    queryFn: ({ signal }) => listActivity(key, { signal }),
    enabled,
  });
}

export function useAddComment(key) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => addComment(key, body),
    onSuccess: (comment) => {
      queryClient.setQueryData(queryKeys.comments(key), (list = []) => [...list, comment]);
      queryClient.invalidateQueries({ queryKey: queryKeys.activity(key) });
    },
  });
}
