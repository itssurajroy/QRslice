import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Copy, Check, ExternalLink, RotateCcw, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PanelPending } from "@/components/PanelPending";
import { SharedQrPreview } from "@/components/qr/SharedQrComponents";
import { qrSize } from "@/lib/access";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import { isSafeUrl } from "@/lib/validation";
import {
  cardCls,
  FieldError,
  InfoCard,
  inputCls,
  labelCls,
  ToolHero,
  toolFont,
  useToolPlan,
} from "@/components/tools/qr-tool-kit";

export const Route = createFileRoute("/tools/utm-builder")({
  head: () => buildToolHead("utm-builder"),
  pendingComponent: PanelPending,
  component: UtmBuilderTool,
});

interface UtmPreset {
  name: string;
  source: string;
  medium: string;
  campaign: string;
}

const PRESETS: UtmPreset[] = [
  { name: "Instagram bio", source: "instagram", medium: "bio", campaign: "profile_link" },
  {
    name: "YouTube description",
    source: "youtube",
    medium: "video_desc",
    campaign: "channel_traffic",
  },
  { name: "Newsletter", source: "newsletter", medium: "email", campaign: "weekly_drop" },
  { name: "Print QR / merch", source: "flyer", medium: "print_qr", campaign: "offline_event" },
  { name: "X post", source: "twitter", medium: "social", campaign: "tweet_thread" },
  { name: "WhatsApp share", source: "whatsapp", medium: "share", campaign: "community_post" },
];

const DEFAULTS = {
  baseUrl: "https://qrslice.com/pricing",
  source: "instagram",
  medium: "bio",
  campaign: "spring_launch",
  term: "",
  content: "",
};

function sanitizeParam(val: string, autoLowercase: boolean) {
  let cleaned = val.trim();
  if (autoLowercase) cleaned = cleaned.toLowerCase();
  return cleaned.replace(/\s+/g, "_");
}

export function UtmBuilderTool() {
  useToolOpen("utm-builder");
  const { premium, watermark } = useToolPlan();
  const [baseUrl, setBaseUrl] = useState(DEFAULTS.baseUrl);
  const [source, setSource] = useState(DEFAULTS.source);
  const [medium, setMedium] = useState(DEFAULTS.medium);
  const [campaign, setCampaign] = useState(DEFAULTS.campaign);
  const [term, setTerm] = useState(DEFAULTS.term);
  const [content, setContent] = useState(DEFAULTS.content);
  const [autoLowercase, setAutoLowercase] = useState(true);
  const [urlCopied, setUrlCopied] = useState(false);

  const params = useMemo(
    () => ({
      utm_source: sanitizeParam(source, autoLowercase),
      utm_medium: sanitizeParam(medium, autoLowercase),
      utm_campaign: sanitizeParam(campaign, autoLowercase),
      utm_term: sanitizeParam(term, autoLowercase),
      utm_content: sanitizeParam(content, autoLowercase),
    }),
    [source, medium, campaign, term, content, autoLowercase],
  );

  const { finalUrl, urlError } = useMemo(() => {
    const raw = baseUrl.trim();
    if (!raw) return { finalUrl: "", urlError: "Enter the destination page address." };
    if (/^http:\/\//i.test(raw) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(raw)) {
      return {
        finalUrl: "",
        urlError:
          "Use the https version of the address. Plain http links are blocked by most browsers and analytics tools.",
      };
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let urlObj: URL;
    try {
      urlObj = new URL(normalized);
    } catch {
      return {
        finalUrl: "",
        urlError: "That does not look like a valid web address. Example: yoursite.com/summer-sale",
      };
    }
    if (!urlObj.hostname.includes(".") && urlObj.hostname !== "localhost") {
      return {
        finalUrl: "",
        urlError: "Enter a full domain, for example yoursite.com — not just a page name.",
      };
    }
    if (!isSafeUrl(urlObj.toString())) {
      return {
        finalUrl: "",
        urlError: "Enter a valid public https address without a username or password in it.",
      };
    }
    // Existing query parameters are kept; UTM values replace any already present.
    // The #fragment stays at the end, after the query string.
    for (const [key, value] of Object.entries(params)) {
      if (value) urlObj.searchParams.set(key, value);
      else urlObj.searchParams.delete(key);
    }
    return { finalUrl: urlObj.toString(), urlError: null };
  }, [baseUrl, params]);

  const missingRequired = [
    !params.utm_source && "source",
    !params.utm_medium && "medium",
    !params.utm_campaign && "campaign",
  ].filter(Boolean) as string[];

  const ready = Boolean(finalUrl) && missingRequired.length === 0;
  const disabledReason = urlError
    ? urlError
    : missingRequired.length > 0
      ? `Add the required ${missingRequired.join(", ")} value${missingRequired.length > 1 ? "s" : ""} to finish the campaign link.`
      : null;

  const applyPreset = (preset: UtmPreset) => {
    setSource(preset.source);
    setMedium(preset.medium);
    setCampaign(preset.campaign);
    toast.success(`Applied the “${preset.name}” preset`);
  };

  const resetAll = () => {
    setBaseUrl(DEFAULTS.baseUrl);
    setSource(DEFAULTS.source);
    setMedium(DEFAULTS.medium);
    setCampaign(DEFAULTS.campaign);
    setTerm(DEFAULTS.term);
    setContent(DEFAULTS.content);
    toast.success("Builder reset to the example values");
  };

  const copyUrl = async () => {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(finalUrl);
      setUrlCopied(true);
      trackToolEvent("utm-builder", "copy");
      toast.success("Campaign URL copied to clipboard");
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      toast.error("Copy failed in this browser. Select the URL and copy it manually.");
    }
  };

  const paramField = (
    id: string,
    label: string,
    value: string,
    setter: (v: string) => void,
    placeholder: string,
    help: string,
    required: boolean,
  ) => (
    <div>
      <Label htmlFor={id} className={labelCls}>
        {label}{" "}
        {required ? (
          <span className="text-red-700">*</span>
        ) : (
          <span className="font-medium text-[#6B6584]">(optional)</span>
        )}
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => setter(e.target.value)}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={100}
        aria-invalid={required && !sanitizeParam(value, autoLowercase)}
        aria-describedby={`${id}-help${required && !sanitizeParam(value, autoLowercase) ? ` ${id}-error` : ""}`}
        className={`${inputCls} mt-2`}
      />
      <p id={`${id}-help`} className="mt-1.5 text-xs font-medium leading-relaxed text-[#4B4566]">
        {help}
      </p>
      {required && !sanitizeParam(value, autoLowercase) && (
        <div id={`${id}-error`}>
          <FieldError>This field is required for useful campaign reports.</FieldError>
        </div>
      )}
    </div>
  );

  return (
    <div className={`min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased ${toolFont}`}>
      <ToolJsonLd toolId="utm-builder" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="UTM Campaign Builder"
          subtitle="Build a correctly encoded campaign URL, then download a QR code for the same link."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className={`space-y-7 lg:col-span-7 ${cardCls}`}>
                <div>
                  <span id="utm-presets-label" className={labelCls}>
                    Quick presets
                  </span>
                  <div
                    role="group"
                    aria-labelledby="utm-presets-label"
                    className="mt-3 flex flex-wrap gap-2.5"
                  >
                    {PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        aria-pressed={
                          source === p.source && medium === p.medium && campaign === p.campaign
                        }
                        onClick={() => applyPreset(p)}
                        className={`min-h-11 rounded-xl px-4 py-2.5 text-xs font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 active:scale-95 ${
                          source === p.source && medium === p.medium && campaign === p.campaign
                            ? "bg-[#5738F5] text-white shadow-sm"
                            : "bg-[#EEEAFE] text-[#4328D9] hover:bg-[#DDD6FE]"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#EEEAFE] px-4 py-2.5 text-xs font-extrabold text-[#4B4566] outline-none transition hover:border-[#DDD6FE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="base-url" className={labelCls}>
                    Destination page address <span className="text-red-700">*</span>
                  </Label>
                  <Input
                    id="base-url"
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://yourstore.com/summer-sale"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-invalid={Boolean(urlError && baseUrl.trim())}
                    aria-describedby={
                      urlError && baseUrl.trim() ? "base-url-error" : "base-url-hint"
                    }
                    className={`${inputCls} mt-2 h-14 text-base`}
                  />
                  <p
                    id="base-url-hint"
                    className="mt-2 text-xs font-medium leading-relaxed text-[#4B4566]"
                  >
                    Existing parameters in the address are kept. UTM values below replace any
                    already present, and special characters are encoded for you.
                  </p>
                  {urlError && baseUrl.trim() && (
                    <div id="base-url-error">
                      <FieldError>{urlError}</FieldError>
                    </div>
                  )}
                </div>

                <div className="space-y-5 border-t border-[#EEEAFE] pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className={labelCls}>Campaign parameters</span>
                    <div className="flex items-center gap-2.5">
                      <Label
                        htmlFor="utm-auto-lowercase"
                        className="cursor-pointer text-xs font-bold text-[#4B4566]"
                      >
                        Lowercase and replace spaces with _
                      </Label>
                      <Switch
                        id="utm-auto-lowercase"
                        checked={autoLowercase}
                        onCheckedChange={setAutoLowercase}
                        aria-label="Toggle auto lowercase"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {paramField(
                      "utm-source",
                      "Source (utm_source)",
                      source,
                      setSource,
                      "instagram, youtube, google",
                      "Where the traffic comes from.",
                      true,
                    )}
                    {paramField(
                      "utm-medium",
                      "Medium (utm_medium)",
                      medium,
                      setMedium,
                      "bio, reel, video_desc, email",
                      "The channel or placement type.",
                      true,
                    )}
                    {paramField(
                      "utm-campaign",
                      "Campaign (utm_campaign)",
                      campaign,
                      setCampaign,
                      "spring_launch, black_friday",
                      "The specific promotion or launch.",
                      true,
                    )}
                    {paramField(
                      "utm-term",
                      "Term (utm_term)",
                      term,
                      setTerm,
                      "creator_tools",
                      "Paid-search keyword or tag.",
                      false,
                    )}
                  </div>
                  {paramField(
                    "utm-content",
                    "Content (utm_content)",
                    content,
                    setContent,
                    "hero_banner, video_outro_button",
                    "Tells apart two links in the same post or video.",
                    false,
                  )}
                </div>

                <div className="rounded-2xl bg-[#EEEAFE] p-5">
                  <p className="text-sm font-extrabold text-[#17142B]">
                    Want a short link instead of a long campaign URL?
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">
                    This builder only creates the full URL — it does not create or reserve any short
                    link, and a made-up short address would not redirect anywhere. For a short,
                    trackable link, use a QRslice page or a dynamic link from your dashboard
                    (dynamic short links are a Business feature).
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    className="mt-4 min-h-12 w-full rounded-xl border-[#DDD6FE] bg-white px-6 py-3.5 text-center font-extrabold text-[#4328D9] outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 sm:w-auto"
                  >
                    <Link to="/pricing">
                      Compare plans
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="min-w-0 space-y-6 lg:col-span-5">
                <div className="rounded-2xl border-2 border-[#5738F5] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-black uppercase tracking-widest text-[#4328D9]">
                      Your campaign URL
                    </span>
                    <span
                      className={`rounded-xl px-3 py-1 text-[11px] font-black ${
                        ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {ready ? "Ready to share" : "Not finished yet"}
                    </span>
                  </div>

                  <div className="mt-4 max-h-40 overflow-y-auto break-all rounded-2xl bg-[#EEEAFE]/50 p-4 font-mono text-xs leading-relaxed text-[#17142B]">
                    {finalUrl || "Enter a destination address to build the link."}
                  </div>

                  {finalUrl && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {Object.entries(params)
                        .filter(([, value]) => value)
                        .map(([key, value]) => (
                          <li
                            key={key}
                            className="rounded-xl bg-[#EEEAFE] px-3 py-1.5 font-mono text-[11px] font-bold text-[#4328D9]"
                          >
                            {key}={value}
                          </li>
                        ))}
                    </ul>
                  )}

                  {finalUrl.length > 2000 && (
                    <p className="mt-3 text-xs font-bold text-amber-800">
                      This URL is over 2,000 characters. Some apps and QR scanners handle very long
                      links poorly — shorten the destination or parameter values.
                    </p>
                  )}

                  <Button
                    type="button"
                    onClick={copyUrl}
                    disabled={!ready}
                    className="mt-5 min-h-14 w-full gap-2 rounded-xl bg-[#5738F5] px-5 py-3.5 text-base font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {urlCopied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                    {urlCopied ? "Copied campaign URL" : "Copy campaign URL"}
                  </Button>

                  {ready && (
                    <a
                      href={finalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                    >
                      Test the link in a new tab
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <SharedQrPreview
                  toolSlug="utm-builder"
                  payload={ready ? finalUrl : ""}
                  darkColor="#17142B"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="M"
                  watermark={watermark}
                  exportWidth={qrSize(premium ? "pro" : "free")}
                  disabledReason={ready ? null : disabledReason}
                  emptyHint="Finish the campaign link and its QR code will appear here."
                  fileNamePrefix="qrslice-campaign-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              <InfoCard title="Keep values consistent">
                Analytics treats “YouTube” and “youtube” as different sources. Lowercase with
                underscores keeps every report row clean and comparable.
              </InfoCard>
              <InfoCard title="Separate placements">
                Use medium to tell bio, reel, story and video description apart, so you can see
                which placement actually sends people.
              </InfoCard>
              <InfoCard title="Tag only outbound links">
                Add UTM parameters to links you share on other platforms. Tagging links inside your
                own site overwrites the original campaign in reports.
              </InfoCard>
            </div>

            <div className="mt-12">
              <ToolGuide toolId="utm-builder" />
              <RelatedTools currentToolId="utm-builder" />
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
