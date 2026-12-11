import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { createTeamMemberBody } from '../../validators/team.validators.js';
import * as controller from './team.controller.js';

export const teamRouter = Router();

teamRouter.get('/', controller.list);
// No actor required: the first member has to be creatable on an empty database.
teamRouter.post('/', validate({ body: createTeamMemberBody }), controller.create);
