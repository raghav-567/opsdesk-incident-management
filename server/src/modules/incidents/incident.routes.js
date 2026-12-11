import { Router } from 'express';
import { requireActor } from '../../middleware/actor.js';
import { validate } from '../../middleware/validate.js';
import {
  createIncidentBody,
  incidentIdParams,
  listIncidentsQuery,
  updateIncidentBody,
} from '../../validators/incident.validators.js';
import { activityRouter } from '../activity/activity.routes.js';
import { commentRouter } from '../comments/comment.routes.js';
import * as controller from './incident.controller.js';

export const incidentRouter = Router();

incidentRouter.use('/:id/activity', activityRouter);
incidentRouter.use('/:id/comments', commentRouter);

const byId = { params: incidentIdParams };

incidentRouter.get('/', validate({ query: listIncidentsQuery }), controller.list);
incidentRouter.post('/', validate({ body: createIncidentBody }), requireActor, controller.create);
incidentRouter.get('/:id', validate(byId), controller.get);
incidentRouter.patch(
  '/:id',
  validate({ ...byId, body: updateIncidentBody }),
  requireActor,
  controller.update,
);
incidentRouter.delete('/:id', validate(byId), requireActor, controller.remove);
