import { Router } from 'express';
import { incidentIdParamSchema } from '@opsdesk/shared';
import { validate } from '../../middleware/validate.js';
import { listActivityForIncident } from './activity.service.js';

/** Mounted at /incidents/:id/activity. */
export const activityRouter = Router({ mergeParams: true });

activityRouter.get('/', validate({ params: incidentIdParamSchema }), async (req, res) => {
  res.json({ data: await listActivityForIncident(req.valid.params.id) });
});
