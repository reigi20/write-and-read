import type { PurchaseItem } from '../types/domain.js';

/** FILE: services/payment.service.ts - purchases. Today only the check used by the paywall; Stripe checkout comes in Phase 6. */
import {config} from '../config.js';
import { getStripe } from '../utils/stripe.js';
import * as chapters from '../repositories/chapter.repository.js';
import * as works from '../repositories/work.repository.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';
import * as purchases from '../repositories/purchase.repository.js';
import type Stripe from 'stripe';


/**
 * Does this reader own the chapter? Only a COMPLETED purchase counts.
 * Phase 6 adds the Stripe checkout flow here; the paywall already relies on this function.
 */
export function hasPurchased(userId: number, chapterId: number): Promise<boolean> {
  return purchases.hasCompleted(userId, chapterId);
}

export async function createCheckout(
  userId: number,
  workId: number,
  chapterNumber: number,
): Promise<{ url: string }> {
  const work = await works.findCard(workId);
  if (!work) throw notFound('Work not found');

  const chapter = await chapters.findByNumber(workId, chapterNumber);
  if (!chapter || chapter.status !== 'published') throw notFound('Chapter not found');

  if (!chapter.isPaid || chapter.priceCents === null) throw badRequest('This chapter is free');
  if (work.author.id === userId) throw conflict('You are the author of this work, you already have access');
  if (await hasPurchased(userId, chapter.id)) throw conflict('You already own this chapter');
  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: chapter.priceCents,
          product_data: { name: `${work.title} - Chapter ${chapter.number}: ${chapter.title}` },
        },
      },
    ],
    metadata: { userId: String(userId), chapterId: String(chapter.id) },
    success_url: `${config.stripe.frontendUrl}/checkout/success?workId=${workId}&chapter=${chapter.number}`,
    cancel_url: `${config.stripe.frontendUrl}/checkout/cancel?workId=${workId}&chapter=${chapter.number}`,
  });

  if (!session.url) throw new Error('Stripe did not return a checkout URL');

  await purchases.createPending(userId, chapter.id, chapter.priceCents, session.id);
  return { url: session.url };
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      if (session.payment_status === 'paid') await purchases.markCompleted(session.id);
      break;
    }
    case 'checkout.session.expired':
      await purchases.markFailed(event.data.object.id);
      break;
    default:
      break; // any other event is ignored on purpose
  }
}

export function listPurchases(userId: number): Promise<PurchaseItem[]> {
  return purchases.listCompletedByUser(userId);
}