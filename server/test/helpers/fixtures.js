import { formatIncidentKey } from '@opsdesk/shared';
import { Counter, Incident, TeamMember } from '../../src/models/index.js';

let memberSeq = 0;

export function createMember(overrides = {}) {
  memberSeq += 1;
  return TeamMember.create({
    name: `Member ${memberSeq}`,
    email: `member${memberSeq}@opsdesk.test`,
    ...overrides,
  });
}

/** Inserts an incident directly through the model (bypassing the service and activity log). */
export async function insertIncident(reporter, overrides = {}) {
  const seq = await Counter.next('incident');
  return Incident.create({
    key: formatIncidentKey(seq),
    title: `Incident ${seq}`,
    severity: 'Medium',
    reporter: reporter._id ?? reporter,
    ...overrides,
  });
}
