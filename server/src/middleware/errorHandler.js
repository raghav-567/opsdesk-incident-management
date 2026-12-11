import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { databaseUnavailable } from './requireDb.js';

const DB_UNAVAILABLE_ERRORS = new Set([
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
  'MongoNotConnectedError',
  'MongoTopologyClosedError',
]);

/** True for errors that mean "MongoDB cannot be reached", as opposed to a bad query. */
export function isDbUnavailableError(err) {
  if (!err) return false;
  if (DB_UNAVAILABLE_ERRORS.has(err.name)) return true;
  // Raised by Mongoose when a query runs while disconnected and bufferCommands is false.
  return typeof err.message === 'string' && err.message.includes('bufferCommands = false');
}

/** Maps any thrown error to `{ error: { code, message, details? } }` with the right status. */
function normalize(err) {
  if (err instanceof ApiError) return err;

  if (isDbUnavailableError(err)) return databaseUnavailable();

  if (err instanceof ZodError) return ApiError.validation(err.flatten());

  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`, undefined, 'INVALID_ID');
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, [e.message]]),
    );
    return ApiError.validation({ formErrors: [], fieldErrors });
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue ?? err.keyPattern ?? {});
    return ApiError.conflict(`Duplicate value for ${fields.join(', ') || 'a unique field'}`, {
      fields,
    });
  }

  // Errors raised by express.json() (body-parser).
  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  if (err?.type === 'entity.parse.failed') {
    return ApiError.badRequest('Request body is not valid JSON', undefined, 'INVALID_JSON');
  }

  return null;
}

export function errorHandler(nodeEnv = 'development') {
  // Express identifies error middleware by its four parameters, so _next must stay.
  return (err, req, res, _next) => {
    const known = normalize(err);
    if (known) {
      const body = { code: known.code, message: known.message };
      if (known.details !== undefined) body.details = known.details;
      return res.status(known.status).json({ error: body });
    }

    if (nodeEnv !== 'test') console.error(err);
    const body = { code: 'INTERNAL_ERROR', message: 'Something went wrong' };
    if (nodeEnv === 'development') body.stack = err?.stack;
    return res.status(500).json({ error: body });
  };
}
