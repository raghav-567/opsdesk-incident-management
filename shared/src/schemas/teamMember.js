import { z } from 'zod';
import { LIMITS, ROLES } from '../constants.js';

export const teamMemberCreateSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(LIMITS.nameMin, `Name must be at least ${LIMITS.nameMin} characters`)
      .max(LIMITS.nameMax),
    email: z.string({ required_error: 'Email is required' }).trim().toLowerCase().email().max(254),
    role: z.enum(ROLES).default('engineer'),
  })
  .strict();
