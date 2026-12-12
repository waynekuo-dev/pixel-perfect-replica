import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Scissors, Search } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { CustomerHeader } from "@/components/CustomerHeader";
import { useAuthUser } from "@/hooks/useAuthUser";
import type { Tables } from "@/integrations/supabase/types";

type Barber = Tables<"barbers">;
type ServiceLite = Pick<Tables<"services">, "barber_id" | "category">;
type PhotoLite = Pick<
  Tables<"barber_photos">,
  "barber_id" | "storage_path" | "is_featured" | "sort_order"
>;

const CATEGORIES = ["cut", "color", "perm", "beard"] as const;
type Category = (typeof CATEGORIES)[number];

function photoUrl(path: string): string {
  return supabase.storage.from("barber-photos").getPublicUrl(path).data.publicUrl;
}

// A representative photo for a barber: the featured one first, else the lowest sort_order.
function repPhoto(photos: PhotoLite[]): string | null {
  if (photos.length === 0) return null;
  const sorted = [...photos].sort(
    (a, b) =>
      Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order,
  );
  const first = sorted[0];
  return first ? photoUrl(first.storage_path) : null;
}

export function Barbers() {
  const { user } = useAuthUser();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | Category>("all");

  useEffect(() => {
    document.title = "Barbers — Barberly";
  }, []);

  const { data: barbers, isLoading } = useQuery({
    queryKey: ["browse-barbers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("id,name,intro,address,shop_id,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Barber[];
    },
  });

  const { data: services } = useQuery({
    queryKey: ["browse-service-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("barber_id,category");
      if (error) throw error;
      return data as ServiceLite[];
    },
  });

  const { data: photos } = useQuery({
    queryKey: ["browse-photos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barber_photos")
        .select("barber_id,storage_path,is_featured,sort_order");
      if (error) throw error;
      return data as PhotoLite[];
    },
  });

  // barber_id -> Set(categories offered) and barber_id -> rep photo url
  const categoriesByBarber = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const s of services ?? []) {
      if (!map.has(s.barber_id)) map.set(s.barber_id, new Set());
      map.get(s.barber_id)!.add(s.category);
    }
    return map;
  }, [services]);

  const photoByBarber = useMemo(() => {
    const grouped = new Map<string, PhotoLite[]>();
    for (const p of photos ?? []) {
      if (!grouped.has(p.barber_id)) grouped.set(p.barber_id, []);
      grouped.get(p.barber_id)!.push(p);
    }
    const map = new Map<string, string | null>();
    for (const [id, list] of grouped) map.set(id, repPhoto(list));
    return map;
  }, [photos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (barbers ?? []).filter((b) => {
      const matchesSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        (b.address ?? "").toLowerCase().includes(q) ||
        (b.intro ?? "").toLowerCase().includes(q);
      const matchesCategory =
        category === "all" || categoriesByBarber.get(b.id)?.has(category);
      return matchesSearch && matchesCategory;
    });
  }, [barbers, search, category, categoriesByBarber]);

  return (
    <div className="min-h-screen bg-background">
      <CustomerHeader user={user} />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="font-serif text-4xl font-semibold text-foreground">
          Find your barber
        </h1>
        <p className="mt-2 text-muted-foreground">
          瀏覽所有理髮師,挑一位預約。/ Browse every barber and book a slot.
        </p>

        {/* Search + category filter */}
        <div className="mt-6 flex flex-col gap-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋名稱或地區 / Search name or area"
              className="w-full rounded-full border border-input bg-card py-3 pl-11 pr-4 text-sm outline-hidden focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", ...CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
                  category === c
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="mt-10 text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-border bg-card px-8 py-16 text-center text-muted-foreground">
            找不到符合的理髮師。/ No barbers match your search.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((b) => {
              const img = photoByBarber.get(b.id) ?? null;
              const cats = [...(categoriesByBarber.get(b.id) ?? [])];
              return (
                <Link
                  key={b.id}
                  to={`/barbers/${b.id}`}
                  className="group overflow-hidden rounded-3xl border border-border bg-card shadow-lift transition hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-muted">
                    {img ? (
                      <img
                        src={img}
                        alt={b.name}
                        loading="lazy"
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <Scissors className="size-8" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2 p-5">
                    <h2 className="font-serif text-xl font-semibold text-foreground">
                      {b.name}
                    </h2>
                    {b.intro && (
                      <p className="line-clamp-2 text-sm text-muted-foreground">{b.intro}</p>
                    )}
                    {b.address && (
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{b.address}</span>
                      </p>
                    )}
                    {cats.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {cats.map((c) => (
                          <span
                            key={c}
                            className="rounded-full bg-secondary px-2.5 py-0.5 text-xs capitalize text-secondary-foreground"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
