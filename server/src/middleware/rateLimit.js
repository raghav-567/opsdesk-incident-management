import { rateLimit } from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

/** Light limit on writes only (120/min per IP). Disabled in tests. */
export function writeRateLimit(nodeEnv) {
  return rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => nodeEnv === 'test' || ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Too many changes, slow down and retry shortly')),
  });
}
