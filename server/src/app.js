import { join } from 'node:path';
import cors from 'cors';
import express, { Router } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { writeRateLimit } from './middleware/rateLimit.js';
import { requireDb } from './middleware/requireDb.js';
import { healthRouter } from './modules/health/health.routes.js';
import { incidentRouter } from './modules/incidents/incident.routes.js';
import { statsRouter } from './modules/stats/stats.routes.js';
import { teamRouter } from './modules/team/team.routes.js';

/**
 * Serves the built React app (client/dist) from the same origin as the API: hashed assets are
 * cached for a year, and any other GET outside /api returns index.html so client-side routes
 * (e.g. /incidents/INC-0042) survive a reload.
 */
function serveClient(app, clientDist) {
  const assetsDir = join(clientDist, 'assets');
  app.use(
    express.static(clientDist, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.startsWith(assetsDir)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  app.use((req, res, next) => {
    const isApi = req.path === '/api' || req.path.startsWith('/api/');
    if ((req.method !== 'GET' && req.method !== 'HEAD') || isApi) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(join(clientDist, 'index.html'));
  });
}

/**
 * Builds the Express app without listening, so tests can drive it with supertest.
 * `clientDist`: when set, the built client is served too (production, single origin).
 */
export function createApp({
  clientOrigin = 'http://localhost:5173',
  nodeEnv = process.env.NODE_ENV ?? 'production',
  clientDist = null,
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (nodeEnv === 'development') app.use(morgan('dev'));

  const v1 = Router();
  v1.use(writeRateLimit(nodeEnv));
  v1.use('/health', healthRouter);
  v1.use('/team-members', requireDb, teamRouter);
  v1.use('/incidents', requireDb, incidentRouter);
  v1.use('/stats', requireDb, statsRouter);
  app.use('/api/v1', v1);
  if (clientDist) serveClient(app, clientDist);

  app.use(notFound);
  app.use(errorHandler(nodeEnv));

  return app;
}
