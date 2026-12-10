import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../api/queryKeys.js';
import { getDashboardStats } from '../api/stats.js';

/** Dashboard numbers; refreshed every minute while the page is open. */
export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: ({ signal }) => getDashboardStats({ signal }),
    refetchInterval: 60_000,
  });
}
