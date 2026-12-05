import type { Request, RequestHandler, Response } from "express";
import { validated } from "../middleware/validate.js";
import * as paymentService from "../services/payment.service.js";
import type { CheckoutInput } from "../validation/payment.schemas.js";
import { HttpError } from "../utils/httpError.js";
import { config } from '../config.js';
import { getStripe } from '../utils/stripe.js';

/**
 * Stripe webhook. app.ts mounts this route BEFORE express.json() so req.body is the raw
 * Buffer, which Stripe needs to verify the signature. It is the only place where a
 * purchase becomes 'completed'.
 */ 
export const webhook: RequestHandler = async (req, res, next) => {
  const signature = req.get("stripe-signature");
  if (!signature)
    throw new HttpError(400, "BAD_REQUEST", "Missing Stripe signature");

  let event;
  try {
    // req.body is the RAW body here (app.ts mounts this route before express.json()).
    event = getStripe().webhooks.constructEvent(
      req.body,
      signature,
      config.stripe.webhookSecret,
    );
  } catch (err){
    console.error('Webhook signature check failed:', err instanceof Error ? err.message : err);
    throw new HttpError(400, "BAD_REQUEST", "Invalid Stripe signature");
  }

  await paymentService.handleStripeEvent(event);
  res.json({ received: true });
};

export async function checkout(req: Request, res: Response) {
  const { workId, chapterNumber } = validated<CheckoutInput>(req);
  res.json(
    await paymentService.createCheckout(req.user!.id, workId, chapterNumber),
  );
}

export async function purchases(req: Request, res: Response) {
  res.json({ items: await paymentService.listPurchases(req.user!.id) });
}
