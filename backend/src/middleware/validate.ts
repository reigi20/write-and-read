/**
 * FILE: middleware/validate.ts - checks the data of a request against a zod schema BEFORE the
 * controller sees it. Controllers can then trust the data: right types, trimmed, within limits.
 */
import type { Request, RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { HttpError } from '../utils/httpError.js';

type Source = 'body' | 'query' | 'params';

/**
 * Validates req[source] with a zod schema. The cleaned value is available as
 * req.validated[source] (req.query is read-only in Express 5, so we never overwrite it).
 * Read it in a controller with validated<T>(req, source).
 */
export const validate =
  (schema: ZodType, source: Source = 'body'): RequestHandler =>
  (req, _res, next) => {
    // safeParse never throws: it returns { success, data } or { success: false, error }.
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.map(String).join('.'),
        message: issue.message,
      }));
      return next(new HttpError(400, 'VALIDATION_ERROR', 'Invalid request data', details));
    }
    // Store the CLEANED data (trimmed, converted to numbers, defaults applied), not the raw input.
    req.validated = { ...req.validated, [source]: result.data };
    next();
  };

/** The validated input of a request, typed by the caller (use z.infer<typeof schema>). */
export const validated = <T>(req: Request, source: Source = 'body'): T => req.validated?.[source] as T;
