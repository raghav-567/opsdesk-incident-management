/**
 * Route-param validators. The Zod schemas themselves live in @opsdesk/shared, so the API and the
 * client forms enforce identical rules; this layer names them for the routes that use them.
 */
export { incidentIdParamSchema as incidentIdParams, idParamSchema as idParams } from '@opsdesk/shared';
