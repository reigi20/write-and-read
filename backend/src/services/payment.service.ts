/** FILE: services/payment.service.ts - purchases. Today only the check used by the paywall; Stripe checkout comes in Phase 6. */
import * as purchases from '../repositories/purchase.repository.js';

/**
 * Does this reader own the chapter? Only a COMPLETED purchase counts.
 * Phase 6 adds the Stripe checkout flow here; the paywall already relies on this function.
 */
export function hasPurchased(userId: number, chapterId: number): Promise<boolean> {
  return purchases.hasCompleted(userId, chapterId);
}
