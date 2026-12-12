import { z } from 'zod';
import { LIMITS, ROLES } from '../constants.js';
import { requiredString } from './common.js';

export const teamMemberCreateSchema = z
  .object({
    name: requiredString('Name is required')
      .trim()
      .min(LIMITS.nameMin, `Name must be at least ${LIMITS.nameMin} characters`)
      .max(LIMITS.nameMax),
    email: requiredString('Email is required')
      .trim()
      .toLowerCase()
      .email('Must be a valid email address')
      .max(254),
    role: z.enum(ROLES, { error: () => `Role must be one of ${ROLES.join(', ')}` }).default('engineer'),
  })
  .strict();
