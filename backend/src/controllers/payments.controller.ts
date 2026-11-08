import type { RequestHandler } from 'express';
import { HttpError } from '../utils/httpError.js';

/**
 * Stripe webhook. app.js mounts this route BEFORE express.json() so req.body is the raw
 * Buffer, which Stripe needs to verify the signature. Implemented in Phase 6.
 */
export const webhook: RequestHandler = (_req, _res, next) => {
  next(new HttpError(501, 'NOT_IMPLEMENTED', 'Not implemented yet (planned for Phase 6)'));
};
