import { Router } from 'express';
import { isDbConnected } from '../../db/connect.js';

export const healthRouter = Router();

/** Liveness + readiness: 200 when the database is connected, 503 when it is not. */
healthRouter.get('/', (_req, res) => {
  const up = isDbConnected();
  res.status(up ? 200 : 503).json({
    data: {
      status: up ? 'ok' : 'degraded',
      db: up ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
    },
  });
});
