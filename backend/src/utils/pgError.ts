/**
 * FILE: utils/pgError.ts - recognises PostgreSQL errors by their code, so a service can turn
 * "duplicate email" (23505) or "unknown genre" (23503) into a clear message for the user.
 */
/** The fields of a PostgreSQL error that we look at (see https://www.postgresql.org/docs/current/errcodes-appendix.html). */
export interface PgError extends Error {
  code: string;
  constraint?: string;
}

export const isPgError = (err: unknown): err is PgError =>
  err instanceof Error && typeof (err as { code?: unknown }).code === 'string';

export const UNIQUE_VIOLATION = '23505';
export const FOREIGN_KEY_VIOLATION = '23503';
