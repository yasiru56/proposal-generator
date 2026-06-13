import Stripe from "stripe";

let _stripe: Stripe | null = null;

/** Lazily-constructed Stripe client (server-only). */
export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  if (!_stripe) {
    // apiVersion omitted on purpose — uses the version pinned to this SDK build.
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

/** True when Stripe is configured (used to gate the pay step gracefully). */
export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
