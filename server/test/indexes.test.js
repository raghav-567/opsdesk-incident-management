import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db/connect.js';
import { TeamMember } from '../src/models/index.js';
import { seedDatabase } from '../src/seed/seedDatabase.js';
import { assert, assertApiError } from './helpers/assert.js';

/**
 * Regression: models are compiled at import time, before connect(), and with bufferCommands off
 * Mongoose's automatic index build failed silently, so the real server ran with no unique
 * indexes (duplicate emails were accepted). These tests go through connectDb() only, with no
 * manual syncIndexes(), exactly as server.js and the seed do.
 */
describe('index creation on connect', () => {
  let mongod;
  const app = createApp({ nodeEnv: 'test' });
  const indexKeys = async (model) =>
    (await model.collection.indexes()).map((i) => ({ key: i.key, unique: Boolean(i.unique) }));

  before(async () => {
    mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  });

  after(async () => {
    await disconnectDb();
    await mongod?.stop();
  });

  it('connectDb creates every schema index, unique ones included', async () => {
    await connectDb(mongod.getUri('indexes-a'));
    const db = mongoose.connection.db;
    const names = (await db.listCollections().toArray()).map((c) => c.name);
    for (const c of ['teammembers', 'incidents', 'comments', 'activities']) {
      assert.ok(names.includes(c), `${c} collection exists`);
    }

    assert.deepEqual(
      (await indexKeys(TeamMember)).find((i) => i.key.email),
      { key: { email: 1 }, unique: true },
    );
    const incidentIndexes = await indexKeys(mongoose.model('Incident'));
    assert.deepEqual(
      incidentIndexes.find((i) => i.key.key),
      { key: { key: 1 }, unique: true },
    );
    assert.ok(incidentIndexes.some((i) => i.key.assignee === 1));
    assert.ok(incidentIndexes.some((i) => i.key.deletedAt === 1 && i.key.severityRank === 1));
  });

  it('a duplicate email is refused with 409 through the API', async () => {
    const body = { name: 'Ava Patel', email: 'ava@example.com' };
    assert.equal((await request(app).post('/api/v1/team-members').send(body)).status, 201);
    const dup = await request(app)
      .post('/api/v1/team-members')
      .send({ ...body, email: 'AVA@example.com' });
    assertApiError(dup, 409, 'CONFLICT');
    await disconnectDb();
  });

  it('existing duplicates stop boot with a readable error, and the seed repairs the database', async () => {
    const uri = mongod.getUri('indexes-b');
    await connectDb(uri, { indexes: false });
    await TeamMember.collection.insertMany([
      { name: 'One', email: 'same@example.com', role: 'engineer', isActive: true },
      { name: 'Two', email: 'same@example.com', role: 'engineer', isActive: true },
    ]);
    await disconnectDb();

    await assert.rejects(connectDb(uri), /Cannot create a unique index on teammembers/);
    await disconnectDb();

    await connectDb(uri, { indexes: false });
    await seedDatabase();
    assert.ok((await indexKeys(TeamMember)).some((i) => i.key.email && i.unique));
    await disconnectDb();
    await connectDb(uri); // boots cleanly now
  });
});
