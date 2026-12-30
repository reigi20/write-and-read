/** FILE: validation/notification.schemas.ts - zod rules for /notifications/:id */
import { z } from 'zod';

export const notificationParamsSchema = z.object({ id: z.coerce.number().int().positive() });