import { z } from 'zod';
import { LIMITS, SEVERITIES, SORT_FIELDS, SORT_ORDERS, STATUSES } from '../constants.js';
import { objectIdSchema } from './common.js';

const title = z
  .string({ required_error: 'Title is required' })
  .trim()
  .min(LIMITS.titleMin, `Title must be at least ${LIMITS.titleMin} characters`)
  .max(LIMITS.titleMax, `Title must be at most ${LIMITS.titleMax} characters`);
const description = z
  .string()
  .trim()
  .max(LIMITS.descriptionMax, `Description must be at most ${LIMITS.descriptionMax} characters`);
const severity = z.enum(SEVERITIES, {
  errorMap: () => ({ message: `Severity must be one of ${SEVERITIES.join(', ')}` }),
});
const status = z.enum(STATUSES, {
  errorMap: () => ({ message: `Status must be one of ${STATUSES.join(', ')}` }),
});
const assignee = objectIdSchema.nullable();
const service = z
  .string()
  .trim()
  .max(LIMITS.serviceMax, `Service must be at most ${LIMITS.serviceMax} characters`);
const tags = z
  .array(z.string().trim().min(1, 'Tags cannot be empty').max(LIMITS.tagMax))
  .max(LIMITS.tagsMax, `At most ${LIMITS.tagsMax} tags`)
  .transform((list) => [...new Set(list.map((t) => t.toLowerCase()))]);

export const incidentFields = { title, description, severity, status, assignee, service, tags };

export const incidentCreateSchema = z
  .object({
    title,
    description: description.default(''),
    severity,
    status: status.default('Open'),
    assignee: assignee.default(null),
    service: service.default(''),
    tags: tags.default([]),
  })
  .strict();

export const incidentUpdateSchema = z
  .object(incidentFields)
  .partial()
  .strict()
  .refine((body) => Object.values(body).some((v) => v !== undefined), {
    message: 'At least one field must be provided',
  });

/** Accepts `a,b` strings or repeated params (arrays); empty → undefined. */
const csvEnum = (values) =>
  z.preprocess((v) => {
    if (v === undefined || v === null) return undefined;
    const list = (Array.isArray(v) ? v : String(v).split(','))
      .map((s) => String(s).trim())
      .filter(Boolean);
    return list.length ? list : undefined;
  }, z.array(z.enum(values)).optional());

export const incidentListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(LIMITS.searchMax)
    .optional()
    .transform((v) => v || undefined),
  status: csvEnum(STATUSES),
  severity: csvEnum(SEVERITIES),
  assignee: z.union([z.literal('unassigned'), objectIdSchema]).optional(),
  sort: z.enum(SORT_FIELDS).default('createdAt'),
  order: z.enum(SORT_ORDERS).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(LIMITS.pageSizeMax).default(LIMITS.pageSizeDefault),
});
