import { useEffect } from "react";
import { Navigate, useNavigate, useOutletContext } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Store } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";
import { useProfile } from "@/hooks/useProfile";
import type { AuthOutletContext } from "@/auth/RequireAuth";

export function Barbers() {
  const { user } = useOutletContext<AuthOutletContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useProfile();

  useEffect(() => {
    document.title = "Barbers — Barberly";
  }, []);

  // "Become a shop": the current user updates their OWN profiles.role to 'shop'
  // (allowed by the profiles_update_own RLS policy). Never writes 'admin'.
  const becomeShop = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ role: "shop" })
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("You're a shop now — let's set things up.");
      navigate("/shop", { replace: true });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Could not switch to a shop account."),
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  // Shops belong on their dashboard, not the customer landing.
  if (profile?.role === "shop") {
    return <Navigate to="/shop" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-6 py-5">
        <Wordmark />
        <div className="flex min-w-0 items-center justify-end gap-3">
          <span className="truncate text-sm text-foreground">Hi {user.email}</span>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-24 text-center animate-fade-up">
        <div className="rounded-[2rem] bg-cream px-8 py-16">
          <h1 className="font-serif text-4xl font-semibold text-foreground md:text-5xl">
            Barbers near you
          </h1>
          <p className="mt-6 text-lg text-foreground">
            附近的理髮師即將上線 — 下一個里程碑會加上瀏覽與預約功能。
          </p>
          <p className="mt-2 text-muted-foreground">
            Barbers near you are coming soon — browse &amp; booking arrive in the next milestone.
          </p>
        </div>

        <div className="mt-8 rounded-[2rem] border border-border bg-card px-8 py-10">
          <span className="grid size-12 place-items-center rounded-full bg-muted mx-auto">
            <Store className="size-5 text-foreground" />
          </span>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-foreground">
            Are you a barber shop?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            開一間店,上架你的理髮師、服務與可預約時段。/ Open a shop to list your
            barbers, services and bookable slots.
          </p>
          <button
            type="button"
            onClick={() => becomeShop.mutate()}
            disabled={becomeShop.isPending}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {becomeShop.isPending ? "Setting up…" : "Become a shop"}
          </button>
        </div>
      </main>
    </div>
  );
}
