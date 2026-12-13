import { Router } from 'express';
import { requireActor } from '../../middleware/actor.js';
import { validate } from '../../middleware/validate.js';
import {
  createTeamMemberBody,
  listTeamMembersQuery,
  teamMemberIdParams,
  updateTeamMemberBody,
} from '../../validators/team.validators.js';
import * as controller from './team.controller.js';

export const teamRouter = Router();

teamRouter.get('/', validate({ query: listTeamMembersQuery }), controller.list);
// No actor required: the first member has to be creatable on an empty database.
teamRouter.post('/', validate({ body: createTeamMemberBody }), controller.create);
teamRouter.patch(
  '/:id',
  validate({ params: teamMemberIdParams, body: updateTeamMemberBody }),
  requireActor,
  controller.update,
);
