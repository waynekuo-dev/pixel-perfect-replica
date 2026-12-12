import { useEffect } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { CustomerHeader } from "@/components/CustomerHeader";
import { errMessage } from "@/lib/errors";
import type { AuthOutletContext } from "@/auth/RequireAuth";
import type { Tables } from "@/integrations/supabase/types";

type BookingRow = Tables<"bookings_with_start">;

type Enriched = BookingRow & {
  serviceName: string;
  barberName: string;
  category: string;
};

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Reserved",
  paid: "Paid",
  cancelled: "Cancelled",
};

export function MyBookings() {
  const { user } = useOutletContext<AuthOutletContext>();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "My bookings — Barberly";
  }, []);

  const { data: bookings, isLoading } = useQuery({
    queryKey: ["my-bookings", user.id],
    queryFn: async (): Promise<Enriched[]> => {
      // RLS on bookings_with_start (security_invoker) scopes this to the caller's
      // own rows. Start time is the view's derived MIN(starts_at) over booking_slots.
      const { data: rows, error } = await supabase
        .from("bookings_with_start")
        .select("*")
        .eq("customer_id", user.id)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      const list = (rows ?? []) as BookingRow[];

      const serviceIds = [...new Set(list.map((b) => b.service_id).filter(Boolean))] as string[];
      const byService = new Map<
        string,
        { name: string; category: string; barberName: string }
      >();
      if (serviceIds.length > 0) {
        const { data: svc, error: svcErr } = await supabase
          .from("services")
          .select("id,name,category,barbers(name)")
          .in("id", serviceIds);
        if (svcErr) throw svcErr;
        for (const s of svc ?? []) {
          const barber = s.barbers as { name: string } | { name: string }[] | null;
          const barberName = Array.isArray(barber)
            ? (barber[0]?.name ?? "")
            : (barber?.name ?? "");
          byService.set(s.id, { name: s.name, category: s.category, barberName });
        }
      }

      return list.map((b) => {
        const info = b.service_id ? byService.get(b.service_id) : undefined;
        return {
          ...b,
          serviceName: info?.name ?? "Service",
          category: info?.category ?? "",
          barberName: info?.barberName ?? "",
        };
      });
    },
  });

  const cancel = useMutation({
    mutationFn: async (bookingId: string) => {
      // Only flip the status — the trg_free_slots_on_cancel trigger deletes the
      // booking_slots rows server-side, which frees those slots (anti-join). The
      // client must NOT delete booking_slots itself. RLS allows updating only own rows.
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-bookings", user.id] });
      toast.success("預約已取消 / Booking cancelled");
    },
    onError: (e) => toast.error(errMessage(e, "Could not cancel the booking.")),
  });

  return (
    <div className="min-h-screen bg-background">
      <CustomerHeader user={user} />

      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="font-serif text-4xl font-semibold text-foreground">My bookings</h1>
        <p className="mt-2 text-muted-foreground">你預約的所有時段。/ Everything you've booked.</p>

        <div className="mt-8 space-y-3">
          {isLoading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : (bookings?.length ?? 0) === 0 ? (
            <div className="rounded-3xl border border-border bg-card px-8 py-16 text-center">
              <p className="text-muted-foreground">
                還沒有任何預約。/ No bookings yet.
              </p>
              <Link
                to="/barbers"
                className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
              >
                Browse barbers
              </Link>
            </div>
          ) : (
            bookings!.map((b) => {
              const cancelled = b.status === "cancelled";
              return (
                <div
                  key={b.id ?? ""}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-card px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {b.serviceName}
                      {b.barberName && (
                        <span className="text-muted-foreground"> · {b.barberName}</span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">{fmt(b.starts_at)}</p>
                  </div>
                  <span className="ml-auto font-medium text-foreground">
                    {(b.price ?? 0).toLocaleString()}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      cancelled
                        ? "bg-muted text-muted-foreground"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {STATUS_LABEL[b.status ?? ""] ?? b.status}
                  </span>
                  {!cancelled && (
                    <button
                      type="button"
                      onClick={() => b.id && cancel.mutate(b.id)}
                      disabled={cancel.isPending}
                      className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-foreground transition hover:bg-accent disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
