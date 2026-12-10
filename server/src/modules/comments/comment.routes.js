import { Router } from 'express';
import { commentCreateSchema, incidentIdParamSchema } from '@opsdesk/shared';
import { requireActor } from '../../middleware/actor.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './comment.controller.js';

/** Mounted at /incidents/:id/comments. */
export const commentRouter = Router({ mergeParams: true });

const params = incidentIdParamSchema;

commentRouter.get('/', validate({ params }), controller.list);
commentRouter.post(
  '/',
  validate({ params, body: commentCreateSchema }),
  requireActor,
  controller.create,
);
