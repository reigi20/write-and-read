import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { notImplemented } from '../utils/httpError.js';

const router = Router();

router.use(authenticate);
router.get('/', notImplemented('Phase 7'));
router.post('/read-all', notImplemented('Phase 7')); // before "/:id/read" to keep paths unambiguous
router.post('/:id/read', notImplemented('Phase 7'));

export default router;
