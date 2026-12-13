import { Router } from 'express';
import { getDashboardStats } from './stats.service.js';

export const statsRouter = Router();

statsRouter.get('/dashboard', async (_req, res) => {
  res.json({ data: await getDashboardStats() });
});
