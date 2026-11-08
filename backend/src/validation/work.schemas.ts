/** FILE: validation/work.schemas.ts - zod rules for the catalogue filters and for creating/editing a work. */
import { z } from 'zod';

export const listWorksQuerySchema = z.object({
  genre: z.coerce.number().int().positive().optional(),
  tag: z.string().trim().min(1).max(40).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(['likes', 'followers', 'recent']).default('likes'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const id = z.coerce.number().int().positive();
export const workParamsSchema = z.object({ id });
export const workIdParamsSchema = z.object({ workId: id });

// Tags are stored lowercase and without duplicates, so "Magic" and "magic " are the same tag.
const tags = z
  .array(z.string().trim().toLowerCase().min(1, 'A tag cannot be empty').max(40))
  .max(10, 'At most 10 tags')
  .transform((list) => [...new Set(list)]);

// Only http(s) links: a "javascript:" cover URL could become a script injection later.
const coverUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => /^https?:\/\/\S+$/i.test(u), 'Cover must be an http(s) link');

const title = z.string().trim().min(1, 'Title is required').max(150);
const synopsis = z.string().trim().max(2000);

export const createWorkSchema = z.object({
  title,
  genreId: z.number().int().positive(),
  synopsis: synopsis.optional(),
  coverUrl: coverUrl.optional(),
  tags: tags.default([]),
});

export const updateWorkSchema = z
  .object({
    title: title.optional(),
    genreId: z.number().int().positive().optional(),
    synopsis: synopsis.nullable().optional(),
    coverUrl: coverUrl.nullable().optional(),
    status: z.enum(['ongoing', 'completed']).optional(),
    tags: tags.optional(),
  })
  .refine((body) => Object.values(body).some((v) => v !== undefined), 'Send at least one field to update');

export type ListWorksQuery = z.infer<typeof listWorksQuerySchema>;
export type CreateWorkInput = z.infer<typeof createWorkSchema>;
export type UpdateWorkInput = z.infer<typeof updateWorkSchema>;
