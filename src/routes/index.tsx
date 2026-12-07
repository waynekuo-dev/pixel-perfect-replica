import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, CalendarCheck, Search, ShieldCheck, Star, Sparkles } from "lucide-react";
import { Wordmark } from "@/components/Wordmark";
import hero1 from "@/assets/hero1.jpg.asset.json";
import hero2 from "@/assets/hero2.jpg.asset.json";
import b1 from "@/assets/b1.jpg.asset.json";
import b2 from "@/assets/b2.jpg.asset.json";
import b3 from "@/assets/b3.jpg.asset.json";
import b4 from "@/assets/b4.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Barberly — Style with Confident Hair" },
      { name: "description", content: "Find a great barber or stylist near you and book a slot in a few taps." },
      { property: "og:title", content: "Barberly — Style with Confident Hair" },
      { property: "og:description", content: "Find a great barber or stylist near you and book a slot in a few taps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SERVICES = ["Cut", "Color", "Perm", "Beard"] as const;
type Service = (typeof SERVICES)[number];

const BARBERS: { name: string; shop: string; img: string; services: Service[]; rating: number; reviews: number; from: number }[] = [
  { name: "Marcus Lee", shop: "Oak & Blade · Da'an", img: b1.url, services: ["Cut", "Beard"], rating: 4.9, reviews: 312, from: 28 },
  { name: "Sophie Lin", shop: "Atelier Nº7 · Xinyi", img: b2.url, services: ["Cut", "Color", "Perm"], rating: 4.8, reviews: 254, from: 35 },
  { name: "Kenji Wu", shop: "Steel Comb · Zhongshan", img: b3.url, services: ["Cut", "Beard", "Perm"], rating: 4.9, reviews: 198, from: 30 },
  { name: "Ava Chen", shop: "Hue Studio · Songshan", img: b4.url, services: ["Color", "Perm"], rating: 4.7, reviews: 176, from: 45 },
];

const LOGOS = ["MAISON", "Oak & Blade", "ATELIER Nº7", "Steel Comb", "HUE", "Lumière"];

const FEATURES = [
  { icon: BadgeCheck, label: "Verified Barbers" },
  { icon: CalendarCheck, label: "Instant Booking" },
  { icon: ShieldCheck, label: "Secure Payment" },
  { icon: Star, label: "Top-Rated Styles" },
];

function SearchField({ large = false }: { large?: boolean }) {
  return (
    <label className={`flex items-center gap-3 rounded-full border border-border bg-card ${large ? "px-6 py-4 shadow-lift" : "px-4 py-2"}`}>
      <Search className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">Search</span>
      <input
        type="search"
        placeholder="Find your stylist or search a style"
        className="w-full min-w-0 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
      />
    </label>
  );
}

function Index() {
  const [chip, setChip] = useState<"All" | Service>("All");
  const shown = chip === "All" ? BARBERS : BARBERS.filter((b) => b.services.includes(chip));

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-5">
        <Wordmark />
        <div className="ml-auto hidden w-full max-w-sm md:block">
          <SearchField />
        </div>
        <Link to="/login" className="ml-auto shrink-0 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 md:ml-0">
          Login
        </Link>
      </header>

      <section className="mx-auto max-w-7xl px-6 pb-16 pt-6">
        <div className="relative grid items-center gap-6 rounded-[2rem] bg-cream px-6 py-12 md:grid-cols-[1fr_1.3fr_1fr] md:px-10">
          <img src={hero1.url} alt="Man with a fresh textured crop" fetchPriority="high" width={1104} height={1472} className="hidden aspect-[3/4] w-full rounded-3xl object-cover md:block animate-fade-up" />
          <div className="text-center animate-fade-up [animation-delay:120ms]">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">New Look</p>
            <h1 className="mt-4 font-serif text-5xl font-semibold leading-[1.05] text-foreground md:text-7xl">
              Style with Confident Hair
            </h1>
            <div className="mx-auto mt-8 max-w-md">
              <SearchField large />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {(["All", ...SERVICES] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChip(c)}
                  aria-pressed={chip === c}
                  className={`rounded-full px-4 py-1.5 text-sm transition ${chip === c ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-accent"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <img src={hero2.url} alt="Woman with glossy caramel waves" fetchPriority="high" width={1104} height={1472} className="hidden aspect-[3/4] w-full rounded-3xl object-cover md:block animate-fade-up [animation-delay:240ms]" />
        </div>
      </section>

      <section aria-label="Partner salons" className="border-y border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-4 px-6 py-8">
          {LOGOS.map((l) => (
            <span key={l} className="font-serif text-xl font-semibold tracking-wide text-muted-foreground">{l}</span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="text-center font-serif text-4xl font-semibold text-foreground md:text-5xl">Best booking experience</h2>
        <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-4">
          {FEATURES.map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-4 rounded-3xl bg-muted px-4 py-8 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-card">
                <Icon className="size-6 text-foreground" />
              </span>
              <span className="font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <h2 className="font-serif text-4xl font-semibold text-foreground md:text-5xl">Popular</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((b) => (
            <a key={b.name} href="#" onClick={(e) => e.preventDefault()} className="group block overflow-hidden rounded-3xl border border-border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <div className="relative">
                <img src={b.img} alt={`Portrait of ${b.name}`} loading="lazy" width={1152} height={1440} className="aspect-[4/5] w-full object-cover" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-xs font-medium text-foreground">
                  <Sparkles className="size-3" /> Popular
                </span>
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-foreground">{b.name}</h3>
                  <p className="text-sm text-muted-foreground">{b.shop}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {b.services.map((s) => (
                    <span key={s} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{s}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-foreground">
                    <Star className="size-4 fill-star text-star" /> {b.rating} <span className="text-muted-foreground">({b.reviews})</span>
                  </span>
                  <span className="font-medium text-foreground">from ${b.from}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">© 2026 Barberly</footer>
    </div>
  );
}
