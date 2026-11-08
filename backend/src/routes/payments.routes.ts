/** FILE: routes/payments.routes.ts - /api/payments/* : Stripe checkout and purchase history (Phase 6, not built yet). */
import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { notImplemented } from '../utils/httpError.js';

// NOTE: POST /api/payments/webhook is mounted in app.js (it needs the raw request body).
const router = Router();

router.post('/checkout', authenticate, notImplemented('Phase 6')); // body: { workId, chapterNumber } -> { url }
router.get('/purchases', authenticate, notImplemented('Phase 6')); // purchase history

export default router;
