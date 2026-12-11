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
 * Builds the Express app without listening, so tests can drive it with supertest.
 * Feature routers are mounted on the v1 router as they are added.
 */
export function createApp({
  clientOrigin = 'http://localhost:5173',
  nodeEnv = process.env.NODE_ENV ?? 'production',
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

  app.use(notFound);
  app.use(errorHandler(nodeEnv));

  return app;
}
