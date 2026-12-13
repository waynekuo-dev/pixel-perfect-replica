import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { CustomerHeader } from "@/components/CustomerHeader";
import { errMessage } from "@/lib/errors";
import type { AdminOutletContext } from "@/auth/RequireAdmin";
import type { Tables } from "@/integrations/supabase/types";

type Owed = Tables<"owed_bookings">;
type Payout = Tables<"payouts">;
type Profile = Tables<"profiles">;
type Settings = Tables<"platform_settings">;

const card = "rounded-3xl border border-border bg-card p-6";

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";

const STATUS: Record<string, { label: string; cls: string }> = {
  pending_transfer: { label: "待轉帳 / Pending", cls: "bg-secondary text-secondary-foreground" },
  transferred: { label: "已轉帳 / Transferred", cls: "bg-green-500/15 text-green-400 ring-1 ring-green-500/30" },
  cancelled: { label: "已取消 / Cancelled", cls: "bg-muted text-muted-foreground" },
};

export function AdminPayouts() {
  const { user } = useOutletContext<AdminOutletContext>();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [shopFilter, setShopFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    document.title = "Payouts — Barberly";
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
  const money = (n: number | null) => `${(n ?? 0).toLocaleString()} ${currency}`;

  const { data: owed } = useQuery({
    queryKey: ["owed_bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("owed_bookings")
        .select("*")
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return data as Owed[];
    },
  });

  // Customer emails for the owed bookings (admin can read profiles via profiles_select_admin).
  const { data: customerEmail } = useQuery({
    queryKey: ["owed-customer-emails", (owed ?? []).map((o) => o.customer_id).join(",")],
    enabled: (owed?.length ?? 0) > 0,
    queryFn: async () => {
      const ids = [...new Set((owed ?? []).map((o) => o.customer_id).filter(Boolean))] as string[];
      const { data, error } = await supabase.from("profiles").select("id,email").in("id", ids);
      if (error) throw error;
      const map = new Map<string, string>();
      for (const r of data ?? []) map.set(r.id, r.email ?? "");
      return map;
    },
  });
  const emailOf = (id: string | null) => (id ? (customerEmail?.get(id) ?? "") : "");

  const { data: payouts } = useQuery({
    queryKey: ["payouts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("payouts").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Payout[];
    },
  });

  const { data: shopBank } = useQuery({
    queryKey: ["payout-shop-bank", (payouts ?? []).map((p) => p.shop_id).join(",")],
    enabled: (payouts?.length ?? 0) > 0,
    queryFn: async () => {
      const ids = [...new Set((payouts ?? []).map((p) => p.shop_id))];
      const { data, error } = await supabase
        .from("profiles")
        .select("id,bank_account_name,bank_account_number")
        .in("id", ids);
      if (error) throw error;
      const map = new Map<string, Pick<Profile, "bank_account_name" | "bank_account_number">>();
      for (const r of data ?? []) map.set(r.id, r);
      return map;
    },
  });

  const shops = useMemo(() => {
    const m = new Map<string, string>();
    for (const o of owed ?? []) if (o.shop_id) m.set(o.shop_id, o.shop_name ?? o.shop_id);
    return [...m.entries()];
  }, [owed]);

  const lockedShop = useMemo(() => {
    for (const o of owed ?? []) if (o.booking_id && selected.has(o.booking_id)) return o.shop_id;
    return null;
  }, [owed, selected]);

  const filteredOwed = useMemo(() => {
    const q = customerFilter.trim().toLowerCase();
    return (owed ?? []).filter((o) => {
      if (shopFilter && o.shop_id !== shopFilter) return false;
      if (q && !emailOf(o.customer_id).toLowerCase().includes(q)) return false;
      if (fromDate && o.paid_at && o.paid_at < fromDate) return false;
      if (toDate && o.paid_at && o.paid_at > `${toDate}T23:59:59`) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owed, shopFilter, customerFilter, fromDate, toDate, customerEmail]);

  // group the filtered owed pool by shop
  const groups = useMemo(() => {
    const m = new Map<string, { shopId: string; shopName: string; rows: Owed[] }>();
    for (const o of filteredOwed) {
      const sid = o.shop_id ?? "";
      if (!m.has(sid)) m.set(sid, { shopId: sid, shopName: o.shop_name ?? sid, rows: [] });
      m.get(sid)!.rows.push(o);
    }
    return [...m.values()];
  }, [filteredOwed]);

  const checkedRows = useMemo(
    () => (owed ?? []).filter((o) => o.booking_id && selected.has(o.booking_id)),
    [owed, selected],
  );
  const totals = useMemo(
    () => ({
      gross: checkedRows.reduce((s, o) => s + (o.price ?? 0), 0),
      platform: checkedRows.reduce((s, o) => s + (o.platform_cut ?? 0), 0),
      shop: checkedRows.reduce((s, o) => s + (o.shop_cut ?? 0), 0),
    }),
    [checkedRows],
  );

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  // select every (filtered) owed booking for one shop — a payout is one shop, so this REPLACES
  // any current selection with that shop's rows.
  function selectAllForShop(rows: Owed[]) {
    setSelected(new Set(rows.map((o) => o.booking_id ?? "").filter(Boolean)));
  }

  const build = useMutation({
    mutationFn: async () => {
      const ids = [...selected];
      if (ids.length === 0) throw new Error("Select at least one owed booking.");
      const { data, error } = await supabase.rpc("build_payout", {
        p_booking_ids: ids,
        ...(note.trim() ? { p_note: note.trim() } : {}),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      setSelected(new Set());
      setNote("");
      await qc.invalidateQueries({ queryKey: ["owed_bookings"] });
      await qc.invalidateQueries({ queryKey: ["payouts"] });
      toast.success("撥款已建立 / Payout created");
    },
    onError: (e) => toast.error(errMessage(e, "Could not build the payout.")),
  });

  const markTransferred = useMutation({
    mutationFn: async (payoutId: string) => {
      const ref = window.prompt("銀行轉帳參考 / Bank reference (optional):") ?? "";
      const { error } = await supabase.rpc("mark_payout_transferred", {
        p_payout_id: payoutId,
        ...(ref.trim() ? { p_bank_reference: ref.trim() } : {}),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["payouts"] });
      toast.success("已標記為已轉帳 / Marked transferred");
    },
    onError: (e) => toast.error(errMessage(e, "Could not mark transferred.")),
  });

  const cancel = useMutation({
    mutationFn: async (payoutId: string) => {
      const { error } = await supabase.rpc("cancel_payout", { p_payout_id: payoutId });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["owed_bookings"] });
      await qc.invalidateQueries({ queryKey: ["payouts"] });
      toast.success("撥款已取消,預約退回欠款池 / Payout cancelled");
    },
    onError: (e) => toast.error(errMessage(e, "Could not cancel the payout.")),
  });

  const th = "px-4 py-3 font-medium";

  return (
    <div className="min-h-screen bg-background">
      <CustomerHeader user={user} />
      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-foreground">Payouts</h1>
          <p className="mt-2 text-muted-foreground">
            從欠款池勾選某一間店家的預約建立撥款,轉帳後標記。/ Build a per-shop payout from the owed pool.
          </p>
        </div>

        {/* Part 1 — owed pool builder */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-foreground">尚未撥款 / Owed pool</h2>

          <div className={`${card} flex flex-wrap items-end gap-4`}>
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">店家 Shop</span>
              <select value={shopFilter} onChange={(e) => setShopFilter(e.target.value)}
                className="rounded-xl border border-input bg-card px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring">
                <option value="">All shops</option>
                {shops.map(([id, name]) => (<option key={id} value={id}>{name}</option>))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">Customer email</span>
              <input value={customerFilter} onChange={(e) => setCustomerFilter(e.target.value)} placeholder="contains…"
                className="rounded-xl border border-input bg-card px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
            </label>
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">Paid from</span>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-input bg-card px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
            </label>
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">Paid to</span>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-input bg-card px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
            </label>
            {(shopFilter || customerFilter || fromDate || toDate) && (
              <button type="button" onClick={() => { setShopFilter(""); setCustomerFilter(""); setFromDate(""); setToDate(""); }}
                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Clear filters
              </button>
            )}
          </div>

          {groups.length === 0 ? (
            <div className={`${card} text-center text-muted-foreground`}>沒有欠款的預約。/ No owed bookings.</div>
          ) : (
            groups.map((g) => {
              const locked = lockedShop !== null && lockedShop !== g.shopId;
              return (
                <div key={g.shopId} className="overflow-hidden rounded-3xl border border-border">
                  <div className="flex flex-wrap items-center gap-3 bg-muted/60 px-4 py-3">
                    <span className="font-serif text-lg font-semibold text-foreground">{g.shopName}</span>
                    <span className="text-xs text-muted-foreground">
                      {g.rows.length} owed booking{g.rows.length > 1 ? "s" : ""}
                    </span>
                    <button type="button" onClick={() => selectAllForShop(g.rows)}
                      className="ml-auto rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent">
                      Select all for this shop
                    </button>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                      <tr>
                        <th className={th}></th>
                        <th className={th}>Barber</th>
                        <th className={th}>Customer</th>
                        <th className={th}>Paid</th>
                        <th className={`${th} text-right`}>Price</th>
                        <th className={`${th} text-right`}>Platform</th>
                        <th className={`${th} text-right`}>Shop cut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map((o) => {
                        const id = o.booking_id ?? "";
                        const checked = selected.has(id);
                        const disabled = locked && !checked;
                        return (
                          <tr key={id} className={`border-t border-border ${disabled ? "opacity-40" : ""}`}>
                            <td className="px-4 py-3">
                              <input type="checkbox" checked={checked} disabled={disabled}
                                onChange={() => toggle(id)} className="size-4 accent-primary" />
                            </td>
                            <td className="px-4 py-3 text-foreground">{o.barber_name}</td>
                            <td className="px-4 py-3 text-muted-foreground">{emailOf(o.customer_id)}</td>
                            <td className="px-4 py-3 text-muted-foreground">{fmtDate(o.paid_at)}</td>
                            <td className="px-4 py-3 text-right text-foreground">{money(o.price)}</td>
                            <td className="px-4 py-3 text-right text-muted-foreground">{money(o.platform_cut)}</td>
                            <td className="px-4 py-3 text-right font-medium text-foreground">{money(o.shop_cut)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })
          )}

          {/* Running total + build */}
          <div className={`${card} flex flex-wrap items-center gap-4`}>
            <div className="text-sm text-muted-foreground">
              已選 {checkedRows.length} 筆 · Gross <span className="font-medium text-foreground">{money(totals.gross)}</span>
              {" · "}Platform <span className="font-medium text-foreground">{money(totals.platform)}</span>
              {" · "}Shop cut <span className="font-medium text-foreground">{money(totals.shop)}</span>
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="備註 note (optional)"
              className="min-w-[12rem] flex-1 rounded-xl border border-input bg-card px-4 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
            <button type="button" onClick={() => build.mutate()} disabled={checkedRows.length === 0 || build.isPending}
              className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
              {build.isPending ? "Building…" : "建立撥款 / Build payout"}
            </button>
          </div>
        </section>

        {/* Part 2 — payouts ledger */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-foreground">撥款紀錄 / Payouts</h2>
          <div className="overflow-x-auto rounded-3xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-muted-foreground">
                <tr>
                  <th className={th}>Shop</th>
                  <th className={th}>Created</th>
                  <th className={`${th} text-right`}>#</th>
                  <th className={`${th} text-right`}>Gross</th>
                  <th className={`${th} text-right`}>Platform</th>
                  <th className={`${th} text-right`}>Shop cut</th>
                  <th className={th}>Bank</th>
                  <th className={th}>Status</th>
                  <th className={th}></th>
                </tr>
              </thead>
              <tbody>
                {(payouts?.length ?? 0) === 0 ? (
                  <tr><td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">還沒有撥款。/ No payouts yet.</td></tr>
                ) : payouts!.map((p) => {
                  const st = STATUS[p.status] ?? { label: p.status, cls: "bg-muted text-muted-foreground" };
                  const bank = shopBank?.get(p.shop_id);
                  const pending = p.status === "pending_transfer";
                  return (
                    <tr key={p.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">{p.shop_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{fmtDate(p.created_at)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{p.bookings_count}</td>
                      <td className="px-4 py-3 text-right text-foreground">{money(p.gross)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{money(p.platform_cut)}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">{money(p.shop_cut)}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {pending && bank ? (<span>{bank.bank_account_name}<br />{bank.bank_account_number}</span>) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                        {p.status === "transferred" && p.marked_transferred_at && (
                          <span className="ml-2 text-xs text-muted-foreground">{fmtDate(p.marked_transferred_at)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {pending && (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => markTransferred.mutate(p.id)}
                              className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition hover:opacity-90">
                              標記已轉帳
                            </button>
                            <button type="button" onClick={() => cancel.mutate(p.id)}
                              className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground transition hover:bg-accent">
                              取消
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
