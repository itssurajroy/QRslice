import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Copy,
  Eye,
  ImagePlus,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/StateViews";
import { HostedPageView } from "@/components/hosted/HostedPageView";
import { StandeeDesigner } from "@/components/qr/StandeeDesigner";
import { useDash, useProfile } from "@/lib/dashboard";
import {
  deleteHostedPage,
  getMyHostedPages,
  saveHostedPage,
  updateHostedSubmission,
} from "@/lib/hosted.functions";
import {
  HOSTED_LIST_TYPES,
  HOSTED_MULTI_TYPES,
  HOSTED_TYPES,
  HOSTED_TYPE_META,
  hostedLimits,
  hostedUrl,
  sanitizeHostedConfig,
  scanAllowance,
  slugifyHosted,
  type HostedItemInput,
  type HostedPageRow,
  type HostedSubmissionRow,
  type HostedType,
  type JsonValue,
  type PublicHostedPage,
} from "@/lib/hosted";
import { parseMenuText, scannedCategoryCount, type ScannedMenuItem } from "@/lib/menu-scan";
import { downloadFile, generateQrPng } from "@/lib/qr-engine";
import { isPaid } from "@/lib/plans";

const cardCls = "rounded-2xl border border-primary/10 bg-white p-4 shadow-sm sm:p-6";
const inputCls =
  "h-11 rounded-xl border-[#DDD6FE] bg-white px-3.5 text-sm font-medium text-[#17142B] placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15";
const labelCls = "block text-sm font-extrabold text-[#17142B]";
const hintCls = "mt-1.5 text-xs font-medium leading-relaxed text-[#6B6584]";
const primaryBtn =
  "min-h-11 rounded-xl bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 disabled:opacity-50";
const outlineBtn =
  "min-h-11 rounded-xl border border-[#C9BFFB] bg-white px-4 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:opacity-50";

type DraftItem = HostedItemInput & { key: string };
let itemKey = 0;
const nextKey = () => `item-${++itemKey}`;

function blankItem(category = ""): DraftItem {
  return {
    key: nextKey(),
    category,
    name: "",
    description: "",
    price_inr: null,
    price_label: "",
    badge: "",
    available: true,
    config: { code: "", validUntil: "", terms: "", duration: "" },
  };
}

interface Draft {
  pageId: string | null;
  title: string;
  description: string;
  slug: string;
  published: boolean;
  isPrimary: boolean;
  config: Record<string, JsonValue>;
  items: DraftItem[];
}

function draftFromPage(type: HostedType, page: HostedPageRow | null, items: DraftItem[]): Draft {
  return {
    pageId: page?.id ?? null,
    title: page?.title ?? HOSTED_TYPE_META[type].defaultTitle,
    description: page?.description ?? "",
    slug: page?.slug ?? "",
    published: page?.published ?? false,
    isPrimary: page?.is_primary ?? true,
    config: sanitizeHostedConfig(type, page?.config ?? {}),
    items,
  };
}

export function HostedPagesEditor() {
  const profile = useProfile();
  const [type, setType] = useState<HostedType>("menu");
  const [selectedId, setSelectedId] = useState<string>("auto");
  const query = useQuery({
    queryKey: ["hosted-pages", profile.id],
    queryFn: () => getMyHostedPages({ data: { profileId: profile.id } }),
  });
  const limits = hostedLimits(profile.plan);

  const pages = useMemo(
    () => (query.data?.status === "ok" ? query.data.pages.filter((p) => p.type === type) : []),
    [query.data, type],
  );
  const page =
    selectedId === "new"
      ? null
      : (pages.find((p) => p.id === selectedId) ??
        pages.find((p) => p.is_primary) ??
        pages[0] ??
        null);
  const pageItems = useMemo<DraftItem[]>(() => {
    if (!page || query.data?.status !== "ok") return [];
    return query.data.items
      .filter((item) => item.page_id === page.id)
      .map((item) => ({
        key: nextKey(),
        category: item.category,
        name: item.name,
        description: item.description,
        price_inr: item.price_inr,
        price_label: item.price_label,
        badge: item.badge,
        available: item.available,
        config: item.config ?? {},
      }));
  }, [page, query.data]);
  const submissions = useMemo(
    () =>
      query.data?.status === "ok" ? query.data.submissions.filter((s) => s.type === type) : [],
    [query.data, type],
  );

  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b-2 border-[#DDD3FF] pb-6">
        <h1 className="text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
          Hosted pages
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-medium leading-relaxed text-[#4B4763]">
          Menu, services, pay, contact, WiFi, offers, event, feedback and booking pages hosted
          directly on your QRslice link — no separate website needed.{" "}
          {limits.paid
            ? "Your plan includes unlimited pages and items with no QRslice branding."
            : `Free includes 1 page of each type and ${limits.itemsPerPage} items per page, with a small “Made with QRslice” footer. Pro (₹149/month) removes both limits and the branding.`}
        </p>
      </header>

      <nav
        aria-label="Hosted page types"
        className="flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {HOSTED_TYPES.map((option) => {
          const live =
            query.data?.status === "ok" &&
            query.data.pages.some((p) => p.type === option && p.published);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={type === option}
              onClick={() => {
                setType(option);
                setSelectedId("auto");
              }}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border-2 px-4 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                type === option
                  ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]"
                  : "border-[#DDD3FF] bg-white text-[#4328D9] hover:border-[#5738F5]/60 hover:bg-[#EEEAFE]"
              }`}
            >
              {HOSTED_TYPE_META[option].label}
              {live && (
                <span
                  aria-label="published"
                  className={`h-2 w-2 rounded-full ${type === option ? "bg-emerald-300" : "bg-emerald-500"}`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {query.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl border-2 border-[#DDD3FF]" />
          <Skeleton className="h-64 rounded-2xl border-2 border-[#DDD3FF]" />
        </div>
      ) : query.isError ? (
        <div className={cardCls} role="alert">
          <p className="font-extrabold text-[#17142B]">Could not load your hosted pages.</p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className={`${outlineBtn} mt-3`}
          >
            Try again
          </button>
        </div>
      ) : query.data?.status === "setup-required" ? (
        <div className={cardCls} role="status">
          <p className="font-extrabold text-[#17142B]">One-time setup needed</p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4B4566]">
            {query.data.message} Once it is applied, this section will let you build and publish
            each page. Nothing you type here can be saved until then, so we are not showing a form
            that would lose your work.
          </p>
        </div>
      ) : (
        <>
          {pages.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#6B6584]">
                Your {HOSTED_TYPE_META[type].label.toLowerCase()} pages
              </span>
              {pages.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  aria-pressed={page?.id === candidate.id}
                  onClick={() => setSelectedId(candidate.id)}
                  className={`min-h-11 rounded-full px-4 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                    page?.id === candidate.id
                      ? "bg-[#17142B] text-white"
                      : "border border-[#DDD3FF] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
                  }`}
                >
                  {candidate.title || HOSTED_TYPE_META[type].label}
                  {candidate.slug ? ` · /${candidate.slug}` : " · main"}
                  {candidate.published ? " · live" : " · draft"}
                </button>
              ))}
              {HOSTED_MULTI_TYPES.includes(type) && (
                <button
                  type="button"
                  onClick={() => {
                    if (!limits.paid && pages.length >= limits.pagesPerType) {
                      toast.info(
                        "Free includes 1 page of each type. Upgrade to Pro (₹149/month) for unlimited pages.",
                      );
                      return;
                    }
                    setSelectedId("new");
                  }}
                  className={`${outlineBtn} inline-flex items-center gap-1.5`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" /> New page
                </button>
              )}
            </div>
          )}

          <PageEditor
            key={`${type}-${page?.id ?? "new"}`}
            type={type}
            initial={draftFromPage(type, page, pageItems)}
            onSaved={(pageId) => setSelectedId(pageId)}
            onDeleted={() => setSelectedId("auto")}
          />

          {(type === "feedback" || type === "book") && (
            <SubmissionsInbox type={type} submissions={submissions} />
          )}
        </>
      )}
    </div>
  );
}

function PageEditor({
  type,
  initial,
  onSaved,
  onDeleted,
}: {
  type: HostedType;
  initial: Draft;
  onSaved: (pageId: string) => void;
  onDeleted: () => void;
}) {
  const profile = useProfile();
  const qc = useQueryClient();
  const { flashSaved } = useDash();
  const limits = hostedLimits(profile.plan);
  const [draft, setDraft] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const meta = HOSTED_TYPE_META[type];
  const url = hostedUrl(profile.username, type, draft.slug);
  const isList = HOSTED_LIST_TYPES.includes(type);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setConfig = (key: string, value: JsonValue) =>
    setDraft((d) => ({ ...d, config: { ...d.config, [key]: value } }));
  const configStr = (key: string) =>
    typeof draft.config[key] === "string" ? (draft.config[key] as string) : "";

  async function save(published = draft.published) {
    if (saving) return;
    if (isList && draft.items.length > limits.itemsPerPage) {
      toast.error(
        limits.paid
          ? `A page can hold at most ${limits.itemsPerPage} items.`
          : `Free includes up to ${limits.itemsPerPage} items per page. Remove some items or upgrade to Pro.`,
      );
      return;
    }
    setSaving(true);
    try {
      const result = await saveHostedPage({
        data: {
          profileId: profile.id,
          pageId: draft.pageId,
          type,
          slug: draft.slug,
          title: draft.title,
          description: draft.description,
          published,
          isPrimary: draft.isPrimary,
          config: draft.config,
          items: draft.items.map(({ key: _key, ...item }) => item),
        },
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      set({ published, pageId: result.pageId ?? draft.pageId });
      flashSaved();
      toast.success(result.message);
      await qc.invalidateQueries({ queryKey: ["hosted-pages", profile.id] });
      if (result.pageId) onSaved(result.pageId);
    } catch {
      toast.error("Could not save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!draft.pageId) return;
    if (
      !window.confirm(`Delete this ${meta.label.toLowerCase()} page? Its link will stop working.`)
    )
      return;
    const result = await deleteHostedPage({
      data: { profileId: profile.id, pageId: draft.pageId },
    }).catch(() => ({ ok: false, message: "Could not delete. Try again." }));
    toast[result.ok ? "success" : "error"](result.message);
    if (result.ok) {
      await qc.invalidateQueries({ queryKey: ["hosted-pages", profile.id] });
      onDeleted();
    }
  }

  async function downloadQr() {
    try {
      const png = await generateQrPng(url, {
        width: limits.paid ? 1024 : 512,
        margin: 4,
        color: { dark: "#17142B", light: "#FFFFFF" },
        watermark: !limits.paid,
      });
      downloadFile(`qrslice-${profile.username}-${type}-qr.png`, png, "image/png");
      toast.success("QR code downloaded.");
    } catch {
      toast.error("QR download failed. Please try again.");
    }
  }

  const previewData: PublicHostedPage = {
    profile: {
      id: profile.id,
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      theme: profile.theme,
      plan: profile.plan,
      remove_branding: profile.remove_branding,
    },
    page: {
      id: draft.pageId ?? "draft",
      type,
      slug: draft.slug,
      title: draft.title,
      description: draft.description,
      published: draft.published,
      is_primary: draft.isPrimary,
      config: sanitizeHostedConfig(type, draft.config),
      created_at: "",
      updated_at: "",
    },
    items: draft.items
      .filter((item) => item.name.trim())
      .map((item, index) => ({
        id: item.key,
        page_id: draft.pageId ?? "draft",
        profile_id: profile.id,
        category: item.category,
        name: item.name,
        description: item.description,
        price_inr: item.price_inr,
        price_label: item.price_label,
        badge: item.badge,
        available: item.available,
        position: index,
        config: item.config,
      })),
    upiId: type === "pay" ? profile.upi_id : null,
    showBranding: limits.showBranding,
  };

  return (
    <div className="space-y-5">
      <section className={cardCls} aria-label={`${meta.label} page settings`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black tracking-tight text-[#17142B]">{meta.label} page</h2>
            <p className="mt-1 text-sm font-medium text-[#6B6584]">{meta.tagline}</p>
            <p className="mt-2 break-all text-sm font-extrabold text-[#4328D9]">{url}</p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-4 text-sm font-extrabold text-[#17142B]">
            <Switch
              checked={draft.published}
              onCheckedChange={(checked) => set({ published: checked })}
              aria-label={`Publish ${meta.label} page`}
            />
            {draft.published ? "Published" : "Draft"}
          </label>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hosted-title" className={labelCls}>
              {type === "menu" ? "Restaurant name / page title" : "Page title"}
            </label>
            <Input
              id="hosted-title"
              value={draft.title}
              onChange={(e) => set({ title: e.target.value.slice(0, 120) })}
              placeholder={meta.defaultTitle}
              className={`${inputCls} mt-2`}
            />
          </div>
          {HOSTED_MULTI_TYPES.includes(type) && (
            <div>
              <label htmlFor="hosted-slug" className={labelCls}>
                Page link ending <span className="font-semibold text-[#6B6584]">(optional)</span>
              </label>
              <Input
                id="hosted-slug"
                value={draft.slug}
                onChange={(e) => set({ slug: slugifyHosted(e.target.value) })}
                placeholder="Leave empty for the main page"
                className={`${inputCls} mt-2`}
              />
              <p className={hintCls}>
                Empty serves at /{profile.username}/{meta.path}. Extra pages like /
                {profile.username}/{meta.path}/breakfast are a Pro feature.
              </p>
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="hosted-description" className={labelCls}>
              Short description <span className="font-semibold text-[#6B6584]">(optional)</span>
            </label>
            <Textarea
              id="hosted-description"
              value={draft.description}
              onChange={(e) => set({ description: e.target.value.slice(0, 600) })}
              rows={2}
              className="mt-2 rounded-xl border-[#DDD6FE] bg-white px-3.5 py-2.5 text-sm font-medium text-[#17142B] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
            />
          </div>
        </div>

        <ConfigFields
          type={type}
          config={draft.config}
          configStr={configStr}
          setConfig={setConfig}
          profileUpi={profile.upi_id}
        />

        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className={primaryBtn}
          >
            {saving ? "Saving…" : draft.published ? "Save and publish" : "Save draft"}
          </Button>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                toast.success("Page link copied.");
              } catch {
                toast.error("Copy failed. Please copy the link manually.");
              }
            }}
            className={`${outlineBtn} inline-flex items-center gap-2`}
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy link
          </button>
          <button
            type="button"
            onClick={() => void downloadQr()}
            className={`${outlineBtn} inline-flex items-center gap-2`}
          >
            <QrCode className="h-4 w-4" aria-hidden="true" /> Download QR
          </button>
          <button
            type="button"
            aria-expanded={showPreview}
            onClick={() => setShowPreview((value) => !value)}
            className={`${outlineBtn} inline-flex items-center gap-2`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />{" "}
            {showPreview ? "Hide preview" : "Preview"}
          </button>
          {draft.pageId && (
            <button
              type="button"
              onClick={() => void remove()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-extrabold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
            </button>
          )}
        </div>
        <p className={hintCls}>
          QR downloads are{" "}
          {limits.paid
            ? "1024px with no caption"
            : "512px with a small “Made with QRslice” caption"}{" "}
          on your plan. The QR points to the link above, so edits never need a reprint.
        </p>
      </section>

      <StandeeDesigner
        payload={url}
        valid={Boolean(draft.pageId)}
        headline={
          type === "menu"
            ? "Scan for Menu"
            : type === "pay"
              ? "Scan to Pay"
              : type === "feedback"
                ? "Share Feedback"
                : type === "book"
                  ? "Book Appointment"
                  : `Scan for ${meta.label}`
        }
        eyebrow={meta.label}
        businessName={draft.title}
        subline="Point your camera at the code"
        isPro={limits.paid}
        fileNamePrefix={`qrslice-${profile.username}-${type}-standee`}
      />
      {!draft.pageId && (
        <p className="-mt-2 text-xs font-medium text-[#6B6584]">
          Save this page first, then the standee QR will point to its live link.
        </p>
      )}

      {type === "menu" && (
        <MenuScanPanel
          plan={profile.plan}
          currentCount={draft.items.length}
          itemCap={limits.itemsPerPage}
          onImport={(scanned) =>
            set({
              items: [
                ...draft.items,
                ...scanned.map((item) => ({
                  ...blankItem(item.category),
                  name: item.name,
                  description: item.description,
                  price_inr: item.price_inr,
                  badge: item.badge,
                })),
              ],
            })
          }
        />
      )}

      {isList && (
        <ItemsEditor
          type={type}
          items={draft.items}
          itemCap={limits.itemsPerPage}
          paid={limits.paid}
          onChange={(items) => set({ items })}
        />
      )}

      {showPreview && (
        <section
          aria-label="Page preview"
          className="overflow-hidden rounded-2xl border border-primary/10 shadow-sm"
        >
          <HostedPageView data={previewData} preview />
        </section>
      )}
    </div>
  );
}

function ConfigFields({
  type,
  config,
  configStr,
  setConfig,
  profileUpi,
}: {
  type: HostedType;
  config: Record<string, JsonValue>;
  configStr: (key: string) => string;
  setConfig: (key: string, value: JsonValue) => void;
  profileUpi: string | null;
}) {
  const field = (
    key: string,
    label: string,
    props: { type?: string; placeholder?: string; hint?: string } = {},
  ) => (
    <div key={key}>
      <label htmlFor={`hosted-config-${key}`} className={labelCls}>
        {label}
      </label>
      <Input
        id={`hosted-config-${key}`}
        type={props.type ?? "text"}
        value={configStr(key)}
        placeholder={props.placeholder}
        onChange={(e) => setConfig(key, e.target.value)}
        className={`${inputCls} mt-2`}
      />
      {props.hint && <p className={hintCls}>{props.hint}</p>}
    </div>
  );

  if (type === "menu" || type === "services" || type === "offers") {
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("footerNote", "Footer note (optional)", {
          placeholder: type === "menu" ? "Prices include taxes. Jain options available." : "",
        })}
      </div>
    );
  }
  if (type === "pay") {
    const suggested = Array.isArray(config.suggestedAmounts)
      ? (config.suggestedAmounts as number[]).join(", ")
      : "";
    return (
      <div className="mt-4 space-y-4">
        <p className="rounded-xl bg-[#F4F1FF] px-4 py-3 text-sm font-semibold leading-relaxed text-[#4B4566]">
          {profileUpi
            ? "Payments go to the UPI ID saved on your profile, straight to your bank app. QRslice charges 0% fee and never holds the money. Publishing this page makes that UPI ID visible inside the payment link and QR, the same as a printed UPI code."
            : "Add your UPI ID in Profile settings first. Until then this page will honestly show that UPI payment is not set up."}{" "}
          <Link
            to="/dashboard/profile"
            className="font-extrabold text-[#4328D9] underline underline-offset-2"
          >
            Open profile settings
          </Link>
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("payeeName", "Name shown to payer", { placeholder: "Your shop or your name" })}
          {field("note", "Payment note (optional)", { placeholder: "Table 4, order payment" })}
          <div>
            <label htmlFor="hosted-suggested" className={labelCls}>
              Suggested amounts (optional)
            </label>
            <Input
              id="hosted-suggested"
              value={suggested}
              onChange={(e) =>
                setConfig(
                  "suggestedAmounts",
                  e.target.value
                    .split(",")
                    .map((part) => Number(part.trim()))
                    .filter((n) => Number.isFinite(n) && n > 0)
                    .slice(0, 6),
                )
              }
              placeholder="99, 199, 499"
              inputMode="numeric"
              className={`${inputCls} mt-2`}
            />
            <p className={hintCls}>Comma separated, up to 6. Visitors can also type any amount.</p>
          </div>
        </div>
      </div>
    );
  }
  if (type === "contact") {
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("name", "Name")}
        {field("role", "Role / title")}
        {field("organization", "Business / organization")}
        {field("phone", "Phone", { type: "tel", placeholder: "+91 98765 43210" })}
        {field("whatsapp", "WhatsApp number", {
          type: "tel",
          placeholder: "919876543210",
          hint: "With country code, digits only.",
        })}
        {field("email", "Email", { type: "email" })}
        {field("website", "Website", { type: "url", placeholder: "https://…" })}
        {field("address", "Address")}
      </div>
    );
  }
  if (type === "wifi") {
    return (
      <div className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {field("ssid", "WiFi network name (SSID)")}
          <div>
            <label htmlFor="hosted-config-password" className={labelCls}>
              WiFi password
            </label>
            <Input
              id="hosted-config-password"
              type="text"
              autoComplete="off"
              value={configStr("password")}
              onChange={(e) => setConfig("password", e.target.value.slice(0, 128))}
              className={`${inputCls} mt-2`}
            />
            <p className={hintCls}>
              Stored privately. It is shown to visitors only if you turn on “Publish password”
              below.
            </p>
          </div>
          <div>
            <label htmlFor="hosted-config-security" className={labelCls}>
              Security
            </label>
            <select
              id="hosted-config-security"
              value={configStr("security") || "WPA"}
              onChange={(e) => setConfig("security", e.target.value)}
              className={`${inputCls} mt-2 w-full`}
            >
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Open network (no password)</option>
            </select>
          </div>
        </div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Switch
            checked={config.publishPassword === true}
            onCheckedChange={(checked) => setConfig("publishPassword", checked)}
            aria-label="Publish WiFi password on the public page"
          />
          <span className="text-sm leading-relaxed text-amber-950">
            <span className="font-extrabold">Publish password on the public page.</span> Anyone with
            the link will be able to see and copy it, and the page will show a join QR. Leave this
            off to show only the network name and ask guests to request the password.
          </span>
        </label>
      </div>
    );
  }
  if (type === "event") {
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("startsAt", "Starts", { type: "datetime-local" })}
        {field("endsAt", "Ends", { type: "datetime-local" })}
        {field("venue", "Venue")}
        {field("locationUrl", "Location link (Google Maps etc.)", { type: "url" })}
        {field("hostName", "Host name")}
      </div>
    );
  }
  if (type === "feedback") {
    return (
      <div className="mt-4 space-y-4">
        {field("prompt", "Question for visitors", {
          placeholder: "How was your visit today?",
        })}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold text-[#17142B]">
          <Switch
            checked={config.askContact === true}
            onCheckedChange={(checked) => setConfig("askContact", checked)}
            aria-label="Ask for phone or email on the feedback form"
          />
          Also ask for phone or email (optional for the visitor)
        </label>
        <p className={hintCls}>
          Feedback lands in the inbox below this editor. Nothing is posted publicly.
        </p>
      </div>
    );
  }
  // book
  const services = Array.isArray(config.services) ? (config.services as string[]).join("\n") : "";
  return (
    <div className="mt-4 space-y-4">
      {field("prompt", "Note for visitors", {
        placeholder: "We usually confirm within a few working hours.",
      })}
      <div>
        <label htmlFor="hosted-book-services" className={labelCls}>
          Services people can request
        </label>
        <Textarea
          id="hosted-book-services"
          value={services}
          onChange={(e) =>
            setConfig(
              "services",
              e.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .slice(0, 30),
            )
          }
          rows={4}
          placeholder={"Haircut\nBeard trim\nHair spa"}
          className="mt-2 rounded-xl border-[#DDD6FE] bg-white px-3.5 py-2.5 text-sm font-medium text-[#17142B] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
        />
        <p className={hintCls}>
          One per line. This is a request form, not confirmed booking: you confirm each request
          yourself from the inbox below. No calendar is synced.
        </p>
      </div>
    </div>
  );
}

function ItemsEditor({
  type,
  items,
  itemCap,
  paid,
  onChange,
}: {
  type: HostedType;
  items: DraftItem[];
  itemCap: number;
  paid: boolean;
  onChange: (items: DraftItem[]) => void;
}) {
  const update = (key: string, patch: Partial<DraftItem>) =>
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    onChange(next);
  };
  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))];
  const atCap = items.length >= itemCap;

  return (
    <section className={cardCls} aria-label="Items">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-tight text-[#17142B]">
            {type === "menu" ? "Dishes" : type === "services" ? "Services" : "Offers"}
          </h2>
          <p className="mt-1 text-sm font-medium text-[#6B6584]">
            {items.length} of {paid ? "unlimited" : itemCap} items
            {categories.length > 0 ? ` · ${categories.length} categories` : ""}. Order here is the
            order on the page.
          </p>
        </div>
        <button
          type="button"
          disabled={atCap}
          onClick={() => onChange([...items, blankItem(categories[categories.length - 1] ?? "")])}
          className={`${outlineBtn} inline-flex items-center gap-1.5`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add item
        </button>
      </div>
      {atCap && !paid && (
        <p className="mt-3 rounded-xl bg-[#F4F1FF] px-4 py-3 text-sm font-semibold text-[#4B4566]">
          You have reached the Free limit of {itemCap} items.{" "}
          <Link
            to="/pricing"
            className="font-extrabold text-[#4328D9] underline underline-offset-2"
          >
            Pro (₹149/month)
          </Link>{" "}
          includes unlimited items.
        </p>
      )}

      <div className="mt-5 space-y-3">
        {items.map((item, index) => (
          <div key={item.key} className="rounded-2xl border border-[#E4DEFF] bg-[#FBFAFF] p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor={`${item.key}-category`} className={labelCls}>
                  Category
                </label>
                <Input
                  id={`${item.key}-category`}
                  value={item.category}
                  list="hosted-categories"
                  onChange={(e) => update(item.key, { category: e.target.value.slice(0, 80) })}
                  placeholder={type === "menu" ? "Starters" : "Category"}
                  className={`${inputCls} mt-1.5`}
                />
              </div>
              <div className="lg:col-span-2">
                <label htmlFor={`${item.key}-name`} className={labelCls}>
                  Name
                </label>
                <Input
                  id={`${item.key}-name`}
                  value={item.name}
                  onChange={(e) => update(item.key, { name: e.target.value.slice(0, 160) })}
                  placeholder={type === "menu" ? "Paneer Tikka" : "Item name"}
                  className={`${inputCls} mt-1.5`}
                />
              </div>
              <div>
                <label htmlFor={`${item.key}-price`} className={labelCls}>
                  Price (₹)
                </label>
                <Input
                  id={`${item.key}-price`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={item.price_inr ?? ""}
                  onChange={(e) =>
                    update(item.key, {
                      price_inr: e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="249"
                  className={`${inputCls} mt-1.5`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${item.key}-description`} className={labelCls}>
                  Description <span className="font-semibold text-[#6B6584]">(optional)</span>
                </label>
                <Input
                  id={`${item.key}-description`}
                  value={item.description}
                  onChange={(e) => update(item.key, { description: e.target.value.slice(0, 500) })}
                  className={`${inputCls} mt-1.5`}
                />
              </div>
              <div>
                <label htmlFor={`${item.key}-price-label`} className={labelCls}>
                  Price label <span className="font-semibold text-[#6B6584]">(optional)</span>
                </label>
                <Input
                  id={`${item.key}-price-label`}
                  value={item.price_label}
                  onChange={(e) => update(item.key, { price_label: e.target.value.slice(0, 60) })}
                  placeholder="₹499 onwards"
                  className={`${inputCls} mt-1.5`}
                />
              </div>
              {type === "menu" ? (
                <div>
                  <label htmlFor={`${item.key}-badge`} className={labelCls}>
                    Veg / non-veg
                  </label>
                  <select
                    id={`${item.key}-badge`}
                    value={item.badge}
                    onChange={(e) => update(item.key, { badge: e.target.value })}
                    className={`${inputCls} mt-1.5 w-full`}
                  >
                    <option value="">No mark</option>
                    <option value="veg">Veg</option>
                    <option value="non-veg">Non-veg</option>
                    <option value="egg">Egg</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor={`${item.key}-badge`} className={labelCls}>
                    Tag <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id={`${item.key}-badge`}
                    value={item.badge}
                    onChange={(e) => update(item.key, { badge: e.target.value.slice(0, 40) })}
                    placeholder={type === "offers" ? "50% off" : "Popular"}
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
              )}
              {type === "offers" && (
                <>
                  <div>
                    <label htmlFor={`${item.key}-code`} className={labelCls}>
                      Coupon code
                    </label>
                    <Input
                      id={`${item.key}-code`}
                      value={String(item.config.code ?? "")}
                      onChange={(e) =>
                        update(item.key, {
                          config: { ...item.config, code: e.target.value.slice(0, 40) },
                        })
                      }
                      placeholder="FIRST50"
                      className={`${inputCls} mt-1.5`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${item.key}-valid`} className={labelCls}>
                      Valid until
                    </label>
                    <Input
                      id={`${item.key}-valid`}
                      value={String(item.config.validUntil ?? "")}
                      onChange={(e) =>
                        update(item.key, {
                          config: { ...item.config, validUntil: e.target.value.slice(0, 40) },
                        })
                      }
                      placeholder="31 Dec 2026"
                      className={`${inputCls} mt-1.5`}
                    />
                  </div>
                </>
              )}
              {type === "services" && (
                <div>
                  <label htmlFor={`${item.key}-duration`} className={labelCls}>
                    Duration <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id={`${item.key}-duration`}
                    value={String(item.config.duration ?? "")}
                    onChange={(e) =>
                      update(item.key, {
                        config: { ...item.config, duration: e.target.value.slice(0, 40) },
                      })
                    }
                    placeholder="45 mins"
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#DDD3FF] bg-white px-3.5 text-xs font-extrabold text-[#17142B]">
                <Switch
                  checked={item.available}
                  onCheckedChange={(checked) => update(item.key, { available: checked })}
                  aria-label={`Available: ${item.name || "item"}`}
                />
                {item.available ? "Available" : "Unavailable"}
              </label>
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label={`Move ${item.name || "item"} up`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD3FF] bg-white text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === items.length - 1}
                aria-label={`Move ${item.name || "item"} down`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD3FF] bg-white text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:opacity-40"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((candidate) => candidate.key !== item.key))}
                aria-label={`Remove ${item.name || "item"}`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        <datalist id="hosted-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        {items.length === 0 && (
          <EmptyState
            title="No items yet"
            description={`Add them one by one${type === "menu" ? ", or scan your printed menu above" : ""}.`}
          />
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Menu scan: OCR a photo of the printed menu in the browser, review every
// parsed item, then import into the draft. Nothing is auto-saved or
// auto-published, and the photo is never uploaded or stored.
// ---------------------------------------------------------------------------

const MAX_SCAN_BYTES = 8 * 1024 * 1024;
const MAX_SCAN_PHOTOS = 5;

function scanCounterKey(): string {
  const now = new Date();
  return `qrslice-menu-scans-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
function scansUsed(): number {
  try {
    return Number(window.localStorage.getItem(scanCounterKey())) || 0;
  } catch {
    return 0;
  }
}
function recordScan() {
  try {
    window.localStorage.setItem(scanCounterKey(), String(scansUsed() + 1));
  } catch {
    // Counter is a soft allowance; storage failures never block scanning.
  }
}

function MenuScanPanel({
  plan,
  currentCount,
  itemCap,
  onImport,
}: {
  plan: string;
  currentCount: number;
  itemCap: number;
  onImport: (items: ScannedMenuItem[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [review, setReview] = useState<ScannedMenuItem[] | null>(null);
  const [used, setUsed] = useState(() => (typeof window === "undefined" ? 0 : scansUsed()));
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const allowance = scanAllowance(plan);
  const remaining = Math.max(0, allowance - used);

  async function ocrFiles(files: File[]) {
    const valid = files.filter((file) => {
      if (!["image/jpeg", "image/png"].includes(file.type)) {
        toast.error(`${file.name}: only JPG or PNG menu photos are supported.`);
        return false;
      }
      if (file.size > MAX_SCAN_BYTES) {
        toast.error(`${file.name}: photo must be 8 MB or smaller.`);
        return false;
      }
      return true;
    });
    if (valid.length === 0) return;
    if (valid.length > MAX_SCAN_PHOTOS) {
      toast.error(`Scan at most ${MAX_SCAN_PHOTOS} photos at a time.`);
      return;
    }
    if (valid.length > remaining) {
      toast.error(
        `Your plan includes ${allowance} menu scans a month and ${remaining} remain. Paste the menu text below instead, or upgrade to Pro for ${scanAllowance("pro")} scans.`,
      );
      return;
    }
    setBusy(true);
    setProgress("Loading OCR engine…");
    try {
      // Lazy-loaded so the OCR engine never bloats the dashboard bundle.
      // The photo is processed in this browser and is not uploaded; only
      // the OCR engine files are fetched on first use.
      const tesseract = (await import("tesseract.js")) as unknown as {
        createWorker: (
          langs: string,
          oem?: unknown,
          options?: { logger?: (m: { status: string; progress: number }) => void },
        ) => Promise<{
          recognize: (image: File) => Promise<{ data: { text: string } }>;
          terminate: () => Promise<void>;
        }>;
      };
      const worker = await tesseract.createWorker("eng", undefined, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setProgress(`Reading menu photo… ${Math.round(m.progress * 100)}%`);
          }
        },
      });
      try {
        const texts: string[] = [];
        for (const [index, file] of valid.entries()) {
          setProgress(`Reading photo ${index + 1} of ${valid.length}…`);
          const { data } = await worker.recognize(file);
          texts.push(data.text);
          recordScan();
          setUsed(scansUsed());
        }
        const parsed = parseMenuText(texts.join("\n"));
        if (parsed.length === 0) {
          toast.error(
            "No dishes with prices were found in that photo. Try a straighter, brighter photo, or paste the menu text below.",
          );
          return;
        }
        setReview(parsed);
        toast.success(
          `Found ${parsed.length} items in ${scannedCategoryCount(parsed)} categories. Review each one before importing.`,
        );
      } finally {
        await worker.terminate();
      }
    } catch {
      toast.error(
        "OCR scan could not run in this browser. You can still paste the menu text below and import it the same way.",
      );
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  function parsePaste() {
    const parsed = parseMenuText(pasteText);
    if (parsed.length === 0) {
      toast.error(
        "No dishes with prices were found in that text. One dish per line, price at the end, works best.",
      );
      return;
    }
    setReview(parsed);
  }

  const selected = review?.filter((item) => item.include) ?? [];
  const room = Math.max(0, itemCap - currentCount);

  return (
    <section className={cardCls} aria-label="Scan your printed menu">
      <h2 className="text-lg font-black tracking-tight text-[#17142B]">Scan your printed menu</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#4B4566]">
        Upload a photo of your menu and OCR will draft the dishes, categories and prices for you to
        review. This is OCR text recognition, not AI: it can misread, so nothing is saved or
        published until you check every item and press Save. The photo is processed in your browser
        and is never uploaded or stored.
      </p>
      <p className="mt-2 text-xs font-bold text-[#6B6584]">
        {remaining} of {allowance} scans left this month on your plan
        {isPaid(plan) ? "" : ` · Pro includes ${scanAllowance("pro")}`}. Pasting menu text below
        does not use a scan.
      </p>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <input
          ref={cameraRef}
          type="file"
          accept="image/jpeg,image/png"
          capture="environment"
          className="hidden"
          aria-label="Take a menu photo"
          onChange={(e) => {
            void ocrFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <input
          ref={uploadRef}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          className="hidden"
          aria-label="Upload menu photos"
          onChange={(e) => {
            void ocrFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => cameraRef.current?.click()}
          className={`${primaryBtn} inline-flex items-center gap-2`}
        >
          <Camera className="h-4 w-4" aria-hidden="true" /> Take menu photo
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => uploadRef.current?.click()}
          className={`${outlineBtn} inline-flex items-center gap-2`}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" /> Upload menu photos
        </button>
        {busy && (
          <p role="status" className="flex min-h-11 items-center text-sm font-bold text-[#4328D9]">
            {progress || "Scanning…"}
          </p>
        )}
      </div>
      <p className={hintCls}>
        JPG or PNG, up to 8 MB each, up to {MAX_SCAN_PHOTOS} photos. English menus read best.
      </p>

      <div className="mt-5">
        <label htmlFor="menu-paste" className={labelCls}>
          Or paste menu text
        </label>
        <Textarea
          id="menu-paste"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value.slice(0, 20000))}
          rows={5}
          placeholder={"STARTERS\nPaneer Tikka 249\nChicken 65 Rs. 299"}
          className="mt-2 rounded-xl border-[#DDD6FE] bg-white px-3.5 py-2.5 text-sm font-medium text-[#17142B] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
        />
        <button
          type="button"
          onClick={parsePaste}
          disabled={!pasteText.trim()}
          className={`${outlineBtn} mt-2.5`}
        >
          Parse pasted menu
        </button>
      </div>

      {review && (
        <div className="mt-6 rounded-2xl border border-[#DDD3FF] bg-[#FBFAFF] p-4">
          <h3 className="font-black text-[#17142B]">
            Review scanned items ({selected.length} of {review.length} selected)
          </h3>
          <p className="mt-1 text-sm font-medium text-[#4B4566]">
            Fix names, categories and prices, untick anything wrong, then import into your draft
            below. Importing does not save or publish.
            {selected.length > room &&
              ` Your page has room for ${room} more items on your plan, so import will take the first ${room}.`}
          </p>
          <div className="mt-4 space-y-2.5">
            {review.map((item, index) => (
              <div
                key={index}
                className="grid items-end gap-2.5 rounded-xl border border-[#E4DEFF] bg-white p-3 sm:grid-cols-[auto_1fr_1fr_7rem_8rem]"
              >
                <label className="flex min-h-11 items-center gap-2 text-xs font-extrabold text-[#17142B]">
                  <input
                    type="checkbox"
                    checked={item.include}
                    onChange={(e) =>
                      setReview(
                        review.map((r, i) =>
                          i === index ? { ...r, include: e.target.checked } : r,
                        ),
                      )
                    }
                    className="h-5 w-5 rounded accent-[#5738F5]"
                    aria-label={`Include ${item.name}`}
                  />
                  Include
                </label>
                <div>
                  <label htmlFor={`scan-name-${index}`} className={labelCls}>
                    Dish
                  </label>
                  <Input
                    id={`scan-name-${index}`}
                    value={item.name}
                    onChange={(e) =>
                      setReview(
                        review.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)),
                      )
                    }
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label htmlFor={`scan-category-${index}`} className={labelCls}>
                    Category
                  </label>
                  <Input
                    id={`scan-category-${index}`}
                    value={item.category}
                    onChange={(e) =>
                      setReview(
                        review.map((r, i) =>
                          i === index ? { ...r, category: e.target.value } : r,
                        ),
                      )
                    }
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label htmlFor={`scan-price-${index}`} className={labelCls}>
                    Price (₹)
                  </label>
                  <Input
                    id={`scan-price-${index}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={item.price_inr ?? ""}
                    onChange={(e) =>
                      setReview(
                        review.map((r, i) =>
                          i === index
                            ? {
                                ...r,
                                price_inr: e.target.value === "" ? null : Number(e.target.value),
                              }
                            : r,
                        ),
                      )
                    }
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label htmlFor={`scan-badge-${index}`} className={labelCls}>
                    Veg / non-veg
                  </label>
                  <select
                    id={`scan-badge-${index}`}
                    value={item.badge}
                    onChange={(e) =>
                      setReview(
                        review.map((r, i) =>
                          i === index
                            ? { ...r, badge: e.target.value as ScannedMenuItem["badge"] }
                            : r,
                        ),
                      )
                    }
                    className={`${inputCls} mt-1 w-full`}
                  >
                    <option value="">No mark</option>
                    <option value="veg">Veg</option>
                    <option value="non-veg">Non-veg</option>
                    <option value="egg">Egg</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={selected.length === 0 || room === 0}
              onClick={() => {
                onImport(selected.slice(0, room));
                setReview(null);
                setPasteText("");
                toast.success("Items added to your draft below. Review, then press Save.");
              }}
              className={primaryBtn}
            >
              Import {Math.min(selected.length, room)} items into draft
            </button>
            <button type="button" onClick={() => setReview(null)} className={outlineBtn}>
              Discard scan
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function SubmissionsInbox({
  type,
  submissions,
}: {
  type: HostedType;
  submissions: HostedSubmissionRow[];
}) {
  const profile = useProfile();
  const qc = useQueryClient();
  async function setStatus(id: string, status: string) {
    const result = await updateHostedSubmission({
      data: { profileId: profile.id, id, status },
    }).catch(() => ({ ok: false }));
    if (result.ok) {
      await qc.invalidateQueries({ queryKey: ["hosted-pages", profile.id] });
    } else {
      toast.error("Could not update. Try again.");
    }
  }
  return (
    <section className={cardCls} aria-label="Inbox">
      <h2 className="text-lg font-black tracking-tight text-[#17142B]">
        {type === "book" ? "Booking requests" : "Feedback inbox"}
      </h2>
      <p className="mt-1 text-sm font-medium text-[#6B6584]">
        {type === "book"
          ? "Requests are not confirmed bookings. Contact the person to confirm, then mark the request done."
          : "Only you can see this feedback. It is never posted publicly."}
      </p>
      {submissions.length === 0 ? (
        <EmptyState
          className="mt-4"
          title="Nothing here yet"
          description={`Share your page link or QR to start receiving ${type === "book" ? "requests" : "feedback"}.`}
        />
      ) : (
        <ul className="mt-4 space-y-3">
          {submissions.map((submission) => (
            <li
              key={submission.id}
              className="rounded-2xl border border-[#E4DEFF] bg-[#FBFAFF] p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-[#17142B]">
                  {submission.name || "Anonymous"}
                </span>
                {submission.rating != null && (
                  <span className="rounded-full bg-[#EEEAFE] px-2.5 py-0.5 text-xs font-extrabold text-[#4328D9]">
                    {submission.rating}/5 stars
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    submission.status === "new"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-[#EEEAFE] text-[#4B4566]"
                  }`}
                >
                  {submission.status}
                </span>
                <span className="text-xs font-medium text-[#6B6584]">
                  {new Date(submission.created_at).toLocaleString("en-IN")}
                </span>
              </div>
              {(submission.service || submission.preferred_at || submission.contact) && (
                <p className="mt-2 text-sm font-semibold text-[#4B4566]">
                  {[
                    submission.service,
                    submission.preferred_at
                      ? new Date(submission.preferred_at).toLocaleString("en-IN")
                      : "",
                    submission.contact,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {submission.message && (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#17142B]">
                  {submission.message}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {submission.status !== "read" && (
                  <button
                    type="button"
                    onClick={() => void setStatus(submission.id, "read")}
                    className={outlineBtn}
                  >
                    Mark read
                  </button>
                )}
                {submission.status !== "archived" && (
                  <button
                    type="button"
                    onClick={() => void setStatus(submission.id, "archived")}
                    className={outlineBtn}
                  >
                    Archive
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
