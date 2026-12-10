import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDb, disconnectDb } from './db/connect.js';

async function main() {
  const env = loadEnv();
  await connectDb(env.MONGODB_URI);
  console.log(`MongoDB connected`);

  const app = createApp({ clientOrigin: env.CLIENT_ORIGIN, nodeEnv: env.NODE_ENV });
  const server = app.listen(env.PORT, () => {
    console.log(`OpsDesk API listening on http://localhost:${env.PORT}/api/v1`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    // Force exit if connections do not drain in time.
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
