import { useEffect } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { CustomerHeader } from "@/components/CustomerHeader";
import type { AuthOutletContext } from "@/auth/RequireAuth";

// Post-Checkout landing page. It ONLY polls the booking status — the webhook is the
// source of truth, never this page. Poll on booking_id (nothing maps session_id → booking_id).
export function BookingSuccess() {
  const { user } = useOutletContext<AuthOutletContext>();
  const [params] = useSearchParams();
  const bookingId = params.get("booking_id");

  useEffect(() => {
    document.title = "Payment — Barberly";
  }, []);

  const { data: status, isLoading } = useQuery({
    queryKey: ["booking-status", bookingId],
    enabled: Boolean(bookingId),
    // Poll every 1.5s until the webhook flips it to 'paid', then stop.
    refetchInterval: (query) => (query.state.data === "paid" ? false : 1500),
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase
        .from("bookings")
        .select("status")
        .eq("id", bookingId!)
        .maybeSingle();
      if (error) throw error;
      return data?.status ?? null;
    },
  });

  const paid = status === "paid";

  return (
    <div className="min-h-screen bg-background">
      <CustomerHeader user={user} />
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        {!bookingId ? (
          <>
            <h1 className="font-serif text-3xl font-semibold text-foreground">
              No booking to show
            </h1>
            <Link
              to="/bookings"
              className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
            >
              My bookings
            </Link>
          </>
        ) : paid ? (
          <>
            <CheckCircle2 className="mx-auto size-14 text-foreground" />
            <h1 className="mt-6 font-serif text-4xl font-semibold text-foreground">
              預約成功!
            </h1>
            <p className="mt-3 text-muted-foreground">
              付款完成,預約已確認。/ Payment received — your booking is confirmed.
            </p>
            <Link
              to="/bookings"
              className="mt-8 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              查看我的預約 / View my bookings
            </Link>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto size-12 animate-spin text-muted-foreground" />
            <h1 className="mt-6 font-serif text-3xl font-semibold text-foreground">
              付款處理中…
            </h1>
            <p className="mt-3 text-muted-foreground">
              正在確認你的付款,請稍候。/ Confirming your payment — this only takes a moment.
            </p>
            {!isLoading && status === "cancelled" && (
              <p className="mt-4 text-sm text-muted-foreground">
                這筆預約已被取消。/ This booking was cancelled.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
