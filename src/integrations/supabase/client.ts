import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Read the backend target from the environment only — no hardcoded URLs.
// Values are trimmed in case stray whitespace sneaks into an env var.
const SUPABASE_URL = (import.meta.env["VITE_SUPABASE_URL"] ?? "").trim();
const SUPABASE_PUBLISHABLE_KEY = (
  import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? ""
).trim();

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  const missing = [
    !SUPABASE_URL && "VITE_SUPABASE_URL",
    !SUPABASE_PUBLISHABLE_KEY && "VITE_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);
  throw new Error(`Missing Supabase environment variable(s): ${missing.join(", ")}`);
}

// Supabase's newer publishable keys (sb_publishable_*) are opaque strings, not
// JWTs. supabase-js otherwise sends the key as `Authorization: Bearer <key>`,
// which an opaque key must not be used for — it belongs only in the `apikey`
// header. Once a user signs in, Authorization carries their access token, so we
// leave it untouched in that case.
const isOpaqueApiKey =
  SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_") ||
  SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_");

const supabaseFetch: typeof fetch = (input, init) => {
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
    headers.get("Authorization") === `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
  ) {
    headers.delete("Authorization");
  }
  headers.set("apikey", SUPABASE_PUBLISHABLE_KEY);
  return fetch(input, { ...init, headers });
};

// Single Supabase client for the whole app.
// Import it like this:  import { supabase } from "@/integrations/supabase/client";
export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    global: { fetch: supabaseFetch },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);
