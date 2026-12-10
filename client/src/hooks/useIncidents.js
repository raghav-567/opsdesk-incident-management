import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listIncidents } from '../api/incidents.js';
import { queryKeys } from '../api/queryKeys.js';

export const PAGE_SIZE = 20;

/** The incident list for the given filters; keeps the previous page visible while loading. */
export function useIncidents(filters) {
  const params = { ...filters, limit: PAGE_SIZE };
  return useQuery({
    queryKey: queryKeys.incidentList(params),
    queryFn: ({ signal }) => listIncidents(params, { signal }),
    placeholderData: keepPreviousData,
  });
}
