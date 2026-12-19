import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useDash, useProfile, SAVE_ERROR } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Field } from "@/components/AuthShell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AvailabilityText } from "@/components/dashboard/ClaimUsername";
import { useUsernameAvailability } from "@/components/dashboard/useUsernameAvailability";
import { THEMES, isPaid } from "@/lib/plans";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { isSafeUrl, isValidUpiId, PUBLIC_HOST } from "@/lib/validation";
import { uploadImage } from "@/lib/upload";
import type { Profile } from "@/lib/types";
import { allowedTheme } from "@/lib/access";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  head: () => panelHead("Profile editor", "Manage your QRslice profile editor."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-44 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: ProfileEditor,
});

type Form = Pick<
  Profile,
  | "display_name"
  | "bio"
  | "upi_id"
  | "instagram"
  | "youtube"
  | "x_url"
  | "linkedin"
  | "theme"
  | "background"
  | "avatar_url"
>;

function validate(f: Form): Record<string, string> {
  const e: Record<string, string> = {};
  if (f.display_name.length > 50) e.display_name = "Max 50 characters.";
  if (f.bio.length > 160) e.bio = "Max 160 characters.";
  if (f.upi_id && !isValidUpiId(f.upi_id)) e.upi_id = "Use a UPI ID like name@bank.";
  for (const k of ["instagram", "youtube", "x_url", "linkedin"] as const) {
    if (f[k] && !isSafeUrl(f[k])) e[k] = "Use a full https:// link.";
  }
  if (f.avatar_url && !isSafeUrl(f.avatar_url)) e.avatar_url = "Use a valid avatar URL.";
  if (f.background && !/^#[0-9a-fA-F]{6}$/.test(f.background))
    e.background = "Use a hex colour like #F6F3FF.";
  return e;
}

function ProfileEditor() {
  const profile = useProfile();
  const qc = useQueryClient();
  const { flashSaved, setDraft } = useDash();
  const [form, setForm] = useState<Form>(() => ({
    display_name: profile.display_name,
    bio: profile.bio,
    upi_id: profile.upi_id ?? "",
    instagram: profile.instagram ?? "",
    youtube: profile.youtube ?? "",
    x_url: profile.x_url ?? "",
    linkedin: profile.linkedin ?? "",
    theme: allowedTheme(profile.plan, profile.theme),
    background: isPaid(profile.plan) ? (profile.background ?? "") : "",
    avatar_url: profile.avatar_url,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const first = useRef(true);
  const paid = isPaid(profile.plan);

  useEffect(() => () => setDraft(null), [setDraft]);

  const saveProfileData = async (data: Form) => {
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: data.display_name.trim(),
        bio: data.bio,
        upi_id: data.upi_id?.trim() || null,
        instagram: data.instagram || null,
        youtube: data.youtube || null,
        x_url: data.x_url || null,
        linkedin: data.linkedin || null,
        theme: data.theme,
        background: paid ? data.background || null : profile.background,
        avatar_url: data.avatar_url,
      })
      .eq("id", profile.id);
    if (error) {
      toast.error(error.message || SAVE_ERROR);
      return false;
    }
    await qc.invalidateQueries({ queryKey: ["my-profile"] });
    flashSaved();
    return true;
  };

  useEffect(() => {
    setDraft(form);
    if (first.current) {
      first.current = false;
      return;
    }
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) return;
    const t = setTimeout(() => {
      saveProfileData(form);
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  async function handleManualSave() {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please fix the validation errors before saving.");
      return;
    }
    setSavingProfile(true);
    const ok = await saveProfileData(form);
    setSavingProfile(false);
    if (ok) {
      toast.success("Profile saved!");
    }
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-foreground">Profile Editor</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Customize your public handle, bio, theme, payments, and SEO sharing preview.
        </p>
      </div>
      <UsernameCard profile={profile} />
      <Card
        title="Edit profile"
        action={
          <Button
            size="sm"
            onClick={handleManualSave}
            disabled={savingProfile}
            className="gap-1.5 text-xs font-bold"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            {form.avatar_url ? (
              <img src={form.avatar_url} alt="" className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lavender text-2xl font-bold text-violet-ink">
                {(form.display_name || profile.username).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1">
              <label className="inline-flex cursor-pointer items-center rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-pale">
                {uploading ? "Uploading..." : "Upload photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setUploading(true);
                    try {
                      const url = await uploadImage(f, "avatars", 512);
                      set("avatar_url", url);
                      toast.success("Avatar uploaded!");
                    } catch (err) {
                      toast.error((err as Error).message || "Failed to upload avatar image.");
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              {form.avatar_url && (
                <button
                  type="button"
                  className="ml-2 text-sm text-destructive hover:underline"
                  onClick={() => {
                    set("avatar_url", null);
                    toast.success("Avatar removed.");
                  }}
                >
                  Remove
                </button>
              )}
              <p className="text-xs text-muted-foreground">JPG, PNG or WEBP. Max 2 MB.</p>
            </div>
          </div>
          <Field label="Display name" htmlFor="dn" error={errors.display_name}>
            <Input
              id="dn"
              maxLength={50}
              value={form.display_name}
              onChange={(e) => set("display_name", e.target.value)}
            />
          </Field>
          <Field label="Bio" htmlFor="bio" error={errors.bio} help={`${form.bio.length}/160`}>
            <Textarea
              id="bio"
              maxLength={160}
              rows={3}
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card title="Theme">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((t) => {
            const locked = t.pro && !paid;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => (locked ? setCheckoutOpen(true) : set("theme", t.id))}
                className={`rounded-xl border-2 p-2 text-left ${form.theme === t.id ? "border-primary" : "border-border"}`}
              >
                <div
                  className={`theme-${t.id} flex h-16 flex-col items-center justify-center gap-1 rounded-lg bg-page`}
                >
                  <div className="h-2 w-10 rounded-full bg-page-btn" />
                  <div className="h-2 w-10 rounded-full bg-page-btn" />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm font-semibold">
                  {t.name}
                  {locked && (
                    <span className="flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      <span className="label-tiny rounded-full bg-violet-ink px-2 py-0.5 text-[10px] text-primary-foreground">
                        Pro
                      </span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <Field label="Custom background colour" htmlFor="bg" error={errors.background}>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="bg"
                placeholder="#F6F3FF"
                disabled={!paid}
                value={form.background ?? ""}
                onChange={(e) => set("background", e.target.value)}
                className="max-w-40"
              />
              {!paid && (
                <>
                  <ProBadge />
                  <Button size="sm" variant="outline" onClick={() => setCheckoutOpen(true)}>
                    Upgrade
                  </Button>
                </>
              )}
            </div>
          </Field>
        </div>
      </Card>

      <Card
        title="Payments"
        desc="Visitors pay you directly. 0% platform fee."
        action={
          <Button
            size="sm"
            onClick={handleManualSave}
            disabled={savingProfile}
            className="gap-1.5 text-xs font-bold"
          >
            {savingProfile ? "Saving..." : "Save Payments"}
          </Button>
        }
      >
        <Field label="UPI ID" htmlFor="upi" error={errors.upi_id} help="Example: yourname@okaxis">
          <Input
            id="upi"
            value={form.upi_id ?? ""}
            onChange={(e) => set("upi_id", e.target.value)}
          />
        </Field>
      </Card>

      <Card
        title="Social links"
        action={
          <Button
            size="sm"
            onClick={handleManualSave}
            disabled={savingProfile}
            className="gap-1.5 text-xs font-bold"
          >
            {savingProfile ? "Saving..." : "Save Socials"}
          </Button>
        }
      >
        <div className="space-y-4">
          {(
            [
              ["instagram", "Instagram"],
              ["youtube", "YouTube"],
              ["x_url", "X"],
              ["linkedin", "LinkedIn"],
            ] as const
          ).map(([k, l]) => (
            <Field key={k} label={l} htmlFor={k} error={errors[k]}>
              <Input
                id={k}
                placeholder="https://"
                value={form[k] ?? ""}
                onChange={(e) => set(k, e.target.value)}
              />
            </Field>
          ))}
        </div>
      </Card>

      <SeoCard profile={profile} />

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan="pro"
        profileId={profile.id}
      />
    </div>
  );
}

function SeoCard({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const { flashSaved } = useDash();
  const defaultTitle = `${profile.display_name || profile.username} | QRslice`;
  const defaultDesc = profile.bio || "Link-in-bio page on QRslice";

  const [title, setTitle] = useState(defaultTitle);
  const [desc, setDesc] = useState(defaultDesc);
  const [ogImage, setOgImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const { data: seoBlock } = useQuery({
    queryKey: ["seo-block", profile.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("blocks")
        .select("*")
        .eq("profile_id", profile.id)
        .eq("type", "seo")
        .maybeSingle();
      return data;
    },
  });

  useEffect(() => {
    if (seoBlock && !initialized) {
      const d = (seoBlock.data as unknown as Record<string, string | null>) || {};
      if (d.meta_title) setTitle(d.meta_title);
      if (d.meta_description) setDesc(d.meta_description);
      if (d.og_image_url) setOgImage(d.og_image_url);
      setInitialized(true);
    }
  }, [seoBlock, initialized]);

  async function saveSeo(t = title, d = desc, img = ogImage) {
    setSaving(true);
    const payload = {
      meta_title: t.trim() || null,
      meta_description: d.trim() || null,
      og_image_url: img || null,
    };

    let error;
    if (seoBlock) {
      ({ error } = await supabase
        .from("blocks")
        .update({ data: payload as never })
        .eq("id", seoBlock.id));
    } else {
      ({ error } = await supabase.from("blocks").insert({
        profile_id: profile.id,
        type: "seo",
        position: 9999,
        active: true,
        data: payload as never,
      }));
    }

    setSaving(false);
    if (error) {
      toast.error(error.message || SAVE_ERROR);
    } else {
      await qc.invalidateQueries({ queryKey: ["seo-block", profile.id] });
      flashSaved();
      toast.success("SEO settings saved!");
    }
  }

  const previewTitle = title.trim() || defaultTitle;
  const previewDesc = desc.trim() || defaultDesc;

  return (
    <Card
      title="SEO & social sharing"
      desc="Customize how your link appears when shared on WhatsApp, Twitter, LinkedIn, and Google Search."
      action={
        <Button
          size="sm"
          disabled={saving || uploading}
          onClick={() => saveSeo(title, desc, ogImage)}
          className="gap-1.5 text-xs font-bold"
        >
          {saving ? "Saving..." : "Save SEO"}
        </Button>
      }
    >
      <div className="space-y-4">
        <Field
          label="Page Title (Meta Title)"
          htmlFor="seo-title"
          help={`${title.length}/60 characters`}
        >
          <Input
            id="seo-title"
            maxLength={60}
            placeholder={`${profile.display_name || profile.username} | QRslice`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => saveSeo(title, desc, ogImage)}
          />
        </Field>

        <Field
          label="Description (Meta Description)"
          htmlFor="seo-desc"
          help={`${desc.length}/160 characters`}
        >
          <Textarea
            id="seo-desc"
            maxLength={160}
            placeholder={
              profile.bio || "All my official links, social media, and projects in one place."
            }
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={() => saveSeo(title, desc, ogImage)}
            className="h-20"
          />
        </Field>

        <Field
          label="Social Share Image (OG Image)"
          htmlFor="seo-og-image"
          help="1200x630px recommended (1.91:1 ratio). JPG, PNG or WEBP. Max 2 MB."
        >
          <div className="space-y-3">
            {ogImage && (
              <div className="relative w-full max-w-sm overflow-hidden rounded-xl border border-border">
                <img
                  src={ogImage}
                  alt="Social Preview"
                  className="aspect-[1.91/1] w-full object-cover"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2 text-xs h-7"
                  onClick={async () => {
                    setOgImage(null);
                    await saveSeo(title, desc, null);
                  }}
                >
                  Remove
                </Button>
              </div>
            )}
            <input
              id="seo-og-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const url = await uploadImage(f, "products", 1200);
                  setOgImage(url);
                  await saveSeo(title, desc, url);
                  toast.success("Share image updated.");
                } catch (ex) {
                  toast.error((ex as Error).message || "Failed to upload image.");
                } finally {
                  setUploading(false);
                }
              }}
              className="text-sm"
            />
          </div>
        </Field>

        {/* Live Search & Social Share Card Preview */}
        <div className="pt-2">
          <p className="text-xs font-bold text-foreground mb-2">Live Preview (Search & Social)</p>
          <div className="rounded-xl border border-border/80 bg-pale/40 p-4 space-y-3">
            {/* Google snippet preview */}
            <div className="rounded-lg bg-background p-3 border border-border text-left shadow-sm">
              <span className="text-[11px] text-muted-foreground block truncate">
                https://{PUBLIC_HOST}/{profile.username}
              </span>
              <p className="text-sm font-semibold text-[#1a0dab] dark:text-[#8ab4f8] truncate mt-0.5">
                {previewTitle}
              </p>
              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{previewDesc}</p>
            </div>

            {/* Social card preview */}
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm max-w-sm">
              <div className="aspect-[1.91/1] w-full bg-lavender flex items-center justify-center overflow-hidden">
                {ogImage ? (
                  <img src={ogImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-sm font-bold text-violet-ink">
                      qrslice.com/{profile.username}
                    </span>
                    <span className="text-[11px] text-primary mt-1 font-semibold">
                      One link. Everything you are.
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3 bg-background border-t border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                  {PUBLIC_HOST}
                </span>
                <p className="text-xs font-bold text-foreground truncate mt-0.5">{previewTitle}</p>
                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                  {previewDesc}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            size="sm"
            disabled={saving || uploading}
            onClick={() => saveSeo(title, desc, ogImage)}
          >
            {saving ? "Saving..." : "Save SEO settings"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function UsernameCard({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const { flashSaved } = useDash();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(profile.username);
  const [confirm, setConfirm] = useState(false);
  const { state, msg } = useUsernameAvailability(value, profile.username);
  async function save() {
    const { error } = await supabase
      .from("profiles")
      .update({ username: value })
      .eq("id", profile.id);
    setConfirm(false);
    if (error) {
      toast.error(
        error.code === "23505"
          ? "That username is taken."
          : error.message.includes("reserved")
            ? "This username is reserved"
            : SAVE_ERROR,
      );
      return;
    }
    await qc.invalidateQueries({ queryKey: ["my-profile"] });
    setEditing(false);
    flashSaved();
  }
  return (
    <Card
      title="Your link"
      action={
        !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Change
          </Button>
        )
      }
    >
      {!editing ? (
        <p className="font-semibold text-violet-ink">
          {PUBLIC_HOST}/{profile.username}
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center rounded-xl border border-input focus-within:ring-2 focus-within:ring-ring">
            <span className="pl-3 text-muted-foreground">{PUBLIC_HOST}/</span>
            <input
              aria-label="Username"
              value={value}
              maxLength={30}
              onChange={(e) => setValue(e.target.value.toLowerCase().replace(/\s/g, ""))}
              className="h-11 min-w-0 flex-1 bg-transparent pr-3 outline-none"
            />
          </div>
          <AvailabilityText state={state} msg={msg} />
          <p className="text-sm text-muted-foreground">
            3-30 characters, lowercase letters, numbers, underscore only.
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={state !== "available" || value === profile.username}
              onClick={() => setConfirm(true)}
            >
              Save username
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditing(false);
                setValue(profile.username);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change your username?</AlertDialogTitle>
            <AlertDialogDescription>
              Your old link will stop working. Printed QR codes will point to the old link.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={save}>Change username</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
