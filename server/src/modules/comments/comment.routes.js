import { Router } from 'express';
import { requireActor } from '../../middleware/actor.js';
import { validate } from '../../middleware/validate.js';
import { createCommentBody, incidentIdParams } from '../../validators/comment.validators.js';
import * as controller from './comment.controller.js';

/** Mounted at /incidents/:id/comments. */
export const commentRouter = Router({ mergeParams: true });

commentRouter.get('/', validate({ params: incidentIdParams }), controller.list);
commentRouter.post(
  '/',
  validate({ params: incidentIdParams, body: createCommentBody }),
  requireActor,
  controller.create,
);
