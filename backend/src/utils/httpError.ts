/**
 * FILE: utils/httpError.ts - the project's own error type plus short helpers (notFound(), forbidden()...).
 * Business code throws these; middleware/errorHandler.ts converts them into HTTP responses.
 */
import type { RequestHandler } from 'express';

/** An error that carries the HTTP status and a machine-readable code back to the client. */
export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, 'BAD_REQUEST', message, details);
export const unauthorized = (message = 'Authentication required') => new HttpError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'You are not allowed to do this') => new HttpError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Not found') => new HttpError(404, 'NOT_FOUND', message);
export const conflict = (message: string, details?: unknown) => new HttpError(409, 'CONFLICT', message, details);

/** Route handler for endpoints that are part of the API contract but not built yet. */
export const notImplemented =
  (plannedFor: string): RequestHandler =>
  (_req, _res, next) =>
    next(new HttpError(501, 'NOT_IMPLEMENTED', `Not implemented yet (planned for ${plannedFor})`));
