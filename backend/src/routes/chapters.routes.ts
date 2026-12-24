/** FILE: routes/chapters.routes.ts - /api/works/:workId/chapters/* : reading (with paywall) and writing chapters. */
import { Router } from 'express';
import * as controller from '../controllers/chapter.controller.js';
import * as commentController from '../controllers/comment.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { chapterParamsSchema, createChapterSchema, updateChapterSchema } from '../validation/chapter.schemas.js';
import { createCommentSchema } from '../validation/comment.schemas.js';
import { workIdParamsSchema } from '../validation/work.schemas.js';
// Mounted at /api/works/:workId/chapters (mergeParams gives access to :workId).
const router = Router({ mergeParams: true });

const workParams = validate(workIdParamsSchema, 'params');
const chapterParams = validate(chapterParamsSchema, 'params');

router.get('/', optionalAuth, workParams, controller.list); // titles, numbers, free/paid, price - never the text
router.post('/', authenticate, workParams, validate(createChapterSchema), controller.create); // author only

// The paywall lives behind this route (see ChapterService.getForReader).
router.get('/:number', optionalAuth, chapterParams, controller.read);
router.patch('/:number', authenticate, chapterParams, validate(updateChapterSchema), controller.update);
router.delete('/:number', authenticate, chapterParams, controller.remove);
router.post('/:number/publish', authenticate, chapterParams, controller.publish);

// Comments (Phase 7)
router.get('/:number/comments', optionalAuth, chapterParams, commentController.list);
router.post('/:number/comments', authenticate, chapterParams, validate(createCommentSchema), commentController.create);

export default router;
