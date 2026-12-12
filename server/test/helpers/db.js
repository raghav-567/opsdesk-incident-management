import { after, afterEach, before } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDb, disconnectDb } from '../../src/db/connect.js';

/**
 * Registers hooks that start an in-memory MongoDB for this test file, wipe every collection
 * after each test and shut it down at the end. Call at the top level of a test file.
 * Returns an accessor for the running server (used by the database-error tests to reconnect).
 */
export function useTestDb() {
  let mongod;

  before(async () => {
    // A freshly downloaded mongod is scanned by macOS on its first launch, which can exceed the
    // library's 10 s default.
    mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
    // connectDb builds the indexes itself, exactly as in production (no manual syncIndexes here,
    // which once hid that the real server never created them).
    await connectDb(mongod.getUri());
  });

  afterEach(async () => {
    if (mongoose.connection.readyState !== 1) return;
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  after(async () => {
    await disconnectDb();
    await mongod?.stop();
  });

  return { uri: () => mongod.getUri() };
}
