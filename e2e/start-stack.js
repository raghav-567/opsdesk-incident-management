/**
 * Starts the real OpsDesk backend for end-to-end tests, with nothing mocked:
 *   - a real mongod (the binary mongodb-memory-server already downloaded) on a temp data dir,
 *   - the seed data (seedDatabase),
 *   - the real Express app (createApp) on E2E_API_PORT (default 4100).
 *
 * It also serves a tiny control API on E2E_CONTROL_PORT (default 4101), used only by the e2e
 * specs to take the database down and bring it back, so the 503 path can be audited in the UI.
 * The control API is part of this harness, not of the application.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/src/app.js';
import { connectDb, disconnectDb } from '../server/src/db/connect.js';
import { seedDatabase } from '../server/src/seed/seedDatabase.js';

const API_PORT = Number(process.env.E2E_API_PORT ?? 4100);
const CONTROL_PORT = Number(process.env.E2E_CONTROL_PORT ?? 4101);
const CLIENT_ORIGIN = process.env.E2E_CLIENT_ORIGIN ?? 'http://localhost:5174';

const dbPath = await mkdtemp(join(tmpdir(), 'opsdesk-e2e-'));
const mongod = await MongoMemoryServer.create({
  instance: { dbPath, storageEngine: 'wiredTiger', launchTimeout: 60_000 },
});
const uri = mongod.getUri('opsdesk-e2e');

await connectDb(uri);
await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
const counts = await seedDatabase();
console.log(`[e2e] mongod ${uri} (data in ${dbPath}); seeded`, counts);

// 'production' mirrors a real deployment: no stack traces, rate limiting on.
const app = createApp({ clientOrigin: CLIENT_ORIGIN, nodeEnv: 'production' });
const api = app.listen(API_PORT, () =>
  console.log(`[e2e] OpsDesk API on http://localhost:${API_PORT}/api/v1`),
);

const control = createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  try {
    if (req.method !== 'POST') return reply(405, { error: 'POST only' });
    if (req.url === '/db/disconnect') {
      await disconnectDb();
      return reply(200, { db: 'disconnected' });
    }
    if (req.url === '/db/connect') {
      if (mongoose.connection.readyState !== 1) await connectDb(uri);
      return reply(200, { db: 'connected' });
    }
    if (req.url === '/db/reseed') {
      return reply(200, await seedDatabase());
    }
    return reply(404, { error: 'unknown control route' });
  } catch (err) {
    return reply(500, { error: err.message });
  }
});
control.listen(CONTROL_PORT, '127.0.0.1', () =>
  console.log(`[e2e] control API on http://127.0.0.1:${CONTROL_PORT}`),
);

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  api.close();
  control.close();
  await disconnectDb().catch(() => {});
  await mongod.stop();
  await rm(dbPath, { recursive: true, force: true });
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
