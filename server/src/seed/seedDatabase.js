import { formatIncidentKey } from '@opsdesk/shared';
import { Activity, Comment, Counter, Incident, TeamMember } from '../models/index.js';
import { ensureIndexes } from '../db/connect.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const MEMBERS = [
  { name: 'Ava Patel', email: 'ava.patel@opsdesk.dev', role: 'lead' },
  { name: 'Ben Okafor', email: 'ben.okafor@opsdesk.dev', role: 'engineer' },
  { name: 'Chen Wei', email: 'chen.wei@opsdesk.dev', role: 'engineer' },
  { name: 'Dana Ruiz', email: 'dana.ruiz@opsdesk.dev', role: 'manager' },
  { name: 'Eli Novak', email: 'eli.novak@opsdesk.dev', role: 'engineer' },
  { name: 'Farah Haddad', email: 'farah.haddad@opsdesk.dev', role: 'engineer' },
];

const SCENARIOS = [
  ['Checkout API p99 latency above 2s', 'checkout-api', ['latency', 'api']],
  ['Payments webhook deliveries failing', 'payments', ['webhooks']],
  ['Primary Postgres replica lag > 5 min', 'orders-db', ['database', 'replication']],
  ['Login returns 502 for some EU users', 'auth-gateway', ['auth', 'eu']],
  ['Kubernetes node pool out of memory', 'k8s-prod', ['kubernetes', 'capacity']],
  ['Search index stale since last deploy', 'search', ['deploy']],
  ['TLS certificate expiring on status page', 'status-page', ['tls']],
  ['Email notifications delayed by 30 min', 'notifier', ['queue']],
  ['CDN cache hit ratio dropped to 40%', 'cdn', ['performance']],
  ['Nightly backup job failed', 'backups', ['database', 'cron']],
  ['Error rate spike after v2.14 rollout', 'web-frontend', ['deploy', 'errors']],
  ['Redis evictions causing session logouts', 'sessions', ['cache']],
  ['S3 bucket permissions too broad', 'storage', ['security']],
  ['Disk usage at 92% on log cluster', 'logging', ['capacity']],
  ['Mobile push tokens not refreshing', 'mobile-api', ['mobile']],
  ['Inventory sync with warehouse stalled', 'inventory', ['integration']],
  ['Grafana dashboards not loading', 'observability', ['tooling']],
  ['CI pipeline queue time over 40 min', 'ci', ['tooling']],
  ['DNS resolution intermittent in us-east', 'networking', ['dns']],
  ['Rate limiter blocking partner traffic', 'public-api', ['api', 'partners']],
];

const COMMENTS = [
  'Looking into it now.',
  'Rolled back the last deploy to rule it out.',
  'Metrics show the spike started around the top of the hour.',
  'Customer support has three tickets linked to this.',
  'Root cause looks like a config change; preparing a fix.',
  'Fix deployed, monitoring for 30 minutes.',
  'Adding a runbook entry once this is closed.',
  'Paging the database on-call for a second pair of eyes.',
];

/** Small deterministic PRNG so every seed run produces the same data set. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Validates `doc` (running model hooks such as severityRank/resolvedAt) and returns a raw object
 * with the given timestamps, so seeded history can be back-dated.
 */
async function prepare(doc, timestamps) {
  await doc.validate();
  return { ...doc.toObject({ depopulate: true }), ...timestamps };
}

const memberRef = (m) => (m ? { id: String(m._id), name: m.name } : null);

/**
 * Wipes OpsDesk collections and inserts a deterministic demo data set:
 * 6 team members, `incidentCount` incidents spread over the last 14 days, comments and a
 * consistent activity history. Returns the counts inserted.
 */
export async function seedDatabase({ incidentCount = 40, now = new Date(), seed = 42 } = {}) {
  const rand = mulberry32(seed);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const nowMs = now.getTime();

  await Promise.all(
    [Activity, Comment, Counter, Incident, TeamMember].map((m) => m.deleteMany({})),
  );
  // After the wipe, so old duplicates cannot block a unique index; before the inserts, so the
  // demo data is checked against it.
  await ensureIndexes();

  const members = await TeamMember.insertMany(MEMBERS);

  const incidents = [];
  const comments = [];
  const activities = [];

  for (let i = 0; i < incidentCount; i += 1) {
    const [title, service, tags] = SCENARIOS[i % SCENARIOS.length];
    const r = rand();
    const severity = r < 0.12 ? 'Critical' : r < 0.4 ? 'High' : r < 0.75 ? 'Medium' : 'Low';
    const s = rand();
    const status = s < 0.3 ? 'Open' : s < 0.55 ? 'Investigating' : 'Resolved';
    const reporter = pick(members);
    const assignee = status === 'Open' && rand() < 0.4 ? null : pick(members);

    const createdMs = nowMs - Math.floor(rand() * 14 * DAY) - HOUR;
    const resolvedMs =
      status === 'Resolved'
        ? Math.min(nowMs - MINUTE, createdMs + Math.floor((0.5 + rand() * 35.5) * HOUR))
        : null;
    const lastMs = resolvedMs ?? Math.min(nowMs - MINUTE, createdMs + 2 * HOUR);

    const doc = new Incident({
      key: formatIncidentKey(i + 1),
      title: i < SCENARIOS.length ? title : `${title} (recurrence)`,
      description: `Detected by monitoring on ${service}. See linked dashboards for details.`,
      severity,
      status,
      assignee: assignee?._id ?? null,
      reporter: reporter._id,
      service,
      tags,
    });
    const raw = await prepare(doc, {
      createdAt: new Date(createdMs),
      updatedAt: new Date(lastMs),
      resolvedAt: resolvedMs ? new Date(resolvedMs) : null,
    });
    incidents.push(raw);

    const log = (type, actor, atMs, changes = []) =>
      activities.push({
        incident: raw._id,
        actor: actor._id,
        type,
        changes,
        createdAt: new Date(atMs),
      });

    log('created', reporter, createdMs);
    if (assignee) {
      log('assigned', reporter, createdMs + 5 * MINUTE, [
        { field: 'assignee', from: null, to: memberRef(assignee) },
      ]);
    }
    const worker = assignee ?? reporter;
    if (status !== 'Open') {
      log('status_changed', worker, createdMs + 15 * MINUTE, [
        { field: 'status', from: 'Open', to: 'Investigating' },
      ]);
    }
    if (status === 'Resolved') {
      log('status_changed', worker, resolvedMs, [
        { field: 'status', from: 'Investigating', to: 'Resolved' },
      ]);
    }

    const commentCount = Math.floor(rand() * 4);
    for (let c = 0; c < commentCount; c += 1) {
      const author = c === 0 ? worker : pick(members);
      const atMs = createdMs + Math.floor(((c + 1) / (commentCount + 1)) * (lastMs - createdMs));
      const comment = await prepare(
        new Comment({ incident: raw._id, author: author._id, body: pick(COMMENTS) }),
        { createdAt: new Date(atMs), updatedAt: new Date(atMs) },
      );
      comments.push(comment);
      log('commented', author, atMs);
    }
  }

  // Raw inserts keep the back-dated timestamps (Mongoose would overwrite them).
  await Incident.collection.insertMany(incidents);
  if (comments.length) await Comment.collection.insertMany(comments);
  await Activity.collection.insertMany(activities);
  await Counter.create({ _id: 'incident', seq: incidentCount });

  return {
    members: members.length,
    incidents: incidents.length,
    comments: comments.length,
    activities: activities.length,
  };
}
