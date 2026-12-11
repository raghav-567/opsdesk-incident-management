import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { incidentIdParams } from '../../validators/common.validators.js';
import { listActivityForIncident } from './activity.service.js';

/** Mounted at /incidents/:id/activity. */
export const activityRouter = Router({ mergeParams: true });

activityRouter.get('/', validate({ params: incidentIdParams }), async (req, res) => {
  res.json({ data: await listActivityForIncident(req.valid.params.id) });
});
