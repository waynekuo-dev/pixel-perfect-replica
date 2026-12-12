import { createClient } from "@supabase/supabase-js";

// Server-only Supabase client used by the serverless functions (checkout + webhook).
// Stripe is not a logged-in user, so these functions must write PAST RLS with the
// service-role (secret) key — NEVER VITE_-prefixed (that would ship in the browser bundle).
const SUPABASE_URL = (
  process.env.SUPABASE_URL ??
  process.env.VITE_SUPABASE_URL ??
  ""
).trim();
const SUPABASE_SECRET_KEY = (process.env.SUPABASE_SECRET_KEY ?? "").trim();

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error(
    "Missing SUPABASE_URL / SUPABASE_SECRET_KEY env var for the server Supabase client",
  );
}

// New-format Supabase keys (sb_secret_* / sb_publishable_*) are opaque strings, not JWTs.
// supabase-js otherwise sends the key as `Authorization: Bearer <key>`, which an opaque key
// must not be used for — it belongs only in the `apikey` header (the Supabase gateway resolves
// sb_secret_* to the service_role there, which is what bypasses RLS).
const isOpaqueApiKey =
  SUPABASE_SECRET_KEY.startsWith("sb_secret_") ||
  SUPABASE_SECRET_KEY.startsWith("sb_publishable_");

const adminFetch: typeof fetch = (input, init) => {
  const headers = new Headers(
    typeof Request !== "undefined" && input instanceof Request
      ? input.headers
      : undefined,
  );
  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  }
  if (
    isOpaqueApiKey &&
    headers.get("Authorization") === `Bearer ${SUPABASE_SECRET_KEY}`
  ) {
    headers.delete("Authorization");
  }
  headers.set("apikey", SUPABASE_SECRET_KEY);
  return fetch(input, { ...init, headers });
};

export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  global: { fetch: adminFetch },
  auth: { persistSession: false, autoRefreshToken: false },
});
