import { z } from 'zod';
import { LIMITS } from '../constants.js';
import { requiredString } from './common.js';

export const commentCreateSchema = z
  .object({
    body: requiredString('Comment cannot be empty')
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(LIMITS.commentMax, `Comment must be at most ${LIMITS.commentMax} characters`),
  })
  .strict();
