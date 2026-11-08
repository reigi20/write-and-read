/** FILE: routes/works.routes.ts - /api/works/* : catalogue, the writer's own works and a single work. */
import { Router } from 'express';
import * as controller from '../controllers/work.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notImplemented } from '../utils/httpError.js';
import {
  createWorkSchema,
  listWorksQuerySchema,
  updateWorkSchema,
  workParamsSchema,
} from '../validation/work.schemas.js';
import chaptersRouter from './chapters.routes.js';

const router = Router();
const idParams = validate(workParamsSchema, 'params');

// ---- Public catalogue ---------------------------------------------------------------------
router.get('/', validate(listWorksQuerySchema, 'query'), controller.list);

// ---- Writer area ---------------------------------------------------------------------------
// "/mine" must be declared before "/:id" or Express would treat "mine" as an id.
router.get('/mine', authenticate, controller.mine);
router.post('/', authenticate, validate(createWorkSchema), controller.create);

// ---- Single work -----------------------------------------------------------------------------
router.get('/:id', optionalAuth, idParams, controller.detail);
router.patch('/:id', authenticate, idParams, validate(updateWorkSchema), controller.update);
router.delete('/:id', authenticate, idParams, controller.remove);

// ---- Likes (Phase 7) ---------------------------------------------------------------------------
router.put('/:id/like', authenticate, notImplemented('Phase 7'));
router.delete('/:id/like', authenticate, notImplemented('Phase 7'));

// ---- Chapters and their comments ----------------------------------------------------------------
router.use('/:workId/chapters', chaptersRouter);

export default router;
