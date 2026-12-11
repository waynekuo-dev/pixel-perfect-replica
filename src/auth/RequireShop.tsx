import { Navigate, Outlet, useOutletContext } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

import { useProfile, type Profile } from "@/hooks/useProfile";
import type { AuthOutletContext } from "@/auth/RequireAuth";

export type ShopOutletContext = { user: User; profile: Profile };

// Shop-only gate. Nested under RequireAuth, so a session already exists; this
// reads profiles.role and sends non-shops to the customer landing. Children get
// { user, profile } via the outlet context.
export function RequireShop() {
  const { user } = useOutletContext<AuthOutletContext>();
  const { data: profile, isLoading } = useProfile();

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  if (!profile || profile.role !== "shop") {
    return <Navigate to="/barbers" replace />;
  }
  return <Outlet context={{ user, profile } satisfies ShopOutletContext} />;
}
