import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;

// The current signed-in user's profile row (role, shop name, bank fields).
// Role gating everywhere reads from here (profiles.role), never user_metadata.
export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile | null> => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", uid)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 30_000,
  });
}

// Shop onboarding is "complete" only when the shop name + both bank fields are set.
export function isOnboardingComplete(profile: Profile | null | undefined): boolean {
  return Boolean(
    profile?.display_name?.trim() &&
      profile?.bank_account_name?.trim() &&
      profile?.bank_account_number?.trim(),
  );
}
