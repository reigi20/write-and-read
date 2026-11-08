/** FILE: validation/auth.schemas.ts - zod rules for register and login data. The same file gives us the TypeScript types. */
import { z } from 'zod';

// bcrypt only uses the first 72 bytes of a password, so longer ones are rejected up front.
const password = z
  .string()
  .min(8, 'Password must have at least 8 characters')
  .refine((p) => Buffer.byteLength(p) <= 72, 'Password is too long (72 bytes maximum)');

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,30}$/, 'Username: 3 to 30 letters, numbers or underscores'),
  email: z.string().trim().toLowerCase().max(255).email('Enter a valid email address'),
  password,
  displayName: z.string().trim().min(1).max(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
