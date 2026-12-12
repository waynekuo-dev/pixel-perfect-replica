import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";

const NAV = [
  { to: "/shop", label: "Onboarding" },
  { to: "/shop/bookings", label: "Services & Slots" },
  { to: "/shop/earnings", label: "Earnings" },
];

export function ShopHeader({ email }: { email?: string | null | undefined }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-6 py-4">
        <Wordmark />
        <nav className="flex items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`rounded-full px-4 py-1.5 text-sm transition ${
                pathname === n.to
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden max-w-[12rem] truncate text-sm text-muted-foreground sm:block">
            {email}
          </span>
          <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-medium text-accent-foreground">
            shop
          </span>
          <button
            type="button"
            onClick={signOut}
            className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
