import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle, Star, Trash2, Plus, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ShopHeader } from "@/components/ShopHeader";
import { useProfile, isOnboardingComplete } from "@/hooks/useProfile";
import type { ShopOutletContext } from "@/auth/RequireShop";
import type { Tables } from "@/integrations/supabase/types";

type Barber = Tables<"barbers">;
type Photo = Tables<"barber_photos">;

type DraftRef = { id: string; name: string };
type DraftCaption = { photo_id: string; caption: string; refs: DraftRef[] };
type Draft = {
  intro: string;
  photo_captions: DraftCaption[];
  refs: { id: string; name: string; similarity: number }[];
};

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

// The /api/ai/autofill function returns friendly messages; map by status so the shop
// sees something actionable (same status codes the function uses).
function autofillErrorMessage(status: number, serverMsg?: string) {
  if (status === 401) return "請先重新登入再試一次。";
  if (status === 403) return "這不是你的理髮師。";
  if (status === 400) return serverMsg || "請先勾選要讓 AI 撰寫的照片。";
  return "AI 服務暫時無法使用，請稍後再試。";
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

  // AI selection lives here so the per-photo checkboxes, 全部選取 and the
  // 「AI 自動填寫」button share one state. It is screen-only (never written to the DB)
  // and holds photo ids; deleted-photo ids are ignored when we read the live photo list.
  const [aiSelected, setAiSelected] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Draft | null>(null);

  // Same query key as PhotoUploader → shared react-query cache, no extra fetch.
  const { data: photos } = useQuery({
    queryKey: ["photos", barber.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barber_photos")
        .select("*")
        .eq("barber_id", barber.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Photo[];
    },
  });

  const photoList = photos ?? [];
  const photoIdList = photoList.map((p) => p.id);
  const selectedIds = photoIdList.filter((id) => aiSelected.has(id));
  const allSelected = photoIdList.length > 0 && selectedIds.length === photoIdList.length;

  const toggleAi = (id: string) =>
    setAiSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const selectAll = () => setAiSelected(new Set(photoIdList));
  const clearAll = () => setAiSelected(new Set());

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

  // Call the server-only RAG function with the shop's access token. It returns a DRAFT;
  // nothing is written until the shop presses 套用 in the dialog.
  const runAutofill = useMutation({
    mutationFn: async () => {
      const ids = photoIdList.filter((id) => aiSelected.has(id));
      if (ids.length === 0) throw new Error("請先勾選要讓 AI 撰寫的照片。");
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) throw new Error("請先重新登入再試一次。");
      const resp = await fetch("/api/ai/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ barber_id: barber.id, photo_ids: ids }),
      });
      const json = (await resp.json()) as Draft & { error?: string };
      if (!resp.ok) throw new Error(autofillErrorMessage(resp.status, json.error));
      return json as Draft;
    },
    onSuccess: (d) => setDraft(d),
    onError: (e) => toast.error(errMsg(e, "AI 服務暫時無法使用，請稍後再試。")),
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

      <PhotoUploader
        barberId={barber.id}
        aiSelected={aiSelected}
        onToggleAi={toggleAi}
        onSelectAll={selectAll}
        onClearAll={clearAll}
        allSelected={allSelected}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-border p-3">
        <button
          type="button"
          className={btnPrimary}
          disabled={selectedIds.length === 0 || runAutofill.isPending}
          onClick={() => runAutofill.mutate()}
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-4" />
            {runAutofill.isPending ? "AI 撰寫中…" : "AI 自動填寫"}
          </span>
        </button>
        <span className="text-xs text-muted-foreground">
          {photoIdList.length === 0
            ? "先上傳作品照,AI 才能幫你寫"
            : selectedIds.length === 0
              ? "勾選照片的「AI」,再按『AI 自動填寫』"
              : `AI 會為勾選的 ${selectedIds.length} 張照片撰寫說明`}
        </span>
      </div>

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

      {draft && (
        <AutofillDialog
          draft={draft}
          photos={photoList}
          barberId={barber.id}
          userId={userId}
          onApplied={(savedIntro) => setIntro(savedIntro)}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );
}

function AutofillDialog({
  draft,
  photos,
  barberId,
  userId,
  onApplied,
  onClose,
}: {
  draft: Draft;
  photos: Photo[];
  barberId: string;
  userId: string;
  onApplied: (intro: string) => void;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [introText, setIntroText] = useState(draft.intro);
  const [captions, setCaptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(draft.photo_captions.map((c) => [c.photo_id, c.caption])),
  );
  const photoById = new Map(photos.map((p) => [p.id, p]));

  // 套用: write the (possibly edited) draft through the shop's OWN session, so M1.1's
  // RLS (shops_update_own on barbers, photos_write_own on barber_photos) authorizes it.
  const apply = useMutation({
    mutationFn: async () => {
      const { error: introError } = await supabase
        .from("barbers")
        .update({ intro: introText.trim() || null })
        .eq("id", barberId);
      if (introError) throw introError;
      for (const c of draft.photo_captions) {
        const text = (captions[c.photo_id] ?? "").trim();
        const { error } = await supabase
          .from("barber_photos")
          .update({ caption: text || null })
          .eq("id", c.photo_id);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["barbers", userId] });
      await qc.invalidateQueries({ queryKey: ["photos", barberId] });
      onApplied(introText.trim());
      toast.success("已套用");
      onClose();
    },
    onError: (e) => toast.error(errMsg(e, "Could not apply the draft.")),
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-serif text-2xl font-semibold text-foreground">AI 自動填寫草稿</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          AI 幫你寫好了,確認或修改後按「套用」才會存檔。
        </p>

        <div className="mt-5 space-y-1.5">
          <span className={labelText}>自我介紹 Intro</span>
          <textarea
            className={`${input} min-h-28`}
            value={introText}
            onChange={(e) => setIntroText(e.target.value)}
          />
        </div>

        {draft.photo_captions.length > 0 && (
          <div className="mt-5 space-y-3">
            <span className={labelText}>作品照說明 Photo captions</span>
            {draft.photo_captions.map((c) => {
              const p = photoById.get(c.photo_id);
              return (
                <div key={c.photo_id} className="flex gap-3">
                  {p && (
                    <img
                      src={photoUrl(p.storage_path)}
                      alt=""
                      className="size-20 shrink-0 rounded-xl border border-border object-cover"
                    />
                  )}
                  <div className="flex-1 space-y-1.5">
                    <input
                      className={input}
                      value={captions[c.photo_id] ?? ""}
                      onChange={(e) =>
                        setCaptions((prev) => ({ ...prev, [c.photo_id]: e.target.value }))
                      }
                    />
                    {c.refs.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">參考：</span>
                        {c.refs.map((r) => (
                          <span
                            key={r.id}
                            className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground"
                          >
                            {r.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {draft.refs.length > 0 && (
          <p className="mt-5 text-xs text-muted-foreground">
            AI 參考了這些髮型範本:{draft.refs.map((r) => r.name).join("、")}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            className={btnGhost}
            onClick={onClose}
            disabled={apply.isPending}
          >
            取消
          </button>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => apply.mutate()}
            disabled={apply.isPending}
          >
            {apply.isPending ? "套用中…" : "套用"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoUploader({
  barberId,
  aiSelected,
  onToggleAi,
  onSelectAll,
  onClearAll,
  allSelected,
}: {
  barberId: string;
  aiSelected: Set<string>;
  onToggleAi: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  allSelected: boolean;
}) {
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

  const hasPhotos = !!photos && photos.length > 0;

  return (
    <div className="rounded-2xl border border-border bg-muted/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={labelText}>作品照 Sample hairstyle photos</span>
        <div className="flex items-center gap-2">
          {hasPhotos && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => (allSelected ? onClearAll() : onSelectAll())}
            >
              {allSelected ? "取消全選 / Clear" : "全部選取 / Select all"}
            </button>
          )}
          <label className={`${btnGhost} cursor-pointer`}>
            {uploading ? "Uploading…" : "+ 上傳 / Upload"}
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
      </div>

      {hasPhotos ? (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p) => {
            const picked = aiSelected.has(p.id);
            return (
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
                  title={picked ? "AI 會寫這張 (取消勾選)" : "讓 AI 寫這張"}
                  aria-pressed={picked}
                  onClick={() => onToggleAi(p.id)}
                  className={`absolute left-11 top-2 inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition ${
                    picked
                      ? "bg-primary text-primary-foreground"
                      : "bg-card/90 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {picked && <Check className="size-3" />} AI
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
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          上傳這位理髮師的過去作品 / upload this barber&apos;s past work.
        </p>
      )}
    </div>
  );
}
