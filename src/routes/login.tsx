import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Barberly" },
      { name: "description", content: "Sign in or create a Barberly account as a customer or a barber." },
      { property: "og:title", content: "Sign in — Barberly" },
      { property: "og:description", content: "Sign in or create a Barberly account as a customer or a barber." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

type Role = "customer" | "shop";

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<Role>("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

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
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate({ to: "/barbers", replace: true });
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
