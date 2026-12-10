import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity, Comment, Counter, Incident, TeamMember } from '../src/models/index.js';
import { seedDatabase } from '../src/seed/seedDatabase.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const now = new Date('2026-12-10T12:00:00Z');

describe('seedDatabase', () => {
  it('inserts members, incidents across every state, comments and activity', async () => {
    const counts = await seedDatabase({ now });
    expect(counts.members).toBe(6);
    expect(counts.incidents).toBe(40);
    expect(await TeamMember.countDocuments()).toBe(6);
    expect(await Incident.countDocuments()).toBe(40);
    expect(await Comment.countDocuments()).toBe(counts.comments);
    expect(await Activity.countDocuments()).toBe(counts.activities);

    const statuses = await Incident.distinct('status');
    const severities = await Incident.distinct('severity');
    expect(statuses.sort()).toEqual(['Investigating', 'Open', 'Resolved']);
    expect(severities.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps derived fields and history consistent', async () => {
    await seedDatabase({ now });
    const incidents = await Incident.find().lean();
    for (const inc of incidents) {
      expect(inc.severityRank).toBeGreaterThanOrEqual(1);
      expect(inc.resolvedAt === null).toBe(inc.status !== 'Resolved');
      expect(inc.createdAt.getTime()).toBeLessThan(now.getTime());
      if (inc.resolvedAt) expect(inc.resolvedAt.getTime()).toBeGreaterThan(inc.createdAt.getTime());
    }
    const created = await Activity.countDocuments({ type: 'created' });
    expect(created).toBe(40);
    const commented = await Activity.countDocuments({ type: 'commented' });
    expect(commented).toBe(await Comment.countDocuments());
  });

  it('continues the incident counter after the seeded keys', async () => {
    await seedDatabase({ now });
    expect(await Counter.next('incident')).toBe(41);
  });

  it('is deterministic and re-runnable', async () => {
    const first = await seedDatabase({ now });
    const severities1 = (await Incident.find().sort({ key: 1 }).lean()).map((i) => i.severity);
    const second = await seedDatabase({ now });
    const severities2 = (await Incident.find().sort({ key: 1 }).lean()).map((i) => i.severity);
    expect(second).toEqual(first);
    expect(severities2).toEqual(severities1);
  });

  it('produces data the API can serve', async () => {
    await seedDatabase({ now });
    const app = createApp({ nodeEnv: 'test' });
    const res = await request(app).get('/api/v1/incidents/INC-0001');
    expect(res.status).toBe(200);
    expect(res.body.data.reporter).toHaveProperty('name');
  });
});
