import { z } from 'zod';
import { LIMITS, ROLES } from '../constants.js';
import { requiredString } from './common.js';

const name = requiredString('Name is required')
  .trim()
  .min(LIMITS.nameMin, `Name must be at least ${LIMITS.nameMin} characters`)
  .max(LIMITS.nameMax, `Name must be at most ${LIMITS.nameMax} characters`);
const email = requiredString('Email is required')
  .trim()
  .toLowerCase()
  .email('Must be a valid email address')
  .max(254);
const role = z.enum(ROLES, { error: () => `Role must be one of ${ROLES.join(', ')}` });

export const teamMemberFields = { name, email, role };

export const teamMemberCreateSchema = z
  .object({ name, email, role: role.default('engineer') })
  .strict();

/** PATCH body: any of name, email, role, isActive; at least one, no other keys. */
export const teamMemberUpdateSchema = z
  .object({
    name,
    email,
    role,
    isActive: z.boolean({ error: () => 'isActive must be true or false' }),
  })
  .partial()
  .strict()
  .refine((body) => Object.values(body).some((v) => v !== undefined), {
    message: 'At least one field must be provided',
  });

/** GET /team-members: active members only unless `includeInactive=true`. */
export const teamMemberListQuerySchema = z.object({
  includeInactive: z
    .enum(['true', 'false'], { error: () => 'includeInactive must be true or false' })
    .optional()
    .transform((v) => v === 'true'),
});
