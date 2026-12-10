import { QueryClient } from '@tanstack/react-query';

/** Retry only on network or server errors; a 4xx will not fix itself. */
const shouldRetry = (failureCount, error) =>
  failureCount < 2 && (error?.status === 0 || error?.status >= 500);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry },
      mutations: { retry: false },
    },
  });
}
