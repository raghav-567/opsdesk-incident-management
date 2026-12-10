import { z } from 'zod';
import { INCIDENT_KEY_REGEX, OBJECT_ID_REGEX } from '../constants.js';

export const objectIdSchema = z.string().regex(OBJECT_ID_REGEX, 'Must be a valid id');

/** `:id` route param for incidents: a Mongo ObjectId or a key like INC-0042. */
export const incidentIdParamSchema = z.object({
  id: z
    .string()
    .trim()
    .refine((v) => OBJECT_ID_REGEX.test(v) || INCIDENT_KEY_REGEX.test(v.toUpperCase()), {
      message: 'Must be an incident id or key (e.g. INC-0001)',
    }),
});

export const idParamSchema = z.object({ id: objectIdSchema });
