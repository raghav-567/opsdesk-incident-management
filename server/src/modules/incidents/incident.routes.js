import { Router } from 'express';
import {
  incidentCreateSchema,
  incidentIdParamSchema,
  incidentListQuerySchema,
  incidentUpdateSchema,
} from '@opsdesk/shared';
import { requireActor } from '../../middleware/actor.js';
import { validate } from '../../middleware/validate.js';
import { activityRouter } from '../activity/activity.routes.js';
import { commentRouter } from '../comments/comment.routes.js';
import * as controller from './incident.controller.js';

export const incidentRouter = Router();

incidentRouter.use('/:id/activity', activityRouter);
incidentRouter.use('/:id/comments', commentRouter);

const byId = { params: incidentIdParamSchema };

incidentRouter.get('/', validate({ query: incidentListQuerySchema }), controller.list);
incidentRouter.post('/', validate({ body: incidentCreateSchema }), requireActor, controller.create);
incidentRouter.get('/:id', validate(byId), controller.get);
incidentRouter.patch(
  '/:id',
  validate({ ...byId, body: incidentUpdateSchema }),
  requireActor,
  controller.update,
);
incidentRouter.delete('/:id', validate(byId), requireActor, controller.remove);
