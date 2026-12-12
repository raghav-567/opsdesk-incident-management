import { loadEnv } from '../config/env.js';
import { connectDb, disconnectDb } from '../db/connect.js';
import { seedDatabase } from './seedDatabase.js';

async function main() {
  const env = loadEnv();
  // NODE_ENV defaults to production, so seeding needs an explicit development/test setting.
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'Refusing to seed: it wipes every OpsDesk collection. Set NODE_ENV=development (see .env.example).',
    );
  }
  // Indexes are built by seedDatabase() after it wipes the old data.
  await connectDb(env.MONGODB_URI, { indexes: false });
  try {
    const counts = await seedDatabase();
    console.log('Seeded OpsDesk:', counts);
  } finally {
    await disconnectDb();
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
