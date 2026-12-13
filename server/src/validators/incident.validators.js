/**
 * Incident request validators.
 * - createIncidentBody: strict; title + severity required, server-owned fields (key, reporter,
 *   resolvedAt, deletedAt) are rejected as unknown keys.
 * - updateIncidentBody: strict partial; at least one field.
 * - listIncidentsQuery: coerces page/limit, splits comma lists, whitelists sort fields.
 */
export {
  incidentCreateSchema as createIncidentBody,
  incidentUpdateSchema as updateIncidentBody,
  incidentListQuerySchema as listIncidentsQuery,
} from '@opsdesk/shared';
export { incidentIdParams } from './common.validators.js';
