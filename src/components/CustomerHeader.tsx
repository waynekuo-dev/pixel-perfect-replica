import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Wordmark";
import { useProfile } from "@/hooks/useProfile";

// Shared top bar for the customer-facing pages (/barbers, /barbers/:id, /bookings).
// `user` is null for signed-out visitors (browse is public) — then we show "Sign in"
// instead of the account + my-bookings links.
export function CustomerHeader({ user }: { user: User | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const isAdmin = profile?.role === "admin";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-4">
        <Link to="/barbers" className="shrink-0">
          <Wordmark />
        </Link>
        <nav className="ml-2 hidden items-center gap-5 text-sm text-muted-foreground sm:flex">
          <Link to="/barbers" className="transition hover:text-foreground">
            Barbers
          </Link>
          {user && !isAdmin && (
            <Link to="/bookings" className="transition hover:text-foreground">
              My bookings
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/payouts" className="font-medium text-foreground transition hover:opacity-80">
              Payouts
            </Link>
          )}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {user ? (
            <>
              <span className="hidden truncate text-sm text-muted-foreground md:inline">
                {user.email}
              </span>
              <button
                type="button"
                onClick={signOut}
                className="shrink-0 rounded-full border border-border px-4 py-1.5 text-sm font-medium text-foreground transition hover:bg-accent"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="shrink-0 rounded-full bg-primary px-5 py-1.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
