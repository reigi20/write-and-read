/**
 * FILE: middleware/auth.ts - login checks that run BEFORE a controller.
 * `authenticate`  = login required (401 if the token is missing or wrong).
 * `optionalAuth`  = visitors allowed, but if a valid token comes with the request we learn who it is
 *                   (needed by the paywall: the same URL answers differently for each reader).
 */
import type { Request, RequestHandler } from 'express';
import * as authService from '../services/auth.service.js';
import { unauthorized } from '../utils/httpError.js';

// The frontend sends the login token in the header  Authorization: Bearer <token>.
function readBearerToken(req: Request): string | null {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

/** Requires a valid JWT. Sets req.user = { id }. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const token = readBearerToken(req);
  if (!token) return next(unauthorized());
  try {
    // From here on, controllers can read req.user.id to know who is asking.
    req.user = { id: authService.verifyToken(token) };
    next();
  } catch (err) {
    next(err); // verifyToken threw a 401 (bad or expired token)
  }
};

/** Visitors allowed: sets req.user when a valid token is sent, otherwise leaves it undefined. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  const token = readBearerToken(req);
  if (!token) return next();
  try {
    req.user = { id: authService.verifyToken(token) };
  } catch {
    // An invalid token on a public route is treated as "not logged in".
  }
  next();
};
