import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDb, disconnectDb } from './db/connect.js';

async function main() {
  const env = loadEnv();
  const connection = await connectDb(env.MONGODB_URI);
  console.log(`MongoDB connected`);
  // While disconnected, data routes answer 503 DATABASE_UNAVAILABLE; the driver reconnects itself.
  connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  connection.on('reconnected', () => console.log('MongoDB reconnected'));

  // In production the API also serves the built client (npm run build), so one process and one
  // origin is the whole app. In development Vite serves the client with hot reload instead.
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  const serveClient = env.NODE_ENV === 'production' && existsSync(`${clientDist}/index.html`);
  if (env.NODE_ENV === 'production' && !serveClient) {
    console.warn('client/dist not found: serving the API only (run npm run build for the web app)');
  }

  const app = createApp({
    clientOrigin: env.CLIENT_ORIGIN,
    nodeEnv: env.NODE_ENV,
    clientDist: serveClient ? clientDist : null,
  });
  const server = app.listen(env.PORT, () => {
    console.log(`OpsDesk API listening on http://localhost:${env.PORT}/api/v1`);
    if (serveClient) console.log(`OpsDesk web app on http://localhost:${env.PORT}`);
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
