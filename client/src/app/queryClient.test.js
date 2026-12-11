import { describe, expect, it } from 'vitest';
import { retryDelay, shouldRetry } from './queryClient.js';

describe('query retry policy', () => {
  it('never retries client errors', () => {
    expect(shouldRetry(0, { status: 400, code: 'VALIDATION_ERROR' })).toBe(false);
    expect(shouldRetry(0, { status: 404, code: 'NOT_FOUND' })).toBe(false);
  });

  it('retries network and server errors twice', () => {
    expect(shouldRetry(1, { status: 0, code: 'NETWORK_ERROR' })).toBe(true);
    expect(shouldRetry(1, { status: 500 })).toBe(true);
    expect(shouldRetry(2, { status: 500 })).toBe(false);
  });

  it('keeps retrying a database outage longer, with capped backoff', () => {
    const down = { status: 503, code: 'DATABASE_UNAVAILABLE' };
    expect(shouldRetry(4, down)).toBe(true);
    expect(shouldRetry(5, down)).toBe(false);
    expect([0, 1, 2, 3, 4, 5].map(retryDelay)).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
  });
});
