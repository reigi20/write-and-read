import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { notImplemented } from '../utils/httpError.js';

const router = Router();

// "/me" before "/:username" so it is not read as a username.
router.patch('/me', authenticate, notImplemented('Phase 7')); // edit own profile

router.get('/:username', notImplemented('Phase 7')); // public profile + works
router.put('/:username/follow', authenticate, notImplemented('Phase 7'));
router.delete('/:username/follow', authenticate, notImplemented('Phase 7'));

export default router;
