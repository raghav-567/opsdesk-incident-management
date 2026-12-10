import { loadEnv } from '../config/env.js';
import { connectDb, disconnectDb } from '../db/connect.js';
import { seedDatabase } from './seedDatabase.js';

async function main() {
  const env = loadEnv();
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: it wipes every OpsDesk collection (NODE_ENV=production).');
  }
  await connectDb(env.MONGODB_URI);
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
