/**
 * FILE: middleware/rateLimit.ts - limits how often one IP can try to log in or register,
 * which makes password-guessing attacks impractical.
 */
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

/** Slows down password guessing on /login and /register: 20 attempts per 15 minutes per IP. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: (_req, _res, next) =>
    next(new HttpError(429, 'RATE_LIMITED', 'Too many attempts. Please try again in a few minutes.')),
});
