import { ApiError } from '../utils/ApiError.js';

/**
 * Validates request parts against Zod schemas and puts the parsed values on `req.valid`.
 * Express 5 makes `req.query` a read-only getter, so parsed values are never written back.
 * An invalid route param is a 400 INVALID_ID; anything else is a 400 VALIDATION_ERROR.
 */
export function validate({ params, query, body } = {}) {
  return (req, _res, next) => {
    req.valid = {};

    if (params) {
      const res = params.safeParse(req.params);
      if (!res.success) {
        const flat = res.error.flatten();
        const message = Object.values(flat.fieldErrors).flat()[0] ?? 'Invalid id';
        return next(ApiError.badRequest(message, flat, 'INVALID_ID'));
      }
      req.valid.params = res.data;
    }

    const formErrors = [];
    const fieldErrors = {};
    for (const [part, schema] of Object.entries({ query, body })) {
      if (!schema) continue;
      const res = schema.safeParse(req[part] ?? {});
      if (res.success) {
        req.valid[part] = res.data;
      } else {
        const flat = res.error.flatten();
        formErrors.push(...flat.formErrors);
        for (const [field, messages] of Object.entries(flat.fieldErrors)) {
          fieldErrors[field] = [...(fieldErrors[field] ?? []), ...messages];
        }
      }
    }

    if (formErrors.length || Object.keys(fieldErrors).length) {
      return next(ApiError.validation({ formErrors, fieldErrors }));
    }
    return next();
  };
}
