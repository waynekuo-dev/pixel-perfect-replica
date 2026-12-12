import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";

type Role = "customer" | "shop";

export function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<Role>("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Sign in — Barberly";
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } =
      mode === "signup"
        ? await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin, data: { role } },
          })
        : await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      toast.error(error.message);
      return;
    }
    // Role-based redirect: read profiles.role (shop → dashboard, otherwise
    // the customer landing). With email confirmation on, a fresh sign-up has no
    // session yet, so getUser() is null and we fall through to /barbers (which
    // the auth gate bounces to /login until the email is confirmed).
    const { data: auth } = await supabase.auth.getUser();
    let dest = "/barbers";
    if (auth.user) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", auth.user.id)
        .maybeSingle();
      // M2.2 restored admin → /admin/payouts (the M2.1 prereq had stubbed it to /barbers
      // because the page didn't exist yet). shop → /shop; everyone else → the marketplace.
      if (prof?.role === "shop") dest = "/shop";
      else if (prof?.role === "admin") dest = "/admin/payouts";
    }
    setBusy(false);
    navigate(dest, { replace: true });
  }

  const input = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-hidden focus:ring-2 focus:ring-ring";

  return (
    <div className="grid min-h-screen place-items-center bg-cream px-6 py-12">
      <div className="w-full max-w-md animate-fade-up rounded-[2rem] bg-card p-8 shadow-lift">
        <div className="text-center"><Wordmark /></div>
        <h1 className="mt-6 text-center font-serif text-4xl font-semibold text-foreground">
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          {mode === "signup" && (
            <div role="tablist" aria-label="Account type" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
              {([["customer", "Customer"], ["shop", "Barber"]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={role === value}
                  onClick={() => setRole(value)}
                  className={`rounded-full py-2 text-sm font-medium transition ${role === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Password</span>
            <input type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </label>
          <button type="submit" disabled={busy} className="w-full rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
            {busy ? "Please wait…" : mode === "signup" ? "Sign Up" : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === "signup" ? "Already have an account?" : "New to Barberly?"}{" "}
          <button type="button" onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="font-medium text-foreground underline underline-offset-4">
            {mode === "signup" ? "Sign in" : "Sign up"}
          </button>
        </p>
      </div>
    </div>
  );
}
