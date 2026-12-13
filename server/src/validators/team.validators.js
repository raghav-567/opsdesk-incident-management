/**
 * Team member validators: create (name, normalised email, role default "engineer"), update
 * (any of name/email/role/isActive, at least one), the list query and the `:id` param.
 */
export {
  teamMemberCreateSchema as createTeamMemberBody,
  teamMemberUpdateSchema as updateTeamMemberBody,
  teamMemberListQuerySchema as listTeamMembersQuery,
} from '@opsdesk/shared';
export { idParams as teamMemberIdParams } from './common.validators.js';
