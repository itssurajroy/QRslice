import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Copy,
  ExternalLink,
  Eye,
  MousePointerClick,
  TrendingUp,
  DollarSign,
  Tag,
  Briefcase,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useDash, useProfile, SAVE_ERROR } from "@/lib/dashboard";
import { getCreatorAnalyticsCounts } from "@/lib/public.functions";
import { getQrAnalytics } from "@/lib/qr.functions";
import { Card } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/AuthShell";
import { isValidEmail } from "@/lib/validation";
import { canUse } from "@/lib/access";
import { checkAccess } from "@/lib/admin";
import { PlanLock } from "@/components/dashboard/PlanLock";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard/media-kit")({
  head: () => panelHead("Media kit", "Manage your QRslice media kit."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: MediaKitEditor,
});

const SOCIAL_NUM = [
  ["instagram_followers", "Instagram followers"],
  ["youtube_subscribers", "YouTube subscribers"],
  ["x_followers", "X followers"],
  ["linkedin_followers", "LinkedIn followers"],
] as const;

const RATE_NUM = [
  ["rate_reel", "Instagram Reel Rate (₹)"],
  ["rate_post", "Instagram Post / Carousel (₹)"],
  ["rate_story", "Instagram Story Rate (₹)"],
  ["rate_video", "YouTube Dedicated Video (₹)"],
] as const;

const TXT = [
  ["niche", "Niche (e.g. Tech, Fitness, Travel)"],
  ["location", "Location / City"],
  ["languages", "Languages"],
  ["past_brands", "Past Brand Collaborations (comma separated)"],
] as const;

type FormFields = Record<string, string> & { contact_email: string };

function MediaKitEditor() {
  const profile = useProfile();
  const access = useQuery({ queryKey: ["account-access"], queryFn: () => checkAccess() });
  const isAdmin = Boolean(access.data?.admin);
  return canUse(profile.plan, "media-kit", isAdmin) ? (
    <PaidMediaKitEditor />
  ) : (
    <PlanLock
      title="Creator Media Kit"
      feature="media-kit"
      description="Showcase verified profile analytics, audience demographics, and an interactive rate card to pitch brand sponsorships."
      requiredPlan="pro"
    />
  );
}

function PaidMediaKitEditor() {
  const profile = useProfile();
  const qc = useQueryClient();
  const { flashSaved } = useDash();

  // Real verified 30-day analytics counts (F5)
  const analyticsCounts = useQuery({
    queryKey: ["creator-counts-mediakit", profile.id],
    queryFn: () => getCreatorAnalyticsCounts({ data: { profileId: profile.id, days: 30 } }),
  });

  const qrStats = useQuery({
    queryKey: ["qr-scans-mediakit", profile.id],
    queryFn: () => getQrAnalytics({ data: { profileId: profile.id, days: 30 } }),
  });

  const views30 = analyticsCounts.data?.views ?? 0;
  const clicks30 = analyticsCounts.data?.clicks ?? 0;
  const ctr30 = views30 > 0 ? ((clicks30 / views30) * 100).toFixed(1) : "0.0";
  const qrScans30 = qrStats.data?.totalScans ?? 0;

  const kit = useQuery({
    queryKey: ["kit", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("media_kits")
        .select("*")
        .eq("profile_id", profile.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [f, setF] = useState<FormFields | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (kit.isSuccess && !f) {
      const k = (kit.data ?? {}) as Record<string, unknown>;
      const init = { contact_email: "" } as FormFields;
      const allKeys = [
        ...SOCIAL_NUM.map(([k]) => k),
        ...RATE_NUM.map(([k]) => k),
        ...TXT.map(([k]) => k),
        "contact_email",
      ];
      for (const key of allKeys) {
        init[key] = k[key] == null ? "" : String(k[key]);
      }
      setF(init);
    }
  }, [kit.isSuccess, kit.data, f]);

  const url =
    typeof window !== "undefined" ? `${window.location.origin}/${profile.username}/media-kit` : "";

  async function save() {
    if (!f) return;
    if (f.contact_email && !isValidEmail(f.contact_email)) {
      setErr("Enter a valid email.");
      return;
    }
    setErr(null);
    setSaving(true);

    const row: Record<string, unknown> = {
      profile_id: profile.id,
      updated_at: new Date().toISOString(),
    };

    for (const [k] of SOCIAL_NUM) row[k] = f[k] ? Number(f[k]) : null;
    for (const [k] of RATE_NUM) row[k] = f[k] ? Number(f[k]) : null;
    for (const [k] of TXT) row[k] = (f[k] ?? "").trim() || null;
    row.contact_email = f.contact_email.trim() || null;

    const { error } = await supabase.from("media_kits").upsert(row as never);
    setSaving(false);

    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }

    await qc.invalidateQueries({ queryKey: ["kit", profile.id] });
    flashSaved();
    toast.success("Media kit saved!");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-foreground">Media Kit</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Share verified 30-day analytics and sponsorship rates with brands and agencies.
        </p>
      </div>

      {/* Top Banner Card */}
      <Card
        title="Live Media Kit"
        desc="A public pitch deck that brands, sponsors, and PR agencies can view. Views and clicks are automatically verified from your real 30-day analytics."
      >
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 font-semibold text-xs"
            onClick={() => {
              navigator.clipboard.writeText(url);
              toast.success("Media kit link copied to clipboard");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy media kit link</span>
          </Button>
          <Button size="sm" asChild className="gap-1.5 font-bold text-xs">
            <a href={`/${profile.username}/media-kit`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View live media kit</span>
            </a>
          </Button>
        </div>
      </Card>

      {/* Verified Real Analytics Stats (F5) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
            <span>Verified 30d Views</span>
            <Eye className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {views30.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Unique page impressions</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
            <span>Verified 30d Clicks</span>
            <MousePointerClick className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {clicks30.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Direct link interactions</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
            <span>Click-Through Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">{ctr30}%</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Audience engagement ratio</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
            <span>Camera QR Scans</span>
            <Sparkles className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {qrScans30.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Offline scan conversions</p>
        </div>
      </div>

      {kit.isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {kit.isError && (
        <Card>
          <p role="alert" className="text-destructive font-semibold text-sm">
            Couldn't load your media kit.
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => kit.refetch()}>
            Try again
          </Button>
        </Card>
      )}

      {f && (
        <div className="space-y-6">
          {/* Section 1: Audience & Demographics */}
          <Card
            title="Audience Reach & Demographics"
            desc="Self-reported follower counts and audience focus displayed on your media kit card."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {SOCIAL_NUM.map(([k, l]) => (
                <Field key={k} label={l} htmlFor={`kit-${k}`}>
                  <Input
                    id={`kit-${k}`}
                    inputMode="numeric"
                    placeholder="e.g. 50000"
                    value={f[k]}
                    onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^0-9]/g, "") })}
                  />
                </Field>
              ))}
              {TXT.map(([k, l]) => (
                <Field key={k} label={l} htmlFor={`kit-${k}`}>
                  <Input
                    id={`kit-${k}`}
                    maxLength={100}
                    value={f[k]}
                    onChange={(e) => setF({ ...f, [k]: e.target.value })}
                  />
                </Field>
              ))}
              <Field label="Contact Email (Work With Me)" htmlFor="kit-contact-email" error={err}>
                <Input
                  id="kit-contact-email"
                  type="email"
                  placeholder="partnerships@yourdomain.com"
                  value={f.contact_email}
                  onChange={(e) => setF({ ...f, contact_email: e.target.value })}
                />
              </Field>
            </div>
          </Card>

          {/* Section 2: Sponsorship Rate Card (F5) */}
          <Card
            title="Sponsorship Rate Card"
            desc="Standard starting rates for brand deliverables. Displayed transparently to potential sponsors."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {RATE_NUM.map(([k, l]) => (
                <Field key={k} label={l} htmlFor={`kit-${k}`}>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-muted-foreground">
                      ₹
                    </span>
                    <Input
                      id={`kit-${k}`}
                      inputMode="numeric"
                      className="pl-7"
                      placeholder="e.g. 15000"
                      value={f[k]}
                      onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^0-9]/g, "") })}
                    />
                  </div>
                </Field>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-xs text-muted-foreground">
                Leave rates empty if you prefer custom quotes upon inquiry.
              </span>
              <Button disabled={saving} onClick={save} className="font-bold">
                {saving ? "Saving..." : "Save Rate Card & Kit"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default MediaKitEditor;
