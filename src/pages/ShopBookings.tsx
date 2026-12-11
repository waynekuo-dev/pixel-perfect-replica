import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ShopHeader } from "@/components/ShopHeader";
import type { ShopOutletContext } from "@/auth/RequireShop";
import type { Tables } from "@/integrations/supabase/types";

type Barber = Tables<"barbers">;
type Service = Tables<"services">;
type Slot = Tables<"bookable_slots">;
type PlatformSettings = Tables<"platform_settings">;

const CATEGORIES = ["cut", "color", "perm", "beard"] as const;

const input =
  "w-full rounded-xl border border-input bg-card px-4 py-2.5 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring";
const btnPrimary =
  "rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60";
const card = "rounded-3xl border border-border bg-card p-6";
const label = "block space-y-1.5";
const labelText = "text-sm font-medium text-foreground";

function errMsg(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

export function ShopBookings() {
  const { user } = useOutletContext<ShopOutletContext>();
  const [barberId, setBarberId] = useState<string>("");

  useEffect(() => {
    document.title = "Services & slots — Barberly";
  }, []);

  const { data: barbers } = useQuery({
    queryKey: ["barbers", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("*")
        .eq("shop_id", user.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Barber[];
    },
  });

  const { data: settings } = useQuery({
    queryKey: ["platform_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("*")
        .maybeSingle();
      if (error) throw error;
      return data as PlatformSettings | null;
    },
  });

  // Default the selector to the first barber once loaded.
  useEffect(() => {
    const first = barbers?.[0];
    if (!barberId && first) setBarberId(first.id);
  }, [barbers, barberId]);

  const currency = (settings?.currency ?? "twd").toUpperCase();
  const slotMinutes = settings?.slot_minutes ?? 30;

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader email={user.email} />
      <main className="mx-auto max-w-4xl space-y-8 px-6 py-10">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-foreground">
            Services &amp; slots
          </h1>
          <p className="mt-2 text-muted-foreground">
            編輯每位理髮師的服務與價格,並發布可預約的時間窗(每段 {slotMinutes} 分鐘)。
          </p>
        </div>

        {barbers && barbers.length === 0 ? (
          <div className={card}>
            <p className="text-sm text-muted-foreground">
              還沒有理髮師。先到{" "}
              <Link to="/shop" className="font-medium text-foreground underline">
                Onboarding
              </Link>{" "}
              新增一位。/ Add a barber in Onboarding first.
            </p>
          </div>
        ) : (
          <>
            <label className={`${label} max-w-sm`}>
              <span className={labelText}>選擇理髮師 Barber</span>
              <select
                className={input}
                value={barberId}
                onChange={(e) => setBarberId(e.target.value)}
              >
                {barbers?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            {barberId && (
              <>
                <ServicesEditor barberId={barberId} currency={currency} />
                <SlotPublisher barberId={barberId} slotMinutes={slotMinutes} />
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function ServicesEditor({ barberId, currency }: { barberId: string; currency: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("cut");
  const [price, setPrice] = useState("");
  const [requiredSlots, setRequiredSlots] = useState("1");

  const { data: services } = useQuery({
    queryKey: ["services", barberId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("barber_id", barberId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Service[];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const priceInt = Number.parseInt(price, 10);
      const slots = Number.parseInt(requiredSlots, 10);
      if (!name.trim()) throw new Error("Service name is required.");
      if (!Number.isFinite(priceInt) || priceInt < 0) throw new Error("Price must be a whole number ≥ 0.");
      if (!Number.isFinite(slots) || slots < 1) throw new Error("Required slots must be ≥ 1.");
      const { error } = await supabase.from("services").insert({
        barber_id: barberId,
        name: name.trim(),
        category,
        price: priceInt,
        required_slots: slots,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setName("");
      setPrice("");
      setRequiredSlots("1");
      setCategory("cut");
      await qc.invalidateQueries({ queryKey: ["services", barberId] });
      toast.success("Service added.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not add service.")),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["services", barberId] });
      toast.success("Service removed.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not remove service.")),
  });

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-2xl font-semibold text-foreground">
        Services &amp; price
      </h2>

      <form
        className={`${card} grid gap-3 sm:grid-cols-5`}
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <label className={`${label} sm:col-span-2`}>
          <span className={labelText}>名稱 Name</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={label}>
          <span className={labelText}>分類 Category</span>
          <select
            className={input}
            value={category}
            onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          <span className={labelText}>價格 Price ({currency})</span>
          <input
            className={input}
            type="number"
            min={0}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="300"
          />
        </label>
        <label className={label}>
          <span className={labelText}>時段數 Slots</span>
          <input
            className={input}
            type="number"
            min={1}
            step={1}
            value={requiredSlots}
            onChange={(e) => setRequiredSlots(e.target.value)}
          />
        </label>
        <div className="sm:col-span-5">
          <button type="submit" className={btnPrimary} disabled={add.isPending}>
            <span className="inline-flex items-center gap-1.5">
              <Plus className="size-4" /> Add service
            </span>
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {services && services.length === 0 && (
          <p className="text-sm text-muted-foreground">還沒有服務。/ No services yet.</p>
        )}
        {services?.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3"
          >
            <span className="font-medium text-foreground">{s.name}</span>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
              {s.category}
            </span>
            <span className="text-sm text-muted-foreground">
              {s.required_slots} slot{s.required_slots > 1 ? "s" : ""}
            </span>
            <span className="ml-auto font-medium text-foreground">
              {currency} {s.price}
            </span>
            <button
              type="button"
              title="Delete service"
              onClick={() => remove.mutate(s.id)}
              className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function SlotPublisher({ barberId, slotMinutes }: { barberId: string; slotMinutes: number }) {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");

  const { data: slots } = useQuery({
    queryKey: ["slots", barberId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookable_slots")
        .select("*")
        .eq("barber_id", barberId)
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return data as Slot[];
    },
  });

  const publish = useMutation({
    mutationFn: async () => {
      if (!date) throw new Error("Pick a date.");
      const start = new Date(`${date}T${startTime}`);
      const end = new Date(`${date}T${endTime}`);
      if (!(end > start)) throw new Error("End time must be after start time.");
      const rows: { barber_id: string; starts_at: string; ends_at: string }[] = [];
      let cur = start;
      while (cur < end) {
        const next = new Date(cur.getTime() + slotMinutes * 60_000);
        if (next > end) break;
        rows.push({
          barber_id: barberId,
          starts_at: cur.toISOString(),
          ends_at: next.toISOString(),
        });
        cur = next;
      }
      if (rows.length === 0)
        throw new Error(`No ${slotMinutes}-minute slot fits in that window.`);
      const { error } = await supabase.from("bookable_slots").insert(rows);
      if (error) throw error;
      return rows.length;
    },
    onSuccess: async (count) => {
      await qc.invalidateQueries({ queryKey: ["slots", barberId] });
      toast.success(`Published ${count} slot${count > 1 ? "s" : ""}.`);
    },
    onError: (e) => toast.error(errMsg(e, "Could not publish slots.")),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bookable_slots").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["slots", barberId] });
      toast.success("Slot removed.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not remove slot.")),
  });

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-2xl font-semibold text-foreground">
        Publish bookable slots
      </h2>
      <p className="text-sm text-muted-foreground">
        選日期與起訖時間,會自動切成一連串 {slotMinutes} 分鐘的可預約時段。/ Generates
        consecutive {slotMinutes}-minute windows.
      </p>

      <form
        className={`${card} grid gap-3 sm:grid-cols-4`}
        onSubmit={(e) => {
          e.preventDefault();
          publish.mutate();
        }}
      >
        <label className={label}>
          <span className={labelText}>日期 Date</span>
          <input
            className={input}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className={label}>
          <span className={labelText}>開始 Start</span>
          <input
            className={input}
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </label>
        <label className={label}>
          <span className={labelText}>結束 End</span>
          <input
            className={input}
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </label>
        <div className="flex items-end">
          <button type="submit" className={btnPrimary} disabled={publish.isPending}>
            {publish.isPending ? "Publishing…" : "Publish slots"}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {slots && slots.length === 0 && (
          <p className="text-sm text-muted-foreground">
            還沒有發布時段。/ No slots published yet.
          </p>
        )}
        {slots?.map((s) => (
          <span
            key={s.id}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground"
          >
            {fmt(s.starts_at)}
            <button
              type="button"
              title="Remove slot"
              onClick={() => remove.mutate(s.id)}
              className="text-muted-foreground transition hover:text-foreground"
            >
              <Trash2 className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
    </section>
  );
}
