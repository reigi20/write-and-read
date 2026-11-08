// Extra fields our middleware adds to Express requests.
declare global {
  namespace Express {
    interface Request {
      /** Set by authenticate / optionalAuth. */
      user?: { id: number };
      /** Set by validate(): the parsed, cleaned body / query / params. */
      validated?: { body?: unknown; query?: unknown; params?: unknown };
    }
  }
}

export {};
