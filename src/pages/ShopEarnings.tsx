import { useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { ShopHeader } from "@/components/ShopHeader";
import type { ShopOutletContext } from "@/auth/RequireShop";
import type { Tables } from "@/integrations/supabase/types";

type Owed = Tables<"owed_bookings">;
type Payout = Tables<"payouts">;
type Settings = Tables<"platform_settings">;

const card = "rounded-3xl border border-border bg-card p-6";
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";

const STATUS: Record<string, { label: string; cls: string }> = {
  pending_transfer: { label: "待轉帳 / Pending", cls: "bg-secondary text-secondary-foreground" },
  transferred: { label: "已轉帳 / Transferred", cls: "bg-green-500/15 text-green-400 ring-1 ring-green-500/30" },
};

export function ShopEarnings() {
  const { user } = useOutletContext<ShopOutletContext>();

  useEffect(() => {
    document.title = "Earnings — Barberly";
  }, []);

  const { data: settings } = useQuery({
    queryKey: ["platform_settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("platform_settings").select("*").maybeSingle();
      if (error) throw error;
      return data as Settings | null;
    },
  });
  const currency = (settings?.currency ?? "twd").toUpperCase();
  const money = (n: number | null) => `${currency} ${(n ?? 0).toLocaleString()}`;

  // Owed = this shop's paid bookings not yet in a payout (RLS: bookings_select_shop_owner).
  const { data: owed } = useQuery({
    queryKey: ["my-owed", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("owed_bookings")
        .select("*")
        .eq("shop_id", user.id)
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return data as Owed[];
    },
  });

  // In a payout = this shop's payouts (excluding cancelled — their bookings reverted to owed).
  const { data: payouts } = useQuery({
    queryKey: ["my-payouts", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payouts")
        .select("*")
        .eq("shop_id", user.id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Payout[];
    },
  });

  const owedTotal = useMemo(() => (owed ?? []).reduce((s, o) => s + (o.shop_cut ?? 0), 0), [owed]);
  const transferredTotal = useMemo(
    () => (payouts ?? []).filter((p) => p.status === "transferred").reduce((s, p) => s + (p.shop_cut ?? 0), 0),
    [payouts],
  );
  const pendingTotal = useMemo(
    () => (payouts ?? []).filter((p) => p.status === "pending_transfer").reduce((s, p) => s + (p.shop_cut ?? 0), 0),
    [payouts],
  );

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader email={user.email} />
      <main className="mx-auto max-w-4xl space-y-8 px-6 py-10">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-foreground">Earnings</h1>
          <p className="mt-2 text-muted-foreground">
            你的收入總覽(所有理髮師合計)。平台會分批結算並撥款給你。/ We settle and pay out your earnings in batches.
          </p>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={card}>
            <p className="text-sm text-muted-foreground">尚未撥款 / Owed to you</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-foreground">{money(owedTotal)}</p>
          </div>
          <div className={card}>
            <p className="text-sm text-muted-foreground">待轉帳 / Pending transfer</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-foreground">{money(pendingTotal)}</p>
          </div>
          <div className={card}>
            <p className="text-sm text-muted-foreground">已轉帳 / Transferred</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-foreground">{money(transferredTotal)}</p>
          </div>
        </div>

        {/* Owed bookings */}
        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-semibold text-foreground">尚未撥款 / Owed</h2>
          {(owed?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">目前沒有待撥款的收入。/ Nothing owed right now.</p>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Barber</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Platform</th>
                    <th className="px-4 py-3 text-right">Your cut</th>
                  </tr>
                </thead>
                <tbody>
                  {owed!.map((o) => (
                    <tr key={o.booking_id ?? ""} className="border-t border-border">
                      <td className="px-4 py-3 text-foreground">{o.barber_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{fmtDate(o.paid_at)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{money(o.price)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{money(o.platform_cut)}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">{money(o.shop_cut)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* In a payout */}
        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-semibold text-foreground">已納入撥款 / In a payout</h2>
          {(payouts?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">還沒有建立的撥款批次。/ No payout batches yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium text-right">Bookings</th>
                    <th className="px-4 py-3 font-medium text-right">Gross</th>
                    <th className="px-4 py-3 font-medium text-right">Platform</th>
                    <th className="px-4 py-3 font-medium text-right">Your cut</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts!.map((p) => {
                    const st = STATUS[p.status] ?? { label: p.status, cls: "bg-muted text-muted-foreground" };
                    return (
                      <tr key={p.id} className="border-t border-border">
                        <td className="px-4 py-3 text-muted-foreground">{fmtDate(p.created_at)}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{p.bookings_count}</td>
                        <td className="px-4 py-3 text-right text-foreground">{money(p.gross)}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{money(p.platform_cut)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-foreground">{money(p.shop_cut)}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                          {p.status === "transferred" && p.marked_transferred_at && (
                            <span className="ml-2 text-xs text-muted-foreground">{fmtDate(p.marked_transferred_at)}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
