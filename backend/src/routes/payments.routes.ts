/** FILE: routes/payments.routes.ts - /api/payments/* : Stripe checkout and purchase history (Phase 6, not built yet). */
import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as controller from '../controllers/payments.controller.js';
import { validate } from '../middleware/validate.js';
import { checkoutSchema } from '../validation/payment.schemas.js';

// NOTE: POST /api/payments/webhook is mounted in app.js (it needs the raw request body).
const router = Router();

router.post('/checkout', authenticate, validate(checkoutSchema), controller.checkout);
router.get('/purchases', authenticate, controller.purchases);

export default router;
