import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { notImplemented } from '../utils/httpError.js';

const router = Router();

// Derived from follows + purchases (there is no separate "library" table).
router.get('/', authenticate, notImplemented('Phase 8'));

export default router;
