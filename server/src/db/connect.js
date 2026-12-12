import mongoose from 'mongoose';
// Register every model before connecting, so ensureIndexes() below sees all of them.
import '../models/index.js';

mongoose.set('strictQuery', true);
// Fail fast: without buffering, a query while disconnected errors immediately (mapped to 503)
// instead of waiting ~10 s for a connection that may never come.
mongoose.set('bufferCommands', false);
// Mongoose's automatic index build runs when a model is compiled, which happens at import time,
// before connect(). With buffering off it fails silently, so no index (unique ones included)
// would ever be created. Indexes are built explicitly after connecting instead.
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);

/**
 * Creates every index declared in the schemas (unique email, unique incident key, query
 * indexes). createIndexes() only adds what is missing and never drops anything, so it is safe to
 * run on every boot. Throws a readable error when existing data breaks a unique index.
 */
export async function ensureIndexes() {
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.createIndexes();
    } catch (err) {
      if (err?.code === 11000) {
        throw new Error(
          `Cannot create a unique index on ${model.collection.name}: existing documents contain ` +
            `duplicates (${err.message}). Remove the duplicates, or reset demo data with npm run seed.`,
        );
      }
      throw err;
    }
  }
}

/** Connects and builds indexes. `indexes: false` skips the build (the seed builds after wiping). */
export async function connectDb(uri, { indexes = true } = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  if (indexes) await ensureIndexes();
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

export const isDbConnected = () => mongoose.connection.readyState === 1;
