import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity, Comment, Counter, Incident, TeamMember } from '../src/models/index.js';
import { seedDatabase } from '../src/seed/seedDatabase.js';
import { assert, assertHas } from './helpers/assert.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const now = new Date('2026-12-10T12:00:00Z');

describe('seedDatabase', () => {
  it('inserts members, incidents across every state, comments and activity', async () => {
    const counts = await seedDatabase({ now });
    assert.equal(counts.members, 6);
    assert.equal(counts.incidents, 40);
    assert.equal(await TeamMember.countDocuments(), 6);
    assert.equal(await Incident.countDocuments(), 40);
    assert.equal(await Comment.countDocuments(), counts.comments);
    assert.equal(await Activity.countDocuments(), counts.activities);

    const statuses = await Incident.distinct('status');
    const severities = await Incident.distinct('severity');
    assert.deepEqual(statuses.sort(), ['Investigating', 'Open', 'Resolved']);
    assert.ok(severities.length >= 3);
  });

  it('keeps derived fields and history consistent', async () => {
    await seedDatabase({ now });
    const incidents = await Incident.find().lean();
    for (const inc of incidents) {
      assert.ok(inc.severityRank >= 1);
      assert.equal(inc.resolvedAt === null, inc.status !== 'Resolved');
      assert.ok(inc.createdAt.getTime() < now.getTime());
      if (inc.resolvedAt) assert.ok(inc.resolvedAt.getTime() > inc.createdAt.getTime());
    }
    assert.equal(await Activity.countDocuments({ type: 'created' }), 40);
    assert.equal(await Activity.countDocuments({ type: 'commented' }), await Comment.countDocuments());
  });

  it('continues the incident counter after the seeded keys', async () => {
    await seedDatabase({ now });
    assert.equal(await Counter.next('incident'), 41);
  });

  it('is deterministic and re-runnable', async () => {
    const first = await seedDatabase({ now });
    const severities1 = (await Incident.find().sort({ key: 1 }).lean()).map((i) => i.severity);
    const second = await seedDatabase({ now });
    const severities2 = (await Incident.find().sort({ key: 1 }).lean()).map((i) => i.severity);
    assert.deepEqual(second, first);
    assert.deepEqual(severities2, severities1);
  });

  it('produces data the API can serve', async () => {
    await seedDatabase({ now });
    const app = createApp({ nodeEnv: 'test' });
    const res = await request(app).get('/api/v1/incidents/INC-0001');
    assert.equal(res.status, 200);
    assertHas(res.body.data.reporter, 'name');
  });
});
