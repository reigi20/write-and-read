import { z } from "zod";

export const userParamsSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,30}$/, "Invalid username"),
});

const optionalLink = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => u === "" || /^https?:\/\/\S+$/i.test(u),
    "Avatar must be an http(s) link",
  )
  .transform((u) => (u === "" ? null : u));

export const updateProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(60)
      .optional(),
    bio: z
      .string()
      .trim()
      .max(500, "Bio is at most 500 characters")
      .transform((b) => (b === "" ? null : b))
      .nullable()
      .optional(),
    avatarUrl: optionalLink.nullable().optional(),
  })
  .refine(
    (body) => Object.values(body).some((v) => v !== undefined),
    "Send at least one field to update",
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
