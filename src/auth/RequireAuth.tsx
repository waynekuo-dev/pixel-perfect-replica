import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

export type AuthOutletContext = { user: User };

type AuthState =
  | { status: "loading" }
  | { status: "authed"; user: User }
  | { status: "anon" };

// Client-only auth gate. Replaces the former TanStack `_authenticated` layout
// route: it resolves the current user, redirects to /login when signed out,
// and hands the user down to child routes via <Outlet context={{ user }} />.
export function RequireAuth() {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setState(
        data.user ? { status: "authed", user: data.user } : { status: "anon" },
      );
    });

    // Keep the gate in sync: a sign-out (here or elsewhere) redirects to /login.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setState(
        session?.user
          ? { status: "authed", user: session.user }
          : { status: "anon" },
      );
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (state.status === "loading") {
    return <div className="min-h-screen bg-background" />;
  }
  if (state.status === "anon") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet context={{ user: state.user } satisfies AuthOutletContext} />;
}
