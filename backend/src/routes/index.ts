/**
 * FILE: routes/index.ts - the map of the whole API: every URL prefix is handed to its own router.
 * ROUTES only connect "URL + method" -> middleware -> controller. They contain no logic.
 */
import { Router } from 'express';
import { query } from '../db/pool.js';
import authRoutes from './auth.routes.js';
import genresRoutes from './genres.routes.js';
import libraryRoutes from './library.routes.js';
import notificationsRoutes from './notifications.routes.js';
import paymentsRoutes from './payments.routes.js';
import usersRoutes from './users.routes.js';
import worksRoutes from './works.routes.js';

const router = Router();

// Used by Render/Docker health checks. Answers 503 when the database is unreachable.
router.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'down' });
  }
});

router.use('/auth', authRoutes);
router.use('/genres', genresRoutes);
router.use('/works', worksRoutes);
router.use('/users', usersRoutes);
router.use('/payments', paymentsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/library', libraryRoutes);

export default router;
