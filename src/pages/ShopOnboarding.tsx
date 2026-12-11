import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle, Star, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ShopHeader } from "@/components/ShopHeader";
import { useProfile, isOnboardingComplete } from "@/hooks/useProfile";
import type { ShopOutletContext } from "@/auth/RequireShop";
import type { Tables } from "@/integrations/supabase/types";

type Barber = Tables<"barbers">;
type Photo = Tables<"barber_photos">;

const input =
  "w-full rounded-xl border border-input bg-card px-4 py-2.5 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring";
const btnPrimary =
  "rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60";
const btnGhost =
  "rounded-full border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent disabled:opacity-60";
const card = "rounded-3xl border border-border bg-card p-6";
const label = "block space-y-1.5";
const labelText = "text-sm font-medium text-foreground";

function errMsg(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

function photoUrl(path: string) {
  return supabase.storage.from("barber-photos").getPublicUrl(path).data.publicUrl;
}

export function ShopOnboarding() {
  const { user } = useOutletContext<ShopOutletContext>();
  const { data: profile } = useProfile();

  useEffect(() => {
    document.title = "Shop onboarding — Barberly";
  }, []);

  const complete = isOnboardingComplete(profile);

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader email={user.email} />
      <main className="mx-auto max-w-4xl space-y-8 px-6 py-10">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-foreground">
            Shop onboarding
          </h1>
          <p className="mt-2 text-muted-foreground">
            填好店名與撥款帳號、建立你的理髮師、上傳作品照。
          </p>
          <div
            className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm ${
              complete
                ? "bg-accent text-accent-foreground"
                : "border border-border text-muted-foreground"
            }`}
          >
            {complete ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <AlertCircle className="size-4" />
            )}
            {complete
              ? "Shop onboarding complete"
              : "Shop name + bank details required to finish"}
          </div>
        </div>

        <PayoutSettings userId={user.id} />
        <BarbersManager userId={user.id} />
      </main>
    </div>
  );
}

function PayoutSettings({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const [displayName, setDisplayName] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankNumber, setBankNumber] = useState("");
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (profile && !seeded) {
      setDisplayName(profile.display_name ?? "");
      setBankName(profile.bank_account_name ?? "");
      setBankNumber(profile.bank_account_number ?? "");
      setSeeded(true);
    }
  }, [profile, seeded]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          bank_account_name: bankName.trim(),
          bank_account_number: bankNumber.trim(),
        })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Payout settings saved.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not save payout settings.")),
  });

  const valid =
    displayName.trim() !== "" && bankName.trim() !== "" && bankNumber.trim() !== "";

  return (
    <section className={card}>
      <h2 className="font-serif text-2xl font-semibold text-foreground">
        Payout settings
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        店家層級,全部理髮師共用。先用測試資料即可。
      </p>
      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) save.mutate();
        }}
      >
        <label className={label}>
          <span className={labelText}>店名 Shop name *</span>
          <input
            className={input}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Downtown Cuts"
          />
          <span className="text-xs text-muted-foreground">
            你的理髮店名稱,會顯示在撥款紀錄上 / your shop&apos;s name, shown on payout
            records
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            <span className={labelText}>匯款戶名 Account name *</span>
            <input
              className={input}
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </label>
          <label className={label}>
            <span className={labelText}>匯款帳號 Account number *</span>
            <input
              className={input}
              required
              value={bankNumber}
              onChange={(e) => setBankNumber(e.target.value)}
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          你的理髮店收款的銀行帳戶 / the bank account where your shop gets paid.
        </p>
        <button type="submit" className={btnPrimary} disabled={!valid || save.isPending}>
          {save.isPending ? "Saving…" : "Save payout settings"}
        </button>
      </form>
    </section>
  );
}

function BarbersManager({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");

  const { data: barbers, isLoading } = useQuery({
    queryKey: ["barbers", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("*")
        .eq("shop_id", userId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Barber[];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("barbers")
        .insert({ shop_id: userId, name: newName.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      setNewName("");
      await qc.invalidateQueries({ queryKey: ["barbers", userId] });
      toast.success("Barber added.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not add barber.")),
  });

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-foreground">My barbers</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          一間店可以有多位理髮師。/ One shop can run many barbers.
        </p>
      </div>

      <form
        className={`${card} flex flex-wrap items-end gap-3`}
        onSubmit={(e) => {
          e.preventDefault();
          if (newName.trim()) add.mutate();
        }}
      >
        <label className={`${label} flex-1 min-w-[12rem]`}>
          <span className={labelText}>新增一位理髮師 Add a barber</span>
          <input
            className={input}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Barber name"
          />
        </label>
        <button
          type="submit"
          className={btnPrimary}
          disabled={!newName.trim() || add.isPending}
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="size-4" /> Add
          </span>
        </button>
      </form>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {barbers && barbers.length === 0 && (
        <p className="text-sm text-muted-foreground">
          還沒有理髮師 — 先新增一位。/ No barbers yet — add one above.
        </p>
      )}
      {barbers?.map((b) => (
        <BarberCard key={b.id} barber={b} userId={userId} />
      ))}
    </section>
  );
}

function BarberCard({ barber, userId }: { barber: Barber; userId: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState(barber.name);
  const [intro, setIntro] = useState(barber.intro ?? "");
  const [address, setAddress] = useState(barber.address ?? "");

  const update = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("barbers")
        .update({ name: name.trim(), intro: intro.trim() || null, address: address.trim() || null })
        .eq("id", barber.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["barbers", userId] });
      toast.success("Barber saved.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not save barber.")),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("barbers").delete().eq("id", barber.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["barbers", userId] });
      toast.success("Barber removed.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not remove barber.")),
  });

  return (
    <div className={`${card} space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          <span className={labelText}>名稱 Name *</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={label}>
          <span className={labelText}>地址 Address</span>
          <input
            className={input}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
      </div>
      <label className={label}>
        <span className={labelText}>簡介 Intro</span>
        <textarea
          className={`${input} min-h-20`}
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder="簡短介紹一下這位理髮師 / a short bio"
        />
      </label>

      <PhotoUploader barberId={barber.id} />

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={!name.trim() || update.isPending}
          onClick={() => update.mutate()}
        >
          {update.isPending ? "Saving…" : "Save barber"}
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition hover:text-foreground"
          disabled={remove.isPending}
          onClick={() => {
            if (confirm(`Delete ${barber.name}? This also removes their services, slots and photos.`))
              remove.mutate();
          }}
        >
          <Trash2 className="size-4" /> Delete
        </button>
      </div>
    </div>
  );
}

function PhotoUploader({ barberId }: { barberId: string }) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data: photos } = useQuery({
    queryKey: ["photos", barberId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barber_photos")
        .select("*")
        .eq("barber_id", barberId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Photo[];
    },
  });

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${barberId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("barber-photos")
          .upload(path, file, { contentType: file.type || undefined });
        if (upErr) throw upErr;
        const { error: rowErr } = await supabase
          .from("barber_photos")
          .insert({ barber_id: barberId, storage_path: path });
        if (rowErr) throw rowErr;
      }
      await qc.invalidateQueries({ queryKey: ["photos", barberId] });
      toast.success("Photo uploaded.");
    } catch (e) {
      toast.error(errMsg(e, "Upload failed."));
    } finally {
      setUploading(false);
    }
  }

  const toggleFeatured = useMutation({
    mutationFn: async (p: Photo) => {
      const { error } = await supabase
        .from("barber_photos")
        .update({ is_featured: !p.is_featured })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: async () => qc.invalidateQueries({ queryKey: ["photos", barberId] }),
    onError: (e) => toast.error(errMsg(e, "Could not update photo.")),
  });

  const removePhoto = useMutation({
    mutationFn: async (p: Photo) => {
      const { error: sErr } = await supabase.storage
        .from("barber-photos")
        .remove([p.storage_path]);
      if (sErr) throw sErr;
      const { error } = await supabase.from("barber_photos").delete().eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["photos", barberId] });
      toast.success("Photo removed.");
    },
    onError: (e) => toast.error(errMsg(e, "Could not remove photo.")),
  });

  return (
    <div className="rounded-2xl border border-border bg-muted/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={labelText}>作品照 Sample hairstyle photos</span>
        <label className={`${btnGhost} cursor-pointer`}>
          {uploading ? "Uploading…" : "Upload photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => onFiles(e.target.files)}
          />
        </label>
      </div>

      {photos && photos.length > 0 ? (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p) => (
            <div
              key={p.id}
              className="group relative overflow-hidden rounded-xl border border-border"
            >
              <img
                src={photoUrl(p.storage_path)}
                alt={p.caption ?? "barber work"}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              <button
                type="button"
                title={p.is_featured ? "Featured" : "Mark featured"}
                onClick={() => toggleFeatured.mutate(p)}
                className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-card/90"
              >
                <Star
                  className={`size-3.5 ${p.is_featured ? "fill-star text-star" : "text-muted-foreground"}`}
                />
              </button>
              <button
                type="button"
                title="Delete photo"
                onClick={() => removePhoto.mutate(p)}
                className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-card/90 text-muted-foreground opacity-0 transition group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          上傳這位理髮師的過去作品 / upload this barber&apos;s past work.
        </p>
      )}
    </div>
  );
}
