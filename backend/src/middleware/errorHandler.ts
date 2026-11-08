/**
 * FILE: middleware/errorHandler.ts - the last stop for every error.
 * Services just `throw` an HttpError; this file turns it into a JSON answer with the right
 * HTTP status. The frontend therefore always receives errors in the same shape.
 */
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
};

// Every error leaves the API in the same shape: { error: { code, message, details? } }
// Express recognises an error handler by its four parameters, so _next must stay.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
    return;
  }
  // Errors raised by express.json() carry a `type`.
  const type = (err as { type?: string } | null)?.type;
  if (type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Request body is not valid JSON' } });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' } });
    return;
  }

  if (!config.isTest) console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
};
