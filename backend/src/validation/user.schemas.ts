import { z } from 'zod';

export const userParamsSchema = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9_]{3,30}$/, 'Invalid username'),
});