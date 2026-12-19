import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import QRCode from "qrcode";
import {
  Link as LinkIcon,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Download,
  Share2,
  Sliders,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { downloadDataUrl } from "@/components/qr/qr-utils";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { isSafeUrl } from "@/lib/validation";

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
  slug: string;
}

const PRESETS: UtmPreset[] = [
  {
    name: "Instagram Bio",
    source: "instagram",
    medium: "bio",
    campaign: "profile_link",
    slug: "ig-bio",
  },
  {
    name: "YouTube Description",
    source: "youtube",
    medium: "video_desc",
    campaign: "channel_traffic",
    slug: "yt-desc",
  },
  {
    name: "TikTok Bio",
    source: "tiktok",
    medium: "bio",
    campaign: "short_video",
    slug: "tiktok-bio",
  },
  {
    name: "Newsletter",
    source: "newsletter",
    medium: "email",
    campaign: "weekly_drop",
    slug: "weekly-letter",
  },
  {
    name: "Print QR / Merch",
    source: "flyer",
    medium: "print_qr",
    campaign: "offline_event",
    slug: "event-qr",
  },
  {
    name: "X / Twitter Post",
    source: "twitter",
    medium: "social",
    campaign: "tweet_thread",
    slug: "x-post",
  },
];

function sanitizeParam(val: string, autoLowercase: boolean) {
  let cleaned = val.trim();
  if (autoLowercase) cleaned = cleaned.toLowerCase();
  return cleaned.replace(/\s+/g, "_");
}

export function UtmBuilderTool() {
  const [baseUrl, setBaseUrl] = useState("https://mycreatorstore.com/promo");
  const [source, setSource] = useState("instagram");
  const [medium, setMedium] = useState("bio");
  const [campaign, setCampaign] = useState("spring_launch");
  const [term, setTerm] = useState("");
  const [content, setContent] = useState("");
  const [customSlug, setCustomSlug] = useState("spring-deal");
  const [shortDomain, setShortDomain] = useState<"qrslice.link" | "qrs.lc">("qrslice.link");
  const [autoLowercase, setAutoLowercase] = useState(true);

  // QR state
  const [qrColor, setQrColor] = useState("#2E1065");
  const [qrBgColor, setQrBgColor] = useState("#FFFFFF");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // Feedback states
  const [urlCopied, setUrlCopied] = useState(false);
  const [shortCopied, setShortCopied] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);

  // Build full validated URL
  const { finalUrl, isValidUrl } = useMemo(() => {
    const raw = baseUrl.trim();
    if (!raw) return { finalUrl: "", isValidUrl: false };

    let normalized = raw;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }

    try {
      const urlObj = new URL(normalized);
      if (!isSafeUrl(urlObj.toString())) {
        return { finalUrl: "", isValidUrl: false };
      }

      const s = sanitizeParam(source, autoLowercase);
      const m = sanitizeParam(medium, autoLowercase);
      const c = sanitizeParam(campaign, autoLowercase);
      const t = sanitizeParam(term, autoLowercase);
      const cn = sanitizeParam(content, autoLowercase);

      if (s) urlObj.searchParams.set("utm_source", s);
      if (m) urlObj.searchParams.set("utm_medium", m);
      if (c) urlObj.searchParams.set("utm_campaign", c);
      if (t) urlObj.searchParams.set("utm_term", t);
      if (cn) urlObj.searchParams.set("utm_content", cn);

      return { finalUrl: urlObj.toString(), isValidUrl: true };
    } catch {
      return { finalUrl: normalized, isValidUrl: false };
    }
  }, [baseUrl, source, medium, campaign, term, content, autoLowercase]);

  // Simulated short link
  const simulatedShortUrl = useMemo(() => {
    const cleanSlug =
      customSlug
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .toLowerCase() || "promo";
    return `https://${shortDomain}/${cleanSlug}`;
  }, [shortDomain, customSlug]);

  // Generate QR code whenever finalUrl or colors change
  useEffect(() => {
    let alive = true;
    const target = finalUrl || "https://qrslice.com";

    QRCode.toDataURL(target, {
      width: 600,
      margin: 2,
      color: {
        dark: qrColor,
        light: qrBgColor,
      },
      errorCorrectionLevel: "H",
    })
      .then((uri) => {
        if (alive) setQrDataUrl(uri);
      })
      .catch(() => {
        if (alive) setQrDataUrl(null);
      });

    return () => {
      alive = false;
    };
  }, [finalUrl, qrColor, qrBgColor]);

  // Preset application
  const applyPreset = (preset: UtmPreset) => {
    setSource(preset.source);
    setMedium(preset.medium);
    setCampaign(preset.campaign);
    setCustomSlug(preset.slug);
    toast.success(`Applied "${preset.name}" preset!`);
  };

  const copyUrl = async () => {
    if (!finalUrl) return;
    try {
      await navigator.clipboard.writeText(finalUrl);
      setUrlCopied(true);
      toast.success("Campaign URL copied to clipboard!");
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      toast.error("Failed to copy URL.");
    }
  };

  const copyShortUrl = async () => {
    try {
      await navigator.clipboard.writeText(simulatedShortUrl);
      setShortCopied(true);
      toast.success("Short link copied to clipboard!");
      setTimeout(() => setShortCopied(false), 2000);
    } catch {
      toast.error("Failed to copy short link.");
    }
  };

  const copyQrImage = async () => {
    if (!qrDataUrl) return;
    try {
      if (
        typeof window !== "undefined" &&
        "ClipboardItem" in window &&
        navigator.clipboard?.write
      ) {
        const res = await fetch(qrDataUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
        setQrCopied(true);
        toast.success("QR code image copied to clipboard!");
        setTimeout(() => setQrCopied(false), 2000);
        return;
      }
    } catch {
      // fallback
    }
    try {
      await navigator.clipboard.writeText(qrDataUrl);
      setQrCopied(true);
      toast.success("QR Data URI copied to clipboard!");
      setTimeout(() => setQrCopied(false), 2000);
    } catch {
      toast.error("Failed to copy QR code.");
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    downloadDataUrl(qrDataUrl, "qrslice-campaign-qr.png");
    toast.success("High-res campaign QR downloaded!");
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="utm-builder" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Tool • No Sign-up Required
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl">
              UTM Campaign Builder & Short Link Simulator
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Generate clean campaign URLs, validate UTM tags in real-time, simulate custom short
              links, and preview instant QR codes for your marketing.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-6xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Column: Form & Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm space-y-7">
                {/* Preset Chips */}
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                    <span>Quick Presets</span>
                    <span className="text-[11px] font-normal normal-case text-primary">
                      1-Click Population
                    </span>
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="rounded-xl border border-border/80 bg-pale/40 px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:bg-pale active:scale-95"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Base URL */}
                <div className="space-y-2">
                  <Label
                    htmlFor="base-url"
                    className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Target Website / Destination URL <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="base-url"
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://yourstore.com/summer-sale"
                    className="h-12 rounded-xl text-sm"
                  />
                  {!isValidUrl && baseUrl.trim() && (
                    <p className="text-xs text-destructive">
                      Please enter a valid web URL (e.g. yoursite.com or https://yoursite.com).
                    </p>
                  )}
                </div>

                {/* UTM Parameters Grid */}
                <div className="space-y-4 border-t border-border pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Campaign Tracking Parameters
                    </span>
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="utm-auto-lowercase"
                        className="text-xs text-muted-foreground font-normal cursor-pointer"
                      >
                        Auto-lowercase & clean
                      </Label>
                      <Switch
                        id="utm-auto-lowercase"
                        checked={autoLowercase}
                        onCheckedChange={setAutoLowercase}
                        aria-label="Toggle auto lowercase"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="utm-source" className="text-xs font-semibold text-foreground">
                        Campaign Source (`utm_source`) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="utm-source"
                        value={source}
                        onChange={(e) => setSource(e.target.value)}
                        placeholder="instagram, youtube, google"
                        className="rounded-xl text-xs h-10"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Where the traffic originates.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="utm-medium" className="text-xs font-semibold text-foreground">
                        Campaign Medium (`utm_medium`) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="utm-medium"
                        value={medium}
                        onChange={(e) => setMedium(e.target.value)}
                        placeholder="bio, reel, video_desc, email"
                        className="rounded-xl text-xs h-10"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Marketing medium or channel.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="utm-campaign"
                        className="text-xs font-semibold text-foreground"
                      >
                        Campaign Name (`utm_campaign`) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="utm-campaign"
                        value={campaign}
                        onChange={(e) => setCampaign(e.target.value)}
                        placeholder="spring_launch, black_friday"
                        className="rounded-xl text-xs h-10"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        The specific promotion or promo code.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="utm-term" className="text-xs font-semibold text-foreground">
                        Campaign Term (`utm_term`){" "}
                        <span className="text-muted-foreground font-normal">(Optional)</span>
                      </Label>
                      <Input
                        id="utm-term"
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                        placeholder="creator_tools, link_in_bio"
                        className="rounded-xl text-xs h-10"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Paid search keywords or tags.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="utm-content" className="text-xs font-semibold text-foreground">
                      Campaign Content (`utm_content`){" "}
                      <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <Input
                      id="utm-content"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="hero_banner, video_outro_button"
                      className="rounded-xl text-xs h-10"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Distinguishes multiple links in the same video or post.
                    </p>
                  </div>
                </div>

                {/* Short Link Simulator Slug */}
                <div className="border-t border-border pt-6 space-y-3">
                  <Label
                    htmlFor="utm-custom-slug"
                    className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between"
                  >
                    <span>Branded Short Link Simulator</span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-semibold text-primary border-primary/30"
                    >
                      Live Preview
                    </Badge>
                  </Label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex items-center rounded-xl border border-border bg-pale/40 px-3 py-2 text-xs font-semibold text-violet-ink">
                      <button
                        type="button"
                        onClick={() => setShortDomain("qrslice.link")}
                        className={`px-2 py-1 rounded-lg transition ${
                          shortDomain === "qrslice.link"
                            ? "bg-primary text-white"
                            : "hover:text-primary"
                        }`}
                      >
                        qrslice.link
                      </button>
                      <span className="mx-1 text-muted-foreground">/</span>
                      <button
                        type="button"
                        onClick={() => setShortDomain("qrs.lc")}
                        className={`px-2 py-1 rounded-lg transition ${
                          shortDomain === "qrs.lc" ? "bg-primary text-white" : "hover:text-primary"
                        }`}
                      >
                        qrs.lc
                      </button>
                    </div>
                    <div className="flex-1 w-full min-w-0">
                      <Input
                        id="utm-custom-slug"
                        value={customSlug}
                        onChange={(e) => setCustomSlug(e.target.value)}
                        placeholder="custom-deal-slug"
                        className="rounded-xl text-xs h-10 font-mono"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Simulate your custom branded link. Real QRslice smart links auto-forward to your
                    campaign URL while logging click-through metrics.
                  </p>
                </div>
              </div>

              {/* Right Column: Previews & Copy Actions (5 cols) */}
              <div className="lg:col-span-5 min-w-0 space-y-6">
                {/* Full URL Live Preview Card */}
                <div className="rounded-3xl border-2 border-primary/80 bg-card p-6 shadow-xl shadow-primary/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Generated Campaign URL
                    </span>
                    <Badge className="rounded-full bg-success/10 text-success text-[10px] font-bold border-0">
                      Ready to Share
                    </Badge>
                  </div>

                  {/* Color-Coded Syntax Pills */}
                  <div className="rounded-2xl border border-border bg-pale/30 p-3 font-mono text-xs break-all max-h-36 overflow-y-auto leading-relaxed">
                    {finalUrl ? (
                      <div>
                        <span className="text-foreground font-semibold">{baseUrl}</span>
                        {source && (
                          <span className="text-primary font-medium">
                            ?utm_source={sanitizeParam(source, autoLowercase)}
                          </span>
                        )}
                        {medium && (
                          <span className="text-emerald-600 font-medium">
                            &utm_medium={sanitizeParam(medium, autoLowercase)}
                          </span>
                        )}
                        {campaign && (
                          <span className="text-amber-600 font-medium">
                            &utm_campaign={sanitizeParam(campaign, autoLowercase)}
                          </span>
                        )}
                        {term && (
                          <span className="text-blue-600 font-medium">
                            &utm_term={sanitizeParam(term, autoLowercase)}
                          </span>
                        )}
                        {content && (
                          <span className="text-purple-600 font-medium">
                            &utm_content={sanitizeParam(content, autoLowercase)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">
                        Enter destination URL to generate link...
                      </span>
                    )}
                  </div>

                  {/* Copy Full URL Button */}
                  <Button
                    type="button"
                    onClick={copyUrl}
                    disabled={!finalUrl}
                    className="w-full rounded-2xl py-5 font-semibold shadow-md shadow-primary/20"
                  >
                    {urlCopied ? (
                      <>
                        <Check className="mr-2 h-4 w-4 text-white" />
                        Copied Campaign URL!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy Full Campaign URL
                      </>
                    )}
                  </Button>
                </div>

                {/* Simulated Short Link Card */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <LinkIcon className="h-3.5 w-3.5 text-primary" />
                      Simulated Short Link
                    </span>
                    <span className="text-[10px] font-bold text-violet-ink bg-lavender px-2 py-0.5 rounded-full">
                      Shorter & Cleaner
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-border bg-pale/40 px-3.5 py-2.5 font-mono text-xs text-foreground">
                    <span className="truncate">{simulatedShortUrl}</span>
                  </div>

                  <Button
                    type="button"
                    onClick={copyShortUrl}
                    variant="outline"
                    className="w-full rounded-xl py-4 text-xs font-semibold"
                  >
                    {shortCopied ? (
                      <>
                        <Check className="mr-2 h-3.5 w-3.5 text-success" />
                        Copied Short Link!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-3.5 w-3.5" />
                        Copy Simulated Short Link
                      </>
                    )}
                  </Button>
                </div>

                {/* Dynamic QR Preview Card */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm text-center space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block text-left">
                    Instant Campaign QR Code
                  </span>

                  <div className="flex justify-center">
                    <div className="flex h-44 w-44 items-center justify-center rounded-2xl border border-border/80 bg-white p-3 shadow-inner">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Campaign QR Code Preview"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="h-full w-full bg-pale animate-pulse rounded-lg" />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      onClick={downloadQr}
                      disabled={!qrDataUrl}
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs font-semibold"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Download PNG
                    </Button>
                    <Button
                      type="button"
                      onClick={copyQrImage}
                      disabled={!qrDataUrl}
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs font-semibold"
                    >
                      {qrCopied ? (
                        <Check className="mr-1.5 h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {qrCopied ? "Copied" : "Copy QR"}
                    </Button>
                  </div>
                </div>

                {/* Persistent Conversion Card */}
                <div className="rounded-3xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Ready to track real-time creator analytics?
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    With a free QRslice dynamic link, you can see total clicks, country breakdowns,
                    and referrer sources in real-time, plus sell digital downloads with 0% fees.
                  </p>
                  <Button
                    asChild
                    className="w-full rounded-2xl py-5 font-semibold shadow-md shadow-primary/20"
                  >
                    <Link to="/sign-up">
                      Claim Your Dynamic Page Free
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Educational Guide Section */}
        <section className="border-t border-border bg-pale/30 py-16">
          <div className="container-app max-w-4xl">
            <h2 className="text-2xl font-bold text-violet-ink sm:text-3xl text-center mb-10">
              UTM Best Practices for Modern Creators
            </h2>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-sm font-bold text-violet-ink">Keep Parameters Consistent</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Always use lowercase and underscores (e.g. `youtube` instead of `YouTube`). Mixed
                  casing splits your analytics into multiple rows in Google Analytics and dashboard
                  reports.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-sm font-bold text-violet-ink">Differentiate Placements</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Use `utm_medium` to distinguish between `bio`, `reel`, `story`, and `video_desc`.
                  This reveals which post format delivers the highest conversion rate.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-sm font-bold text-violet-ink">Shorten for Clean Bios</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Long URLs with 5 UTM parameters look messy and get cut off on mobile devices. Use
                  dynamic smart links like QRslice to maintain high aesthetics while preserving full
                  attribution.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16 bg-pale/30">
          <div className="container-app max-w-4xl">
            <RelatedTools currentToolId="utm-builder" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
