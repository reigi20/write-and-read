/** FILE: routes/notifications.routes.ts - /api/notifications/* (always needs a login). */
import { Router } from 'express';
import * as controller from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notificationParamsSchema } from '../validation/notification.schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', controller.list);
router.post('/read-all', controller.markAllRead); // before "/:id/read" so "read-all" is not taken as an id
router.post('/:id/read', validate(notificationParamsSchema, 'params'), controller.markRead);

export default router;