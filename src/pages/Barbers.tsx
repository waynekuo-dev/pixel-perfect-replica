import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";
import type { AuthOutletContext } from "@/auth/RequireAuth";

export function Barbers() {
  const { user } = useOutletContext<AuthOutletContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isShop = user.user_metadata?.["role"] === "shop";

  useEffect(() => {
    document.title = "Barbers — Barberly";
  }, []);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-6 py-5">
        <Wordmark />
        <div className="flex min-w-0 items-center justify-end gap-3">
          <span className="truncate text-sm text-foreground">Hi {user.email}</span>
          {isShop && <span className="shrink-0 rounded-full bg-accent px-3 py-0.5 text-xs font-medium text-accent-foreground">barber</span>}
          <button type="button" onClick={signOut} className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90">
            Sign Out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-24 text-center animate-fade-up">
        <div className="rounded-[2rem] bg-cream px-8 py-16">
          <h1 className="font-serif text-4xl font-semibold text-foreground md:text-5xl">
            {isShop ? "Your barber dashboard" : "Barbers near you"}
          </h1>
          <p className="mt-6 text-lg text-foreground">
            {isShop
              ? "理髮師後台即將上線 — 下一個里程碑會加上個人檔案、服務項目與排班管理。"
              : "附近的理髮師即將上線 — 下一個里程碑會加上瀏覽與預約功能。"}
          </p>
          <p className="mt-2 text-muted-foreground">
            {isShop
              ? "Your barber dashboard is coming soon — profile, services & schedule arrive in the next milestone."
              : "Barbers near you are coming soon — browse & booking arrive in the next milestone."}
          </p>
        </div>
      </main>
    </div>
  );
}
