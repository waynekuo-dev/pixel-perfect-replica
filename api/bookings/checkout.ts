import Stripe from "stripe";
import type { VercelRequest, VercelResponse } from "@vercel/node";
// This file is api/bookings/checkout.ts — one level deeper than api/ — so the relative
// import is ../ and needs the .js ESM extension (type:module + per-file transpile).
import { supabaseAdmin } from "../_supabaseAdmin.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Stripe's zero-decimal currencies — everything else (incl. TWD) is 2-decimal → ×100.
const ZERO_DECIMAL = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga",
  "pyg", "rwf", "vnd", "vuv", "xaf", "xof", "xpf",
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "method not allowed" });
  }
  const { booking_id } = req.body ?? {};
  if (!booking_id) return res.status(400).json({ error: "missing booking_id" });

  // Load the pending_payment booking + its price SNAPSHOT (set in M1.2) — never trust a client price.
  // bookings has NO barber_id and NO start_slot_id — the barber is reached THROUGH the service.
  const { data: booking, error } = await supabaseAdmin
    .from("bookings")
    .select("id, customer_id, status, price, services(name, barber_id, barbers(id, name))")
    .eq("id", booking_id)
    .single();

  if (error || !booking || booking.status !== "pending_payment") {
    return res.status(400).json({ error: "booking not payable" });
  }

  const service = Array.isArray(booking.services) ? booking.services[0] : booking.services;
  const barber = service && (Array.isArray(service.barbers) ? service.barbers[0] : service.barbers);
  const barberId = barber?.id as string | undefined;
  const barberName = (barber?.name as string | undefined) ?? "barber";
  const serviceName = (service?.name as string | undefined) ?? "service";

  // Currency from platform_settings (created in M1.1) — do NOT hard-code TWD.
  const { data: cfg } = await supabaseAdmin
    .from("platform_settings")
    .select("currency")
    .single();
  const currency = (cfg?.currency ?? "twd").toLowerCase();

  // unit_amount = price scaled into Stripe's smallest unit. TWD is 2-decimal → ×100
  // (NT$300 → 30000). Only true zero-decimal currencies use ×1. NOT currency_minor_units.
  const factor = ZERO_DECIMAL.has(currency) ? 1 : 100;
  const unitAmount = booking.price * factor;

  const origin = (req.headers.origin as string) ?? `https://${req.headers.host}`;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency,
          product_data: { name: `${serviceName} @ ${barberName}` },
          unit_amount: unitAmount,
        },
        quantity: 1,
      },
    ],
    metadata: {
      booking_id: booking.id,
      customer_id: booking.customer_id,
    },
    client_reference_id: booking.id,
    // success page polls THE BOOKING, so carry booking_id (nothing maps session_id → booking_id).
    success_url: `${origin}/bookings/success?booking_id=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: barberId ? `${origin}/barbers/${barberId}` : `${origin}/barbers`,
  });

  return res.status(200).json({ url: session.url });
}
