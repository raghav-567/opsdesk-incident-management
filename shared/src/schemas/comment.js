import { z } from 'zod';
import { LIMITS } from '../constants.js';

export const commentCreateSchema = z
  .object({
    body: z
      .string({ required_error: 'Comment cannot be empty' })
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(LIMITS.commentMax, `Comment must be at most ${LIMITS.commentMax} characters`),
  })
  .strict();
