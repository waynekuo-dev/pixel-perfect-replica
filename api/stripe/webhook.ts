import Stripe from "stripe";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { supabaseAdmin } from "../_supabaseAdmin.js";

// REQUIRED: turn OFF the body parser so we can read the RAW bytes for signature verification.
// A Vercel Node function auto-parses the body by default, which would break the HMAC.
export const config = { api: { bodyParser: false } };

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// buffer the raw request stream (App Router's `await req.text()` does NOT exist here)
async function rawBody(req: VercelRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const buf = await rawBody(req); // RAW bytes — never req.body / JSON first
  const sig = req.headers["stripe-signature"] as string;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return res.status(400).json({ error: "signature verification failed" });
  }

  if (event.type !== "checkout.session.completed") {
    return res.status(200).json({ received: true }); // ack unrelated events
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    return res.status(200).json({ received: true }); // only act on a real, paid session
  }

  const bookingId = session.metadata?.booking_id; // your server set this — can't be forged
  if (!bookingId) {
    return res.status(400).json({ error: "missing booking_id metadata" });
  }

  // FIRST TO PAY WINS: flip the BOOKING pending_payment → paid exactly once and stamp paid_at.
  // NO split is computed, NO ledger row is written (there is no transactions table) — "money in"
  // is simply this paid booking's price snapshot. M2.2 computes the split at payout-build time.
  // IDEMPOTENCY: the .eq('status','pending_payment') guard makes a re-delivered event a no-op
  // (it matches zero rows once the booking is already paid); the stripe_payment_intent_id UNIQUE
  // index is the hard backstop against a concurrent double-fire.
  await supabaseAdmin
    .from("bookings")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      stripe_payment_intent_id: session.payment_intent as string,
    })
    .eq("id", bookingId)
    .eq("status", "pending_payment");

  return res.status(200).json({ received: true });
}
