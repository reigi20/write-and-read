import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { notImplemented } from '../utils/httpError.js';
import * as controller from '../controllers/user.controller.js';
import { validate } from '../middleware/validate.js';
import { userParamsSchema, updateProfileSchema } from '../validation/user.schemas.js';

const router = Router();
const usernameParams = validate(userParamsSchema, 'params');

// "/me" before "/:username" so it is not read as a username.
router.patch('/me', authenticate, validate(updateProfileSchema), controller.updateMe);


router.get('/:username', optionalAuth, usernameParams, controller.profile); // public profile + works
router.put('/:username/follow', authenticate, usernameParams, controller.follow);
router.delete('/:username/follow', authenticate, usernameParams, controller.unfollow);


export default router;
