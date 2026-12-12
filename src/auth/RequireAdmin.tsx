import { Navigate, Outlet, useOutletContext } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

import { useProfile, type Profile } from "@/hooks/useProfile";
import type { AuthOutletContext } from "@/auth/RequireAuth";

export type AdminOutletContext = { user: User; profile: Profile };

// Admin-only gate. Nested under RequireAuth, so a session already exists; this reads
// profiles.role and sends non-admins to the customer landing. The REAL enforcement is
// Supabase RLS + the admin-guarded RPCs — this guard is UX only. Children get
// { user, profile } via the outlet context.
export function RequireAdmin() {
  const { user } = useOutletContext<AuthOutletContext>();
  const { data: profile, isLoading } = useProfile();

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  if (!profile || profile.role !== "admin") {
    return <Navigate to="/barbers" replace />;
  }
  return <Outlet context={{ user, profile } satisfies AdminOutletContext} />;
}
