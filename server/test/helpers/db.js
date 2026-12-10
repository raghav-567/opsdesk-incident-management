import { afterAll, afterEach, beforeAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDb, disconnectDb } from '../../src/db/connect.js';

/**
 * Registers hooks that start an in-memory MongoDB for this test file, wipe every collection
 * after each test and shut it down at the end.
 */
export function useTestDb() {
  let mongod;

  beforeAll(async () => {
    // A freshly downloaded mongod is scanned by macOS on its first launch, which can exceed the
    // library's 10 s default.
    mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
    await connectDb(mongod.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await disconnectDb();
    await mongod?.stop();
  });
}
