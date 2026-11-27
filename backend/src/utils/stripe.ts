import Stripe from 'stripe';
import { config } from '../config.js';

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!config.stripe.secretKey) {
    throw new Error('Stripe is not configured (STRIPE_SECRET_KEY is missing)');
  }
  client ??= new Stripe(config.stripe.secretKey);
  return client;
}