/** FILE: validation/payment.schemas.ts - zod rules for the payment endpoints. */
import { z } from 'zod';

const id = z.coerce.number().int().positive();

export const checkoutSchema = z.object({ workId: id, chapterNumber: id });
export type CheckoutInput = z.infer<typeof checkoutSchema>;