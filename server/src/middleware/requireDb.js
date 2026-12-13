import { isDbConnected } from '../db/connect.js';
import { ApiError } from '../utils/ApiError.js';

export const databaseUnavailable = () =>
  new ApiError(503, 'DATABASE_UNAVAILABLE', 'The database is unavailable. Try again shortly.');

/**
 * Fails fast with 503 while MongoDB is not connected, instead of letting a query hang or throw a
 * generic error. Mounted on every data router; /health is excluded so it can report the outage.
 */
export function requireDb(_req, _res, next) {
  next(isDbConnected() ? undefined : databaseUnavailable());
}
