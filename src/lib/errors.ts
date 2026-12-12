// Supabase returns a PostgrestError — a plain object { message, details, hint, code },
// NOT an Error instance. So `err instanceof Error` is always false for a failed RPC/query
// and the real message (e.g. "those times were just taken") gets swallowed. Read `.message`
// off the PostgrestError shape first, then fall back.
export function errMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === "string" && m.trim()) return m;
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}
