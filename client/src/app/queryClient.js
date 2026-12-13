import { QueryClient } from '@tanstack/react-query';

/**
 * Retry only what can fix itself: network failures and server errors, never a 4xx.
 * A 503 DATABASE_UNAVAILABLE gets more attempts, since the database usually comes back
 * (the error panel says "retrying" while this runs).
 */
export const shouldRetry = (failureCount, error) => {
  if (error?.code === 'DATABASE_UNAVAILABLE') return failureCount < 5;
  return failureCount < 2 && (error?.status === 0 || error?.status >= 500);
};

/** Exponential backoff capped at 10 s: 1 s, 2 s, 4 s, 8 s, 10 s. */
export const retryDelay = (attempt) => Math.min(1000 * 2 ** attempt, 10_000);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry, retryDelay },
      mutations: { retry: false },
    },
  });
}
