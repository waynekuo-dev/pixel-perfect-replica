import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Scissors,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { CustomerHeader } from "@/components/CustomerHeader";
import { useAuthUser } from "@/hooks/useAuthUser";
import { errMessage } from "@/lib/errors";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Tables } from "@/integrations/supabase/types";

type Barber = Tables<"barbers">;
type Service = Tables<"services">;
type Slot = Pick<Tables<"bookable_slots">, "id" | "starts_at" | "ends_at">;
type PlatformSettings = Tables<"platform_settings">;

function photoUrl(path: string): string {
  return supabase.storage.from("barber-photos").getPublicUrl(path).data.publicUrl;
}

const ms = (iso: string) => new Date(iso).getTime();
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function BarberDetail() {
  const { id = "" } = useParams();
  const { user } = useAuthUser();
  const navigate = useNavigate();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);

  const { data: barber, isLoading: barberLoading } = useQuery({
    queryKey: ["barber", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("id,name,intro,address,shop_id,created_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as Barber | null;
    },
  });

  const { data: photos } = useQuery({
    queryKey: ["barber-photos", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barber_photos")
        .select("id,storage_path,caption,is_featured,sort_order")
        .eq("barber_id", id)
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((p) => ({ url: photoUrl(p.storage_path), caption: p.caption }));
    },
  });

  const { data: services } = useQuery({
    queryKey: ["barber-services", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("barber_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Service[];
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

  // Availability = future slots for this barber MINUS any slot already held by a
  // booking (the NOT EXISTS anti-join against booking_slots, done client-side).
  const { data: available } = useQuery({
    queryKey: ["availability", id],
    queryFn: async () => {
      const [slotsRes, heldRes] = await Promise.all([
        supabase
          .from("bookable_slots")
          .select("id,starts_at,ends_at")
          .eq("barber_id", id)
          .gt("starts_at", new Date().toISOString())
          .order("starts_at", { ascending: true }),
        supabase.from("booking_slots").select("slot_id"),
      ]);
      if (slotsRes.error) throw slotsRes.error;
      if (heldRes.error) throw heldRes.error;
      const held = new Set((heldRes.data ?? []).map((r) => r.slot_id));
      return (slotsRes.data as Slot[]).filter((s) => !held.has(s.id));
    },
  });

  useEffect(() => {
    document.title = barber ? `${barber.name} — Barberly` : "Barber — Barberly";
  }, [barber]);

  useEffect(() => {
    setCarouselIndex(0);
  }, [photos]);

  const currency = (settings?.currency ?? "twd").toUpperCase();

  function onBook() {
    if (!user) {
      // Browse is public, but booking needs an account. Send them to sign in.
      toast.message("請先登入才能預約 / Sign in to book");
      navigate("/login");
      return;
    }
    setBookOpen(true);
  }

  if (barberLoading) {
    return (
      <div className="min-h-screen bg-background">
        <CustomerHeader user={user} />
      </div>
    );
  }

  if (!barber) {
    return (
      <div className="min-h-screen bg-background">
        <CustomerHeader user={user} />
        <main className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className="font-serif text-3xl font-semibold text-foreground">
            Barber not found
          </h1>
          <Link
            to="/barbers"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
          >
            ← Back to all barbers
          </Link>
        </main>
      </div>
    );
  }

  const imgs = photos ?? [];
  const current = imgs[carouselIndex];

  return (
    <div className="min-h-screen bg-background">
      <CustomerHeader user={user} />

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Link
          to="/barbers"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> All barbers
        </Link>

        {/* Photo carousel */}
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <div className="relative aspect-[16/10] bg-muted">
            {current ? (
              <>
                <img
                  src={current.url}
                  alt={current.caption ?? `${barber.name} work ${carouselIndex + 1}`}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  title="Zoom"
                  className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur transition hover:bg-background"
                >
                  <ZoomIn className="size-4" />
                </button>
                {imgs.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((i) => (i - 1 + imgs.length) % imgs.length)
                      }
                      className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur transition hover:bg-background"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCarouselIndex((i) => (i + 1) % imgs.length)}
                      className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur transition hover:bg-background"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                      {imgs.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setCarouselIndex(i)}
                          aria-label={`Photo ${i + 1}`}
                          className={`size-2 rounded-full transition ${
                            i === carouselIndex ? "bg-primary" : "bg-background/70"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="grid size-full place-items-center text-muted-foreground">
                <Scissors className="size-10" />
              </div>
            )}
          </div>
          {current?.caption && (
            <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
              {current.caption}
            </p>
          )}
          {imgs.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-3">
              {imgs.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCarouselIndex(i)}
                  className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    i === carouselIndex ? "border-primary" : "border-transparent opacity-70"
                  }`}
                >
                  <img src={p.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-semibold text-foreground">
              {barber.name}
            </h1>
            {barber.address && (
              <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-4" /> {barber.address}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onBook}
            disabled={(services?.length ?? 0) === 0}
            className="rounded-full bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            Book
          </button>
        </div>
        {barber.intro && (
          <p className="mt-4 max-w-2xl whitespace-pre-line text-foreground">{barber.intro}</p>
        )}

        {/* Services */}
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-semibold text-foreground">Services</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {services && services.length > 0 ? (
              services.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-4"
                >
                  <span className="font-medium text-foreground">{s.name}</span>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs capitalize text-secondary-foreground">
                    {s.category}
                  </span>
                  <span className="ml-auto text-right">
                    <span className="block font-semibold text-foreground">
                      {currency} {s.price}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {s.required_slots} slot{s.required_slots > 1 ? "s" : ""}
                    </span>
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                這位理髮師還沒有服務。/ No services listed yet.
              </p>
            )}
          </div>
        </section>

        {/* Available times preview */}
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            Available times
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            時間以你的裝置時區顯示。/ Shown in your device's timezone.
          </p>
          <div className="mt-4">
            {available === undefined ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : available.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                目前沒有可預約的時段。/ No open slots right now.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {available.slice(0, 24).map((s) => (
                  <span
                    key={s.id}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground"
                  >
                    {fmtDate(s.starts_at)} · {fmtTime(s.starts_at)}
                  </span>
                ))}
                {available.length > 24 && (
                  <span className="self-center text-sm text-muted-foreground">
                    +{available.length - 24} more
                  </span>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Zoom lightbox */}
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-3xl border-none bg-transparent p-0 shadow-none">
          {current && (
            <img
              src={current.url}
              alt={current.caption ?? `${barber.name} work`}
              className="max-h-[80vh] w-full rounded-2xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Book dialog */}
      <BookingDialog
        open={bookOpen}
        onOpenChange={setBookOpen}
        barberName={barber.name}
        services={services ?? []}
        available={available ?? []}
        currency={currency}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

type ValidStart = { start: Slot; span: Slot[] };

// A start slot is offerable only if the service's N consecutive slots are all free
// AND back-to-back (no gap). `available` is already free + sorted; contiguity is
// checked against wall-clock (ends_at of one === starts_at of the next).
function validStarts(available: Slot[], n: number): ValidStart[] {
  const res: ValidStart[] = [];
  for (let i = 0; i + n <= available.length; i++) {
    let ok = true;
    for (let k = 1; k < n; k++) {
      const prev = available[i + k - 1];
      const cur = available[i + k];
      if (!prev || !cur || ms(cur.starts_at) !== ms(prev.ends_at)) {
        ok = false;
        break;
      }
    }
    const start = available[i];
    if (ok && start) res.push({ start, span: available.slice(i, i + n) });
  }
  return res;
}

function BookingDialog({
  open,
  onOpenChange,
  barberName,
  services,
  available,
  currency,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  barberName: string;
  services: Service[];
  available: Slot[];
  currency: string;
}) {
  const [serviceId, setServiceId] = useState("");
  const [dayId, setDayId] = useState("");
  const [startId, setStartId] = useState("");

  // Reset the picker each time the dialog opens.
  useEffect(() => {
    if (open) {
      setServiceId(services[0]?.id ?? "");
      setDayId("");
      setStartId("");
    }
  }, [open, services]);

  const service = services.find((s) => s.id === serviceId);
  const n = service?.required_slots ?? 1;

  const starts = useMemo(() => validStarts(available, n), [available, n]);

  // Group valid starts by local day.
  const days = useMemo(() => {
    const map = new Map<string, { key: string; label: string; starts: ValidStart[] }>();
    for (const v of starts) {
      const key = dayKey(v.start.starts_at);
      if (!map.has(key))
        map.set(key, { key, label: fmtDate(v.start.starts_at), starts: [] });
      map.get(key)!.starts.push(v);
    }
    return [...map.values()];
  }, [starts]);

  const dayStarts = days.find((d) => d.key === dayId)?.starts ?? [];
  const chosen = starts.find((v) => v.start.id === startId);

  const book = useMutation({
    mutationFn: async () => {
      if (!service) throw new Error("Pick a service.");
      if (!chosen) throw new Error("Pick a start time.");
      // 1) create the pending_payment booking + N booking_slots (M1.2 RPC, atomic).
      const { data: bookingId, error } = await supabase.rpc("create_booking", {
        p_service_id: service.id,
        p_start_slot_id: chosen.start.id,
      });
      if (error) throw error;
      // 2) launch Stripe Checkout for that booking, then redirect to Stripe's hosted page.
      const resp = await fetch("/api/bookings/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id: bookingId }),
      });
      const json = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !json.url) throw new Error(json.error ?? "Could not start checkout.");
      return json.url;
    },
    onSuccess: (url) => {
      window.location.href = url; // go to Stripe's hosted Checkout (leaves the SPA)
    },
    onError: (e) => toast.error(errMessage(e, "Could not complete the booking.")),
  });

  const spanStart = chosen?.span[0];
  const spanEnd = chosen?.span[chosen.span.length - 1];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Book {barberName}</DialogTitle>
          <DialogDescription>
            選服務、日期與開始時間。/ Pick a service, date, and start time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Service */}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Service</span>
            <select
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value);
                setDayId("");
                setStartId("");
              }}
              className="w-full rounded-xl border border-input bg-card px-4 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-ring"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {currency} {s.price} ({s.required_slots} slot
                  {s.required_slots > 1 ? "s" : ""})
                </option>
              ))}
            </select>
          </label>

          {/* Date */}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Date</span>
            <select
              value={dayId}
              onChange={(e) => {
                setDayId(e.target.value);
                setStartId("");
              }}
              className="w-full rounded-xl border border-input bg-card px-4 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-ring"
            >
              <option value="">
                {days.length === 0 ? "沒有足夠的連續時段 / No open dates" : "選擇日期 / Select a date"}
              </option>
              {days.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>

          {/* Start time */}
          {dayId && (
            <div className="space-y-1.5">
              <span className="text-sm font-medium text-foreground">Start time</span>
              <div className="flex flex-wrap gap-2">
                {dayStarts.map((v) => (
                  <button
                    key={v.start.id}
                    type="button"
                    onClick={() => setStartId(v.start.id)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                      startId === v.start.id
                        ? "bg-primary text-primary-foreground ring-2 ring-ring ring-offset-2 ring-offset-background"
                        : "border border-border bg-card text-foreground hover:bg-accent"
                    }`}
                  >
                    {fmtTime(v.start.starts_at)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Multi-slot span summary */}
          {n > 1 && (
            <p className="text-xs text-muted-foreground">
              此服務會連續佔用 {n} 個時段。/ This service takes {n} back-to-back slots.
            </p>
          )}
          {chosen && spanStart && spanEnd && (
            <div className="rounded-2xl bg-cream px-4 py-3 text-sm text-foreground">
              你的預約 / Your booking:{" "}
              <span className="font-semibold">
                {fmtDate(spanStart.starts_at)} {fmtTime(spanStart.starts_at)}–
                {fmtTime(spanEnd.ends_at)}
              </span>
              {n > 1 && <span className="text-muted-foreground"> （連佔 {n} 個時段）</span>}
            </div>
          )}

          {/* Price */}
          {service && (
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-serif text-2xl font-semibold text-foreground">
                {currency} {service.price}
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-full border border-border px-5 py-2 text-sm font-medium text-foreground transition hover:bg-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => book.mutate()}
            disabled={!chosen || book.isPending}
            className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {book.isPending ? "前往付款…" : "前往付款 / Pay & book"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
