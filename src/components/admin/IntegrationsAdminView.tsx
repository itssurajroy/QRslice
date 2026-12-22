import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Check,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  History,
  Loader2,
  Mail,
  Megaphone,
  Plug,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LEGAL_SLUGS,
  SCRIPT_HOST_ALLOWLIST,
  buildAdsTxt,
  validateContent,
  validateSection,
  type AdPlacement,
  type AllSiteSettings,
  type PlanId,
  type SettingsSection,
  type SiteContent,
  type ValidationErrors,
} from "@/lib/site-settings";
import {
  deleteAdminContent,
  getAdminSiteSettings,
  listAdminContent,
  listHostedModeration,
  saveAdminContent,
  saveSiteSettingsSection,
  setHostedPagePublished,
  type HostedModerationRow,
} from "@/lib/site-settings.functions";
import { ContentRenderer } from "@/components/site/ContentRenderer";

/**
 * Admin > Integrations & Site. Everything an owner needs to run QRslice
 * without code: analytics/ads IDs, site identity, announcement and
 * maintenance, plan display + feature toggles, email templates, legal and
 * guide content, hosted-page moderation, and the audit trail.
 * Empty ID = that integration is off. Nothing here invents an ID.
 */

type TabId = "integrations" | "site" | "plans" | "email" | "content" | "hosted" | "audit";

const TABS: Array<{ id: TabId; label: string; icon: typeof Plug }> = [
  { id: "integrations", label: "Integrations & Ads", icon: Plug },
  { id: "site", label: "Site", icon: Globe },
  { id: "plans", label: "Plans & Features", icon: CreditCard },
  { id: "email", label: "Email Templates", icon: Mail },
  { id: "content", label: "Legal & Guides", icon: FileText },
  { id: "hosted", label: "Hosted Pages", icon: ShieldAlert },
  { id: "audit", label: "Audit Log", icon: History },
];

const PLACEMENT_LABELS: Record<AdPlacement, string> = {
  "tools-directory": "Tools directory (below the tool grid)",
  "tool-page": "Tool pages (below FAQ / related tools)",
  homepage: "Homepage (below FAQ — keep ad-light)",
  "hosted-pages": "Hosted pages (menu, services, offers…)",
};

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-bold text-[#17142B]">{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-semibold text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] sm:p-6">
      <h2 className="text-base font-extrabold tracking-tight text-[#17142B]">{title}</h2>
      {description ? (
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-violet-100 bg-[#FBFAFF] px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#17142B]">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}

function StatusPill({
  on,
  onLabel = "On",
  offLabel = "Off",
}: {
  on: boolean;
  onLabel?: string;
  offLabel?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
        on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
      }`}
    >
      {on ? <Check className="h-3 w-3" aria-hidden /> : null}
      {on ? onLabel : offLabel}
    </span>
  );
}

function SaveBar({
  dirty,
  saving,
  savedAt,
  onSave,
}: {
  dirty: boolean;
  saving: boolean;
  savedAt: string | null;
  onSave: () => void;
}) {
  return (
    <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
      <p className="text-sm font-semibold text-muted-foreground" role="status">
        {saving
          ? "Saving…"
          : dirty
            ? "Unsaved changes"
            : savedAt
              ? `Saved ${savedAt}`
              : "All changes saved"}
      </p>
      <Button
        onClick={onSave}
        disabled={!dirty || saving}
        className="rounded-full bg-[#5738F5] px-5 font-bold text-white hover:bg-[#4328D9] disabled:opacity-50"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Save className="h-4 w-4" aria-hidden />
        )}
        Save changes
      </Button>
    </div>
  );
}

export function IntegrationsAdminView() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabId>("integrations");
  const settingsQuery = useQuery({
    queryKey: ["admin-site-settings"],
    queryFn: () => getAdminSiteSettings(),
    staleTime: 0,
  });
  const [draft, setDraft] = useState<AllSiteSettings | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (settingsQuery.data && !draft) setDraft(structuredClone(settingsQuery.data.settings));
  }, [settingsQuery.data, draft]);

  const saveMutation = useMutation({
    mutationFn: (input: { section: SettingsSection; value: Record<string, unknown> }) =>
      saveSiteSettingsSection({ data: input }),
    onSuccess: async (result) => {
      setSavedAt(new Date().toLocaleTimeString());
      toast.success(
        result.changedFields.length
          ? `Saved. Changed: ${result.changedFields.join(", ")}`
          : "Saved. No fields changed.",
      );
      await queryClient.invalidateQueries({ queryKey: ["public-site-settings"] });
      await settingsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not save settings.");
    },
  });

  const sectionForTab: Partial<Record<TabId, SettingsSection>> = {
    integrations: "integrations",
    site: "site",
    plans: "plans",
    email: "email",
  };
  const activeSection = sectionForTab[tab];

  const errors: ValidationErrors = useMemo(() => {
    if (!draft || !activeSection) return {};
    return validateSection(activeSection, draft[activeSection]);
  }, [draft, activeSection]);

  const dirty = useMemo(() => {
    if (!draft || !settingsQuery.data || !activeSection) return false;
    return (
      JSON.stringify(draft[activeSection]) !==
      JSON.stringify(settingsQuery.data.settings[activeSection])
    );
  }, [draft, settingsQuery.data, activeSection]);

  if (settingsQuery.isLoading || !draft) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading integrations">
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }
  if (settingsQuery.isError) {
    return (
      <div role="alert" className="rounded-3xl border border-rose-200 bg-white p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" aria-hidden />
        <p className="mt-3 font-bold text-[#17142B]">Could not load site settings</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {settingsQuery.error instanceof Error
            ? settingsQuery.error.message
            : "Check your connection and retry."}
        </p>
        <Button className="mt-4 rounded-full" onClick={() => void settingsQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const payload = settingsQuery.data!;
  const patch = <S extends SettingsSection>(section: S, value: Partial<AllSiteSettings[S]>) =>
    setDraft((prev) => (prev ? { ...prev, [section]: { ...prev[section], ...value } } : prev));

  const saveActive = () => {
    if (!activeSection) return;
    if (Object.keys(errors).length) {
      toast.error("Fix the highlighted fields before saving.");
      return;
    }
    saveMutation.mutate({
      section: activeSection,
      value: draft[activeSection] as unknown as Record<string, unknown>,
    });
  };

  const integrations = draft.integrations;
  const adsTxtPreview = buildAdsTxt(integrations);

  return (
    <div className="space-y-6">
      <header className="border-b-2 border-[#DDD3FF] pb-6">
        <h1 className="text-3xl font-black tracking-[-0.03em] text-[#17142B]">
          Integrations &amp; Site
        </h1>
        <p className="mt-1 max-w-3xl text-sm font-medium leading-relaxed text-[#4B4763]">
          Run QRslice without code: analytics and ads, site identity, plan display, email templates,
          legal pages and guides. An empty ID means that integration is off — scripts load only
          after the visitor grants the matching cookie consent.
        </p>
      </header>

      {payload.setupRequired ? (
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-[3px_3px_0_#FDE68A]"
        >
          <AlertTriangle className="h-6 w-6 shrink-0 text-amber-700" aria-hidden />
          <div className="text-sm leading-relaxed text-amber-900">
            <p className="font-extrabold">One-time setup needed before saving</p>
            <p className="mt-1">
              Apply <code className="font-mono font-bold">0019_site_settings.sql</code> (after
              0015–0018) in the Supabase SQL editor. Until then the site uses the built-in defaults
              shown here and saves are refused rather than silently lost.
            </p>
          </div>
        </div>
      ) : null}

      <nav aria-label="Site settings sections" className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${
              tab === id
                ? "border-transparent bg-[#5738F5] text-white shadow-sm"
                : "border-violet-100 bg-white text-[#17142B]/70 hover:border-violet-300 hover:text-[#4328D9]"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      {tab === "integrations" ? (
        <div className="space-y-6">
          <Card
            title="Analytics & search"
            description="Loaded only after the visitor grants analytics consent. Leave blank to keep off."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Field
                label="Google Analytics 4 measurement ID"
                hint="GA4 > Admin > Data Streams > your web stream. Format G-XXXXXXXXXX."
                error={errors.ga4MeasurementId}
              >
                <div className="flex items-center gap-2">
                  <Input
                    value={integrations.ga4MeasurementId}
                    onChange={(e) => patch("integrations", { ga4MeasurementId: e.target.value })}
                    placeholder="G-"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <StatusPill on={Boolean(integrations.ga4MeasurementId)} />
                </div>
              </Field>
              <Field
                label="Google Tag Manager ID"
                hint="Format GTM-XXXXXXX. If you use GTM, add GA4 inside GTM instead of both places."
                error={errors.gtmId}
              >
                <div className="flex items-center gap-2">
                  <Input
                    value={integrations.gtmId}
                    onChange={(e) => patch("integrations", { gtmId: e.target.value })}
                    placeholder="GTM-"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <StatusPill on={Boolean(integrations.gtmId)} />
                </div>
              </Field>
              <Field
                label="Search Console verification token"
                hint="Search Console > Settings > Ownership verification > HTML tag. Paste only the content token, not the whole tag. No consent needed (plain meta tag)."
                error={errors.searchConsoleToken}
              >
                <Input
                  value={integrations.searchConsoleToken}
                  onChange={(e) => patch("integrations", { searchConsoleToken: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
              <div className="flex flex-wrap items-end gap-2">
                <Button variant="outline" asChild className="rounded-full font-semibold">
                  <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer">
                    <BarChart3 className="h-4 w-4" aria-hidden /> Open GA4
                  </a>
                </Button>
                <Button variant="outline" asChild className="rounded-full font-semibold">
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Search className="h-4 w-4" aria-hidden /> Search Console
                  </a>
                </Button>
              </div>
            </div>
          </Card>

          <Card
            title="Advertising"
            description="Ads load only after marketing consent, only on enabled placements, and only for plans allowed below. Never on QR download, dashboard, admin or creator profile pages."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Field
                label="AdSense publisher ID"
                hint="From your approved AdSense account. Format ca-pub- followed by digits. Empty keeps all ads off."
                error={errors.adsensePublisherId}
              >
                <div className="flex items-center gap-2">
                  <Input
                    value={integrations.adsensePublisherId}
                    onChange={(e) => patch("integrations", { adsensePublisherId: e.target.value })}
                    placeholder="ca-pub-"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <StatusPill on={Boolean(integrations.adsensePublisherId)} />
                </div>
              </Field>
              <Field
                label="Ezoic ID"
                hint="Site/account identifier from the Ezoic dashboard. Turn the toggle on only after Ezoic approves the domain."
                error={errors.ezoicId}
              >
                <Input
                  value={integrations.ezoicId}
                  onChange={(e) => patch("integrations", { ezoicId: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
              <Field
                label="Mediavine site ID"
                hint="Loads scripts.mediavine.com/tags/{id}.js after marketing consent."
                error={errors.mediavineId}
              >
                <Input
                  value={integrations.mediavineId}
                  onChange={(e) => patch("integrations", { mediavineId: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
              <Field
                label="Monumetric ID"
                hint="Stored for reference. Monumetric gives a site-specific snippet URL — paste that URL into a custom script slot below once they provide it."
                error={errors.monumetricId}
              >
                <Input
                  value={integrations.monumetricId}
                  onChange={(e) => patch("integrations", { monumetricId: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
            </div>
            <ToggleRow
              label="Ezoic enabled"
              hint="Requires an Ezoic ID above and domain approval from Ezoic."
              checked={integrations.ezoicEnabled}
              onCheckedChange={(value) => patch("integrations", { ezoicEnabled: value })}
            />
            <div>
              <p className="text-sm font-bold text-[#17142B]">Ad placements</p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {(Object.keys(PLACEMENT_LABELS) as AdPlacement[]).map((placement) => (
                  <div key={placement} className="space-y-2">
                    <ToggleRow
                      label={PLACEMENT_LABELS[placement]}
                      checked={integrations.ads.placements[placement]}
                      onCheckedChange={(value) =>
                        patch("integrations", {
                          ads: {
                            ...integrations.ads,
                            placements: { ...integrations.ads.placements, [placement]: value },
                          },
                        })
                      }
                    />
                    <Field label="AdSense slot ID (optional)" error={errors[`slot-${placement}`]}>
                      <Input
                        value={integrations.ads.slotIds[placement] ?? ""}
                        onChange={(e) =>
                          patch("integrations", {
                            ads: {
                              ...integrations.ads,
                              slotIds: { ...integrations.ads.slotIds, [placement]: e.target.value },
                            },
                          })
                        }
                        placeholder="Digits only, from the ad unit"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </Field>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-[#17142B]">Show ads to plans</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Anonymous visitors count as Free. Paid plans default to no ads — that is part of
                what they pay for.
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {(["free", "pro", "business"] as PlanId[]).map((plan) => (
                  <ToggleRow
                    key={plan}
                    label={plan.charAt(0).toUpperCase() + plan.slice(1)}
                    checked={integrations.ads.showForPlans[plan]}
                    onCheckedChange={(value) =>
                      patch("integrations", {
                        ads: {
                          ...integrations.ads,
                          showForPlans: { ...integrations.ads.showForPlans, [plan]: value },
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </Card>

          <Card
            title="ads.txt"
            description="Served automatically at /ads.txt from these settings. The AdSense line is generated from your publisher ID; add lines from other vendors exactly as they provide them."
          >
            <Field
              label="Extra ads.txt lines"
              hint="One per line: domain, seller-id, DIRECT or RESELLER, optional cert-id."
              error={errors.adsTxtExtraLines}
            >
              <Textarea
                value={integrations.adsTxtExtraLines}
                onChange={(e) => patch("integrations", { adsTxtExtraLines: e.target.value })}
                rows={4}
                spellCheck={false}
                className="font-mono text-xs"
                placeholder={"example.com, 1234567890, RESELLER"}
              />
            </Field>
            <div>
              <p className="text-sm font-bold text-[#17142B]">Preview of /ads.txt</p>
              <pre className="mt-2 overflow-x-auto rounded-2xl bg-[#17142B] p-4 font-mono text-xs leading-relaxed text-violet-100">
                {adsTxtPreview}
              </pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" asChild className="rounded-full font-semibold">
                  <a href="/ads.txt" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" aria-hidden /> View live /ads.txt
                  </a>
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full font-semibold"
                  onClick={() => {
                    void navigator.clipboard.writeText(adsTxtPreview);
                    toast.success("ads.txt content copied.");
                  }}
                >
                  Copy lines
                </Button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                If your host serves the static public/ads.txt file before the app, paste these exact
                lines into that file once and redeploy. After that, this page is the source of
                truth.
              </p>
            </div>
          </Card>

          <Card
            title="Custom script slots"
            description="Admin-only and audit-logged. A script URL here runs on every public page after marketing consent — treat it like giving that vendor the keys to the site."
          >
            <div className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-relaxed text-rose-900">
              <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
              <p>
                <strong>Security:</strong> only https URLs on the vendor allowlist are accepted (
                {SCRIPT_HOST_ALLOWLIST.join(", ")}). Inline code and other hosts are rejected on
                save and again at render. Every change is written to the audit log with your account
                and the fields changed.
              </p>
            </div>
            <Field label="Head scripts (one URL per line)" error={errors.customHeadScripts}>
              <Textarea
                value={integrations.customHeadScripts.join("\n")}
                onChange={(e) =>
                  patch("integrations", { customHeadScripts: e.target.value.split("\n") })
                }
                rows={3}
                spellCheck={false}
                className="font-mono text-xs"
                placeholder="https://scripts.ezoic.net/…"
              />
            </Field>
            <Field
              label="Body scripts (one URL per line)"
              hint="Loaded with the same consent and allowlist rules as head scripts."
              error={errors.customBodyScripts}
            >
              <Textarea
                value={integrations.customBodyScripts.join("\n")}
                onChange={(e) =>
                  patch("integrations", { customBodyScripts: e.target.value.split("\n") })
                }
                rows={3}
                spellCheck={false}
                className="font-mono text-xs"
              />
            </Field>
          </Card>
        </div>
      ) : null}

      {tab === "site" ? (
        <div className="space-y-6">
          <Card
            title="Identity"
            description="Shown across the site. Leave the logo URL empty to keep the built-in QRslice logo."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Site name" error={errors.siteName}>
                <Input
                  value={draft.site.siteName}
                  onChange={(e) => patch("site", { siteName: e.target.value })}
                />
              </Field>
              <Field label="Support email" error={errors.supportEmail}>
                <Input
                  value={draft.site.supportEmail}
                  onChange={(e) => patch("site", { supportEmail: e.target.value })}
                  placeholder="support@qrslice.com"
                  type="email"
                />
              </Field>
              <Field
                label="Logo image URL"
                hint="Upload the image to your media storage or CDN, then paste its https URL. Empty = built-in logo."
                error={errors.logoUrl}
              >
                <Input
                  value={draft.site.logoUrl}
                  onChange={(e) => patch("site", { logoUrl: e.target.value })}
                  placeholder="https://…/logo.png"
                  spellCheck={false}
                />
              </Field>
              {draft.site.logoUrl ? (
                <div className="flex items-center gap-3">
                  {/* Plain img: admin-supplied logo URL; this Vite app has no Next.js image optimizer. */}
                  <img
                    src={draft.site.logoUrl}
                    alt="Logo preview"
                    className="h-12 w-auto rounded-xl border border-violet-100 bg-white p-1"
                  />
                  <span className="text-xs text-muted-foreground">Logo preview</span>
                </div>
              ) : null}
            </div>
          </Card>

          <Card title="Announcement bar" description="A slim bar at the top of public pages.">
            <ToggleRow
              label="Announcement enabled"
              checked={draft.site.announcement.enabled}
              onCheckedChange={(value) =>
                patch("site", { announcement: { ...draft.site.announcement, enabled: value } })
              }
            />
            <Field label="Announcement text" error={errors.announcementText}>
              <Input
                value={draft.site.announcement.text}
                onChange={(e) =>
                  patch("site", {
                    announcement: { ...draft.site.announcement, text: e.target.value },
                  })
                }
                placeholder="New: hosted menu pages are live"
              />
            </Field>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Link URL (optional)" error={errors.announcementLink}>
                <Input
                  value={draft.site.announcement.linkUrl}
                  onChange={(e) =>
                    patch("site", {
                      announcement: { ...draft.site.announcement, linkUrl: e.target.value },
                    })
                  }
                  placeholder="/tools or https://…"
                  spellCheck={false}
                />
              </Field>
              <Field label="Link label">
                <Input
                  value={draft.site.announcement.linkLabel}
                  onChange={(e) =>
                    patch("site", {
                      announcement: { ...draft.site.announcement, linkLabel: e.target.value },
                    })
                  }
                  placeholder="Learn more"
                />
              </Field>
            </div>
            {draft.site.announcement.enabled && draft.site.announcement.text ? (
              <div className="rounded-2xl bg-[#17142B] px-4 py-2.5 text-center text-sm font-semibold text-white">
                {draft.site.announcement.text}
                {draft.site.announcement.linkUrl ? (
                  <span className="ml-2 font-bold text-violet-300 underline underline-offset-2">
                    {draft.site.announcement.linkLabel || "Learn more"}
                  </span>
                ) : null}
              </div>
            ) : null}
          </Card>

          <Card
            title="Maintenance mode"
            description="Visitors see a maintenance screen. Admin, moderator and sign-in stay reachable so you can turn it back off."
          >
            <ToggleRow
              label="Maintenance mode"
              hint="Turning this on takes the public site offline immediately after saving."
              checked={draft.site.maintenance.enabled}
              onCheckedChange={(value) =>
                patch("site", { maintenance: { ...draft.site.maintenance, enabled: value } })
              }
            />
            <Field label="Maintenance message">
              <Textarea
                value={draft.site.maintenance.message}
                onChange={(e) =>
                  patch("site", {
                    maintenance: { ...draft.site.maintenance, message: e.target.value },
                  })
                }
                rows={2}
              />
            </Field>
          </Card>

          <Card
            title="SEO defaults"
            description="Used on the homepage and as social-share fallbacks. Individual pages keep their own titles."
          >
            <Field label="Default title" error={errors.seoTitle}>
              <Input
                value={draft.site.seo.defaultTitle}
                onChange={(e) =>
                  patch("site", { seo: { ...draft.site.seo, defaultTitle: e.target.value } })
                }
              />
            </Field>
            <Field label="Default description" error={errors.seoDescription}>
              <Textarea
                value={draft.site.seo.defaultDescription}
                onChange={(e) =>
                  patch("site", {
                    seo: { ...draft.site.seo, defaultDescription: e.target.value },
                  })
                }
                rows={2}
              />
            </Field>
            <Field label="OG image URL" error={errors.ogImageUrl}>
              <Input
                value={draft.site.seo.ogImageUrl}
                onChange={(e) =>
                  patch("site", { seo: { ...draft.site.seo, ogImageUrl: e.target.value } })
                }
                spellCheck={false}
              />
            </Field>
          </Card>

          <Card
            title="Social links"
            description="Full https profile URLs. Empty hides that network."
          >
            <div className="grid gap-5 md:grid-cols-2">
              {(Object.keys(draft.site.socials) as Array<keyof typeof draft.site.socials>).map(
                (key) => (
                  <Field
                    key={key}
                    label={key === "x" ? "X (Twitter)" : key.charAt(0).toUpperCase() + key.slice(1)}
                    error={errors[`social-${key}`]}
                  >
                    <Input
                      value={draft.site.socials[key]}
                      onChange={(e) =>
                        patch("site", {
                          socials: { ...draft.site.socials, [key]: e.target.value },
                        })
                      }
                      placeholder="https://…"
                      spellCheck={false}
                    />
                  </Field>
                ),
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "plans" ? (
        <div className="space-y-6">
          <div className="flex gap-3 rounded-3xl border border-violet-200 bg-[#FBFAFF] p-5 text-sm leading-relaxed text-[#2A2545]">
            <CreditCard className="h-5 w-5 shrink-0 text-[#5738F5]" aria-hidden />
            <p>
              <strong>Display only.</strong> These prices and features are what visitors see. Actual
              charges come from Razorpay plan IDs in server environment variables
              {payload.razorpayConfigured ? " (configured)" : " (not configured yet)"} — payment
              credentials deliberately cannot be edited from a web form. If you change a display
              price, update the matching Razorpay plan first so visitors are never charged a
              different amount than shown.
            </p>
          </div>
          {(["free", "pro", "business"] as PlanId[]).map((plan) => {
            const value = draft.plans.plans[plan];
            const patchPlan = (next: Partial<typeof value>) =>
              patch("plans", { plans: { ...draft.plans.plans, [plan]: { ...value, ...next } } });
            return (
              <Card key={plan} title={`${value.name || plan} plan`}>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Plan name" error={errors[`plan-${plan}-name`]}>
                    <Input
                      value={value.name}
                      onChange={(e) => patchPlan({ name: e.target.value })}
                    />
                  </Field>
                  <Field label="Tagline">
                    <Input
                      value={value.tagline}
                      onChange={(e) => patchPlan({ tagline: e.target.value })}
                    />
                  </Field>
                  <Field label="Monthly price (₹)" error={errors[`plan-${plan}-monthlyInr`]}>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={value.monthlyInr}
                      onChange={(e) => patchPlan({ monthlyInr: Number(e.target.value) })}
                    />
                  </Field>
                  <Field label="Annual price (₹)" error={errors[`plan-${plan}-annualInr`]}>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={value.annualInr}
                      onChange={(e) => patchPlan({ annualInr: Number(e.target.value) })}
                    />
                  </Field>
                </div>
                <Field label="Features (one per line)" error={errors[`plan-${plan}-features`]}>
                  <Textarea
                    value={value.features.join("\n")}
                    onChange={(e) =>
                      patchPlan({ features: e.target.value.split("\n").filter(Boolean) })
                    }
                    rows={6}
                  />
                </Field>
              </Card>
            );
          })}
          <Card title="Feature toggles" description="Kill switches for whole product areas.">
            <ToggleRow
              label="Free tools enabled"
              hint="QR generators and calculators under /tools."
              checked={draft.plans.features.toolsEnabled}
              onCheckedChange={(value) =>
                patch("plans", { features: { ...draft.plans.features, toolsEnabled: value } })
              }
            />
            <ToggleRow
              label="Hosted pages enabled"
              hint="Menu, services, pay and other pages on creator links."
              checked={draft.plans.features.hostedPagesEnabled}
              onCheckedChange={(value) =>
                patch("plans", {
                  features: { ...draft.plans.features, hostedPagesEnabled: value },
                })
              }
            />
            <ToggleRow
              label="Ads enabled (master switch)"
              hint="Off stops every ad vendor script, whatever the Integrations tab says."
              checked={draft.plans.features.adsEnabled}
              onCheckedChange={(value) =>
                patch("plans", { features: { ...draft.plans.features, adsEnabled: value } })
              }
            />
            <ToggleRow
              label="Signups enabled"
              hint="Off closes new account creation; existing users keep signing in."
              checked={draft.plans.features.signupsEnabled}
              onCheckedChange={(value) =>
                patch("plans", { features: { ...draft.plans.features, signupsEnabled: value } })
              }
            />
          </Card>
        </div>
      ) : null}

      {tab === "email" ? (
        <div className="space-y-6">
          <div className="flex gap-3 rounded-3xl border border-violet-200 bg-[#FBFAFF] p-5 text-sm leading-relaxed text-[#2A2545]">
            <Mail className="h-5 w-5 shrink-0 text-[#5738F5]" aria-hidden />
            <p>
              Templates are stored in the database and used for outgoing mail once SMTP is
              configured in server environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS)
              {payload.smtpConfigured
                ? " — currently configured."
                : " — not configured yet, so no mail is sent from these templates."}{" "}
              Use {"{{variables}}"} like {"{{name}}"}, {"{{site_name}}"}, {"{{page_url}}"}. Email
              settings are private: they are never exposed to visitors.
            </p>
          </div>
          <Card title="Sender">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="From name">
                <Input
                  value={draft.email.fromName}
                  onChange={(e) => patch("email", { fromName: e.target.value })}
                />
              </Field>
              <Field label="Reply-to email" error={errors.replyTo}>
                <Input
                  value={draft.email.replyTo}
                  onChange={(e) => patch("email", { replyTo: e.target.value })}
                  type="email"
                  placeholder="support@qrslice.com"
                />
              </Field>
            </div>
          </Card>
          {Object.entries(draft.email.templates).map(([key, template]) => (
            <Card key={key} title={key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}>
              <Field label="Subject" error={errors[`template-${key}-subject`]}>
                <Input
                  value={template.subject}
                  onChange={(e) =>
                    patch("email", {
                      templates: {
                        ...draft.email.templates,
                        [key]: { ...template, subject: e.target.value },
                      },
                    })
                  }
                />
              </Field>
              <Field label="Body" error={errors[`template-${key}-body`]}>
                <Textarea
                  value={template.body}
                  onChange={(e) =>
                    patch("email", {
                      templates: {
                        ...draft.email.templates,
                        [key]: { ...template, body: e.target.value },
                      },
                    })
                  }
                  rows={7}
                />
              </Field>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "content" ? <ContentTab /> : null}
      {tab === "hosted" ? <HostedTab /> : null}

      {tab === "audit" ? (
        <Card
          title="Settings audit log"
          description="Who changed what, and when. Script-slot and legal changes appear here too."
        >
          {payload.audit.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No settings changes recorded yet. Saves from this page will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-violet-100">
              {payload.audit.map((entry) => (
                <li key={entry.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#17142B]">{entry.action}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {entry.actor} · {entry.target}
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                    {entry.details}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {activeSection ? (
        <SaveBar
          dirty={dirty}
          saving={saveMutation.isPending}
          savedAt={savedAt}
          onSave={saveActive}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Legal & guides CMS                                                   */
/* ------------------------------------------------------------------ */

function ContentTab() {
  const queryClient = useQueryClient();
  const contentQuery = useQuery({
    queryKey: ["admin-site-content"],
    queryFn: () => listAdminContent(),
    staleTime: 0,
  });
  const [editing, setEditing] = useState<{
    kind: "legal" | "guide";
    slug: string;
    title: string;
    bodyMarkdown: string;
    published: boolean;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const saveMutation = useMutation({
    mutationFn: (input: NonNullable<typeof editing>) => saveAdminContent({ data: input }),
    onSuccess: async (result) => {
      toast.success(
        `Saved ${result.item.kind}/${result.item.slug} (version ${result.item.version}${result.item.published ? ", published" : ", draft"}).`,
      );
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-site-content"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not save content."),
  });
  const deleteMutation = useMutation({
    mutationFn: (input: { kind: "legal" | "guide"; slug: string }) =>
      deleteAdminContent({ data: input }),
    onSuccess: async () => {
      toast.success("Content deleted. Built-in page text applies again for legal pages.");
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-site-content"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not delete content."),
  });

  if (contentQuery.isLoading) return <Skeleton className="h-64 rounded-3xl" />;
  const items = contentQuery.data?.items ?? [];
  const bySlug = new Map(items.map((item) => [`${item.kind}:${item.slug}`, item]));
  const errors = editing ? validateContent(editing) : {};

  const startEdit = (kind: "legal" | "guide", slug: string) => {
    const existing: SiteContent | undefined = bySlug.get(`${kind}:${slug}`);
    setEditing({
      kind,
      slug,
      title: existing?.title ?? "",
      bodyMarkdown: existing?.bodyMarkdown ?? "",
      published: existing?.published ?? false,
    });
    setShowPreview(false);
  };

  return (
    <div className="space-y-6">
      <Card
        title="Legal pages"
        description="Publish an override to replace the built-in page text. Unpublish or delete to fall back to the built-in version. Every save bumps the version and date shown on the page, and is audit-logged."
      >
        <ul className="divide-y divide-violet-100">
          {LEGAL_SLUGS.map((slug) => {
            const item = bySlug.get(`legal:${slug}`);
            return (
              <li key={slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold capitalize text-[#17142B]">
                    {slug.replace(/-/g, " ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item
                      ? `Version ${item.version} · updated ${new Date(item.updatedAt).toLocaleDateString()}`
                      : "Built-in text (no override)"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill
                    on={Boolean(item?.published)}
                    onLabel="Override live"
                    offLabel={item ? "Draft" : "Built-in"}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full font-semibold"
                    onClick={() => startEdit("legal", slug)}
                  >
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" asChild className="rounded-full font-semibold">
                    <a href={`/${slug}`} target="_blank" rel="noopener noreferrer">
                      View
                    </a>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card
        title="Guides"
        description="Simple CMS: title, slug, markdown body, publish. Published guides appear at /guides and /guides/{slug}."
      >
        <div className="flex flex-wrap gap-2">
          <Button
            className="rounded-full bg-[#5738F5] font-bold text-white hover:bg-[#4328D9]"
            onClick={() =>
              setEditing({ kind: "guide", slug: "", title: "", bodyMarkdown: "", published: false })
            }
          >
            New guide
          </Button>
          <Button variant="outline" asChild className="rounded-full font-semibold">
            <a href="/guides" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" aria-hidden /> View /guides
            </a>
          </Button>
        </div>
        {items.filter((item) => item.kind === "guide").length === 0 ? (
          <p className="text-sm text-muted-foreground">No guides yet.</p>
        ) : (
          <ul className="divide-y divide-violet-100">
            {items
              .filter((item) => item.kind === "guide")
              .map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#17142B]">
                      {item.title || item.slug}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      /guides/{item.slug} · version {item.version} ·{" "}
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill on={item.published} onLabel="Published" offLabel="Draft" />
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full font-semibold"
                      onClick={() => startEdit("guide", item.slug)}
                    >
                      Edit
                    </Button>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </Card>

      {editing ? (
        <Card
          title={`Editing ${editing.kind === "legal" ? "legal page" : "guide"}${editing.slug ? `: ${editing.slug}` : ""}`}
          description="Markdown-lite: ## headings, - lists, **bold**, [label](https://…) links. Raw HTML is shown as plain text, never executed."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Title" error={errors.title}>
              <Input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </Field>
            <Field
              label="Slug"
              hint={
                editing.kind === "legal"
                  ? "Fixed for legal pages."
                  : "Lowercase letters, digits and dashes. Becomes /guides/{slug}."
              }
              error={errors.slug}
            >
              <Input
                value={editing.slug}
                disabled={editing.kind === "legal"}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                spellCheck={false}
              />
            </Field>
          </div>
          <Field label="Body (markdown)" error={errors.body}>
            <Textarea
              value={editing.bodyMarkdown}
              onChange={(e) => setEditing({ ...editing, bodyMarkdown: e.target.value })}
              rows={16}
              className="font-mono text-sm"
              placeholder={"## First section\n\nWrite here. Use - for list items."}
            />
          </Field>
          <ToggleRow
            label="Published"
            hint="Off keeps this as a draft; visitors keep seeing the previous version."
            checked={editing.published}
            onCheckedChange={(value) => setEditing({ ...editing, published: value })}
          />
          {showPreview ? (
            <div className="rounded-2xl border border-violet-100 bg-[#FBFAFF] p-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Preview
              </p>
              <ContentRenderer markdown={editing.bodyMarkdown} />
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              className="rounded-full bg-[#5738F5] font-bold text-white hover:bg-[#4328D9]"
              disabled={saveMutation.isPending || Object.keys(errors).length > 0}
              onClick={() => saveMutation.mutate(editing)}
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Save className="h-4 w-4" aria-hidden />
              )}
              Save {editing.published ? "and publish" : "draft"}
            </Button>
            <Button
              variant="outline"
              className="rounded-full font-semibold"
              onClick={() => setShowPreview((value) => !value)}
            >
              {showPreview ? "Hide preview" : "Preview"}
            </Button>
            <Button
              variant="ghost"
              className="rounded-full font-semibold"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            {bySlug.has(`${editing.kind}:${editing.slug}`) ? (
              <Button
                variant="ghost"
                className="rounded-full font-semibold text-rose-700 hover:bg-rose-50"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (
                    window.confirm(`Delete this ${editing.kind} override? This cannot be undone.`)
                  ) {
                    deleteMutation.mutate({ kind: editing.kind, slug: editing.slug });
                  }
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Delete
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hosted pages moderation                                              */
/* ------------------------------------------------------------------ */

function HostedTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const hostedQuery = useQuery({
    queryKey: ["admin-hosted-moderation"],
    queryFn: () => listHostedModeration(),
    staleTime: 0,
  });
  const toggleMutation = useMutation({
    mutationFn: (input: { id: string; published: boolean }) =>
      setHostedPagePublished({ data: input }),
    onSuccess: async (_result, input) => {
      toast.success(input.published ? "Hosted page published." : "Hosted page unpublished.");
      await queryClient.invalidateQueries({ queryKey: ["admin-hosted-moderation"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not update the page."),
  });

  if (hostedQuery.isLoading) return <Skeleton className="h-64 rounded-3xl" />;
  const items: HostedModerationRow[] = hostedQuery.data?.items ?? [];
  const filtered = items.filter((item) =>
    `${item.username ?? ""} ${item.type} ${item.slug} ${item.title}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <Card
      title="Hosted pages moderation"
      description="Every menu, services, pay, contact, WiFi, offers, event, feedback and booking page on creator links. Unpublishing takes a page offline immediately; the owner keeps their content."
    >
      {hostedQuery.data?.setupRequired ? (
        <p className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Hosted pages storage is not set up yet (migration 0015). Pages will appear here once
          creators publish them.
        </p>
      ) : null}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search username, type or title"
          className="pl-9"
          aria-label="Search hosted pages"
        />
      </div>
      {filtered.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Megaphone className="h-4 w-4" aria-hidden />
          No hosted pages match.
        </p>
      ) : (
        <ul className="divide-y divide-violet-100">
          {filtered.map((item) => {
            const path = item.username
              ? `/${item.username}/${item.type}${item.slug ? `/${item.slug}` : ""}`
              : null;
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold capitalize text-[#17142B]">
                    {item.type}
                    {item.title ? ` — ${item.title}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.username ? `@${item.username}` : "Unknown creator"}
                    {item.plan ? ` · ${item.plan}` : ""} · updated{" "}
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill on={item.published} onLabel="Published" offLabel="Unpublished" />
                  {path && item.published ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      asChild
                      className="rounded-full font-semibold"
                    >
                      <a href={path} target="_blank" rel="noopener noreferrer">
                        View
                      </a>
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full font-semibold"
                    disabled={toggleMutation.isPending}
                    onClick={() =>
                      toggleMutation.mutate({ id: item.id, published: !item.published })
                    }
                  >
                    {item.published ? "Unpublish" : "Publish"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-[#5738F5]" aria-hidden />
        Users, plans and subscriptions are managed in Admin &gt; Users and Admin &gt; Plans.
      </p>
    </Card>
  );
}
