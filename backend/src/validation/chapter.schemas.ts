/** FILE: validation/chapter.schemas.ts - zod rules for chapters, including the free/paid price rule. */
import { z } from 'zod';

const id = z.coerce.number().int().positive();
export const chapterParamsSchema = z.object({ workId: id, number: id });

// Stripe cannot charge less than 0.50 EUR, so that is the minimum price.
export const MIN_PRICE_CENTS = 50;
export const MAX_PRICE_CENTS = 50_000;

const title = z.string().trim().min(1, 'Title is required').max(150);
const content = z.string().min(1, 'The chapter text cannot be empty').max(200_000, 'Chapter is too long');
const price = z
  .number()
  .int('Price must be a whole number of cents')
  .min(MIN_PRICE_CENTS, 'The minimum price is 0.50 EUR (50 cents)')
  .max(MAX_PRICE_CENTS, 'The maximum price is 500 EUR');

/** The rule from the database (chapters_price_rule), checked first so the user gets a clear message. */
export function priceRuleError(isPaid: boolean, priceCents: number | null | undefined): string | null {
  if (isPaid && priceCents == null) return 'A paid chapter needs a price';
  if (!isPaid && priceCents != null) return 'A free chapter cannot have a price';
  return null;
}

export const createChapterSchema = z
  .object({
    title,
    content,
    isPaid: z.boolean().default(false),
    priceCents: price.nullish(),
  })
  .superRefine((body, ctx) => {
    const message = priceRuleError(body.isPaid, body.priceCents);
    if (message) ctx.addIssue({ code: 'custom', path: ['priceCents'], message });
  });

export const updateChapterSchema = z
  .object({
    title: title.optional(),
    content: content.optional(),
    isPaid: z.boolean().optional(),
    priceCents: price.nullable().optional(),
  })
  .refine((body) => Object.values(body).some((v) => v !== undefined), 'Send at least one field to update');

export type CreateChapterInput = z.infer<typeof createChapterSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterSchema>;
