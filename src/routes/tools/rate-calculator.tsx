import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { Copy, Check, ArrowRight, ShieldCheck, CheckCircle2, FileText } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";

export const Route = createFileRoute("/tools/rate-calculator")({
  head: () => buildToolHead("rate-calculator"),
  pendingComponent: PanelPending,
  component: RateCalculatorTool,
});

type Platform = "youtube" | "instagram" | "tiktok" | "twitter" | "linkedin" | "newsletter";
type Niche =
  | "finance"
  | "tech"
  | "business"
  | "education"
  | "fitness"
  | "beauty"
  | "food"
  | "lifestyle"
  | "gaming";

const PLATFORMS: { id: Platform; label: string; fallbackRatio: number; fallbackLabel: string }[] = [
  { id: "youtube", label: "YouTube", fallbackRatio: 0.15, fallbackLabel: "15% avg views" },
  { id: "instagram", label: "Instagram", fallbackRatio: 0.3, fallbackLabel: "30% reel views" },
  { id: "tiktok", label: "TikTok", fallbackRatio: 0.35, fallbackLabel: "35% video views" },
  { id: "twitter", label: "X / Twitter", fallbackRatio: 0.2, fallbackLabel: "20% impressions" },
  { id: "linkedin", label: "LinkedIn", fallbackRatio: 0.18, fallbackLabel: "18% views" },
  { id: "newsletter", label: "Newsletter", fallbackRatio: 0.4, fallbackLabel: "40% opens" },
];

const NICHES: { id: Niche; label: string; multiplier: number; desc: string }[] = [
  {
    id: "finance",
    label: "Finance & Investing",
    multiplier: 1.85,
    desc: "Illustrative niche adjustment: 1.85x in this model",
  },
  {
    id: "tech",
    label: "Tech, AI & SaaS",
    multiplier: 1.55,
    desc: "Illustrative niche adjustment: 1.55x in this model",
  },
  {
    id: "business",
    label: "Business & Growth",
    multiplier: 1.45,
    desc: "Illustrative niche adjustment: 1.45x in this model",
  },
  {
    id: "education",
    label: "Education & Career",
    multiplier: 1.3,
    desc: "Illustrative niche adjustment: 1.30x in this model",
  },
  {
    id: "fitness",
    label: "Fitness & Wellness",
    multiplier: 1.25,
    desc: "Illustrative niche adjustment: 1.25x in this model",
  },
  {
    id: "beauty",
    label: "Beauty & Fashion",
    multiplier: 1.1,
    desc: "Illustrative niche adjustment: 1.10x in this model",
  },
  {
    id: "food",
    label: "Food & Cooking",
    multiplier: 1.05,
    desc: "Illustrative niche adjustment: 1.05x in this model",
  },
  {
    id: "lifestyle",
    label: "Lifestyle & Travel",
    multiplier: 1.0,
    desc: "Baseline niche adjustment: 1.00x in this model",
  },
  {
    id: "gaming",
    label: "Gaming & Esports",
    multiplier: 0.85,
    desc: "Illustrative niche adjustment: 0.85x in this model",
  },
];

// Illustrative starting CPMs per 1,000 views in USD. These are editable-model
// assumptions chosen by QRslice, not sourced market benchmarks.
const BASE_CPMS = {
  dedicatedVideo: 12, // 60s+ dedicated video
  integratedVideo: 8, // 30-60s midroll
  shortReel: 6, // TikTok, Reel, YT Short
  story: 3, // 3-frame story with link
  staticPost: 5, // carousel or single post
  newsletterSlot: 10, // primary header ad slot
};

const USD_TO_INR = 85;

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error("Clipboard API unavailable");
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export function RateCalculatorTool() {
  useToolOpen("rate-calculator");
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [niche, setNiche] = useState<Niche>("tech");
  const [followers, setFollowers] = useState<number>(20000);
  const [rawViews, setRawViews] = useState<number>(0); // 0 means fallback
  const [engagementRate, setEngagementRate] = useState<number>(3);

  // Deliverables counts
  const [dedicatedVideoCount, setDedicatedVideoCount] = useState<number>(0);
  const [integratedVideoCount, setIntegratedVideoCount] = useState<number>(1);
  const [shortReelCount, setShortReelCount] = useState<number>(1);
  const [storyCount, setStoryCount] = useState<number>(1);
  const [staticPostCount, setStaticPostCount] = useState<number>(0);
  const [newsletterSlotCount, setNewsletterSlotCount] = useState<number>(0);

  // Add-ons
  const [usageRights, setUsageRights] = useState<boolean>(false); // +25%
  const [categoryExclusivity, setCategoryExclusivity] = useState<boolean>(false); // +30%
  const [linkInBio, setLinkInBio] = useState<boolean>(true); // +15%

  // Currency
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [copiedPitch, setCopiedPitch] = useState(false);
  // Counts-only analytics: a changed estimate counts as one calculation
  // (throttled in the helper, never per keystroke, inputs never stored).
  const calculateMounted = useRef(false);
  useEffect(() => {
    if (!calculateMounted.current) {
      calculateMounted.current = true;
      return;
    }
    trackToolEvent("rate-calculator", "calculate");
  }, [platform, niche, followers, engagementRate]);

  // Effective views calculation
  const activePlatformConfig = PLATFORMS.find((p) => p.id === platform)!;
  const effectiveViews = useMemo(() => {
    if (rawViews > 0) return rawViews;
    return Math.round(followers * activePlatformConfig.fallbackRatio);
  }, [rawViews, followers, activePlatformConfig]);

  const activeNicheConfig = NICHES.find((n) => n.id === niche)!;

  // Pricing calculations
  const rates = useMemo(() => {
    const nicheMult = activeNicheConfig.multiplier;
    // Engagement rate benchmark 2.5%, clamped 0.8 to 1.6
    const erMult = Math.min(1.6, Math.max(0.8, 1 + (engagementRate - 2.5) * 0.08));
    const viewsThousands = Math.max(0, effectiveViews) / 1000;

    // Calculate deliverable rates in USD
    const rateDedicated = viewsThousands * BASE_CPMS.dedicatedVideo * nicheMult * erMult;
    const rateIntegrated = viewsThousands * BASE_CPMS.integratedVideo * nicheMult * erMult;
    const rateShort = viewsThousands * BASE_CPMS.shortReel * nicheMult * erMult;
    const rateStory = viewsThousands * BASE_CPMS.story * nicheMult * erMult;
    const rateStatic = viewsThousands * BASE_CPMS.staticPost * nicheMult * erMult;
    const rateNewsletter = viewsThousands * BASE_CPMS.newsletterSlot * nicheMult * erMult;

    // Subtotal of chosen package
    const deliverablesSubtotalUsd =
      dedicatedVideoCount * rateDedicated +
      integratedVideoCount * rateIntegrated +
      shortReelCount * rateShort +
      storyCount * rateStory +
      staticPostCount * rateStatic +
      newsletterSlotCount * rateNewsletter;

    const totalDeliverables =
      dedicatedVideoCount +
      integratedVideoCount +
      shortReelCount +
      storyCount +
      staticPostCount +
      newsletterSlotCount;
    const baselineUsd = totalDeliverables > 0 ? deliverablesSubtotalUsd : 0;

    // Add-on multipliers
    let addOnPct = 0;
    if (usageRights) addOnPct += 0.25;
    if (categoryExclusivity) addOnPct += 0.3;
    if (linkInBio) addOnPct += 0.15;

    const totalPackageUsd = baselineUsd * (1 + addOnPct);

    // 3 Tiers
    const floorUsd = Math.round(totalPackageUsd * 0.8);
    const marketUsd = Math.round(totalPackageUsd * 1.0);
    const premiumUsd = Math.round(totalPackageUsd * 1.3);

    // Rate breakdown in active currency
    const rateFactor = currency === "INR" ? USD_TO_INR : 1;

    return {
      effectiveViews,
      deliverablesSubtotal: Math.round(deliverablesSubtotalUsd * rateFactor),
      totalPackage: Math.round(totalPackageUsd * rateFactor),
      floorRate: Math.round(floorUsd * rateFactor),
      marketRate: Math.round(marketUsd * rateFactor),
      premiumRate: Math.round(premiumUsd * rateFactor),
      itemized: {
        dedicated: Math.round(rateDedicated * rateFactor),
        integrated: Math.round(rateIntegrated * rateFactor),
        short: Math.round(rateShort * rateFactor),
        story: Math.round(rateStory * rateFactor),
        staticPost: Math.round(rateStatic * rateFactor),
        newsletter: Math.round(rateNewsletter * rateFactor),
      },
      addOnsValue: Math.round(baselineUsd * addOnPct * rateFactor),
      totalDeliverables,
    };
  }, [
    activeNicheConfig,
    engagementRate,
    effectiveViews,
    dedicatedVideoCount,
    integratedVideoCount,
    shortReelCount,
    storyCount,
    staticPostCount,
    newsletterSlotCount,
    usageRights,
    categoryExclusivity,
    linkInBio,
    currency,
  ]);

  const currSymbol = currency === "INR" ? "₹" : "$";
  const numberLocale = currency === "INR" ? "en-IN" : "en-US";

  // Formatted pitch proposal text
  const pitchProposal = useMemo(() => {
    const lines = [
      `Hi Team,`,
      ``,
      `Thanks for reaching out! Based on the metrics below (${followers.toLocaleString(numberLocale)} followers, ~${effectiveViews.toLocaleString(numberLocale)} avg views, ${engagementRate}% engagement rate), here is a proposed campaign partnership rate:`,
      ``,
      `Deliverables Package:`,
    ];

    if (dedicatedVideoCount > 0)
      lines.push(`• ${dedicatedVideoCount}x Dedicated Video Integration`);
    if (integratedVideoCount > 0) lines.push(`• ${integratedVideoCount}x 60s Mid-roll Integration`);
    if (shortReelCount > 0) lines.push(`• ${shortReelCount}x Short / Reel Deliverable`);
    if (storyCount > 0) lines.push(`• ${storyCount}x Story Sequence with Link`);
    if (staticPostCount > 0) lines.push(`• ${staticPostCount}x Static Post / Carousel`);
    if (newsletterSlotCount > 0) lines.push(`• ${newsletterSlotCount}x Newsletter Sponsor Slot`);

    lines.push(``);
    lines.push(`Included Add-ons:`);
    if (usageRights) lines.push(`• 30-Day Paid Ad Whitelisting Usage Rights (+25%)`);
    if (categoryExclusivity) lines.push(`• 30-Day Category Exclusivity (+30%)`);
    if (linkInBio) lines.push(`• 30-Day Link in Bio Placement (+15%)`);
    if (!usageRights && !categoryExclusivity && !linkInBio)
      lines.push(`• Standard organic publishing rights`);

    lines.push(``);
    lines.push(`Package Rate: ${currSymbol}${rates.marketRate.toLocaleString(numberLocale)}`);
    lines.push(
      `(Multi-deal package floor: ${currSymbol}${rates.floorRate.toLocaleString(numberLocale)})`,
    );
    lines.push(``);
    lines.push(
      `Let me know if this aligns with your campaign goals and I can share recent analytics and available dates.`,
    );

    return lines.join("\n");
  }, [
    followers,
    effectiveViews,
    engagementRate,
    dedicatedVideoCount,
    integratedVideoCount,
    shortReelCount,
    storyCount,
    staticPostCount,
    newsletterSlotCount,
    usageRights,
    categoryExclusivity,
    linkInBio,
    rates,
    currSymbol,
    numberLocale,
  ]);

  const copyPitch = async () => {
    if (rates.totalDeliverables === 0) {
      toast.error("Select at least one deliverable before copying a quote.");
      return;
    }
    if (await copyTextToClipboard(pitchProposal)) {
      setCopiedPitch(true);
      trackToolEvent("rate-calculator", "copy");
      toast.success("Pitch quote copied to clipboard!");
      setTimeout(() => setCopiedPitch(false), 2000);
    } else {
      toast.error("Copy failed. Select the quote text and copy it manually.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased selection:bg-[#EEEAFE] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <ToolJsonLd toolId="rate-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="pt-10 pb-8 text-center md:pt-14 md:pb-10">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <h1 className="text-balance text-[2rem] font-black leading-[1.08] tracking-tight text-[#17142B] sm:text-4xl md:text-5xl">
              Sponsorship Rate Calculator
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4566]">
              Build an illustrative starting quote from your views, engagement and deliverables. It
              is a planning estimate, not a guaranteed rate.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="relative z-10 pt-2 pb-10 md:pb-14">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Column: Form Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-2xl border border-[#E4DEFF] bg-white p-5 text-[#17142B] shadow-sm sm:p-6 md:p-8 space-y-7">
                {/* Platform Selector */}
                <div>
                  <span className="block text-sm font-extrabold text-[#17142B]">
                    Select Primary Platform
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={platform === p.id}
                        onClick={() => setPlatform(p.id)}
                        className={`min-h-11 rounded-xl border px-4 py-2.5 text-xs font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          platform === p.id
                            ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Creator Niche Selector */}
                <div className="border-t border-border pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#17142B]">Creator Niche</span>
                    <span className="text-[11px] font-bold text-primary">
                      Model niche adjustment: {activeNicheConfig.multiplier}x
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        aria-pressed={niche === n.id}
                        onClick={() => setNiche(n.id)}
                        className={`min-h-11 rounded-xl border px-4 py-2.5 text-xs font-medium outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          niche === n.id
                            ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                            : "border-border/80 bg-pale/30 text-foreground hover:bg-pale"
                        }`}
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">{activeNicheConfig.desc}</p>
                </div>

                {/* Audience & Reach Metrics */}
                <div className="border-t border-border pt-6 space-y-5">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Audience Metrics
                  </span>

                  {/* Followers Slider & Input */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Followers / Subscribers</span>
                      <input
                        aria-label="Followers or subscribers count"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100000000}
                        step={500}
                        value={followers}
                        onChange={(e) =>
                          setFollowers(
                            Math.max(0, Math.min(100000000, Number(e.target.value) || 0)),
                          )
                        }
                        className="h-11 w-32 rounded-xl border border-[#DDD6FE] bg-white px-3 text-right font-mono text-sm font-extrabold text-[#17142B] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      />
                    </div>
                    <Slider
                      aria-label="Followers or Subscribers"
                      min={1000}
                      max={1000000}
                      step={1000}
                      value={[Math.min(1000000, Math.max(1000, followers))]}
                      onValueChange={(vals) => setFollowers(vals[0] ?? 50000)}
                      className="py-2"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>1k</span>
                      <span>250k</span>
                      <span>500k</span>
                      <span>1M+</span>
                    </div>
                  </div>

                  {/* Average Views & ER Grid */}
                  <div className="grid gap-4 sm:grid-cols-2 pt-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <Label htmlFor="avg-views">Average Views / Opens</Label>
                        <span className="text-[10px] text-primary">
                          {rawViews > 0 ? "Custom" : activePlatformConfig.fallbackLabel}
                        </span>
                      </div>
                      <Input
                        id="avg-views"
                        type="number"
                        min={0}
                        value={rawViews || ""}
                        onChange={(e) =>
                          setRawViews(Math.max(0, Math.min(100000000, Number(e.target.value) || 0)))
                        }
                        placeholder={`Auto (~${effectiveViews.toLocaleString(numberLocale)})`}
                        className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 font-mono text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Leave empty to estimate views from followers using the ratio shown.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <Label htmlFor="er-input">Engagement Rate (%)</Label>
                        <span className="text-[10px] font-mono text-violet-ink font-bold">
                          {engagementRate}%
                        </span>
                      </div>
                      <Input
                        id="er-input"
                        type="number"
                        step={0.1}
                        min={0.5}
                        max={30}
                        value={engagementRate || ""}
                        onChange={(e) =>
                          setEngagementRate(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                        }
                        className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 font-mono text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Enter your own recent average. The model treats 2.5% as neutral.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Deliverables Package Builder */}
                <div className="border-t border-border pt-6 space-y-4">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Deliverables in Package
                  </span>

                  <div className="space-y-2.5">
                    {[
                      {
                        label: "Dedicated Video (YouTube / Long-form)",
                        count: dedicatedVideoCount,
                        setter: setDedicatedVideoCount,
                        unitPrice: rates.itemized.dedicated,
                      },
                      {
                        label: "60-second Integrated Mid-Roll",
                        count: integratedVideoCount,
                        setter: setIntegratedVideoCount,
                        unitPrice: rates.itemized.integrated,
                      },
                      {
                        label: "Reel / TikTok / Short Video",
                        count: shortReelCount,
                        setter: setShortReelCount,
                        unitPrice: rates.itemized.short,
                      },
                      {
                        label: "Story Sequence with Swipe Link",
                        count: storyCount,
                        setter: setStoryCount,
                        unitPrice: rates.itemized.story,
                      },
                      {
                        label: "Static Post / Carousel Post",
                        count: staticPostCount,
                        setter: setStaticPostCount,
                        unitPrice: rates.itemized.staticPost,
                      },
                      {
                        label: "Primary Newsletter Header Ad",
                        count: newsletterSlotCount,
                        setter: setNewsletterSlotCount,
                        unitPrice: rates.itemized.newsletter,
                      },
                    ].map((deliv) => (
                      <div
                        key={deliv.label}
                        className="flex flex-col gap-3 rounded-2xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-3.5 text-xs min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between"
                      >
                        <div>
                          <span className="font-semibold text-foreground block">{deliv.label}</span>
                          <span className="text-[11px] text-muted-foreground">
                            Illustrative unit rate: {currSymbol}
                            {deliv.unitPrice.toLocaleString(numberLocale)}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 self-end min-[480px]:self-auto">
                          <button
                            type="button"
                            aria-label={`Decrease ${deliv.label}`}
                            disabled={deliv.count === 0}
                            onClick={() => deliv.setter(Math.max(0, deliv.count - 1))}
                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD6FE] bg-white text-base font-bold text-[#4328D9] outline-none transition hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            -
                          </button>
                          <input
                            aria-label={`${deliv.label} count`}
                            type="number"
                            min={0}
                            max={20}
                            value={deliv.count}
                            onChange={(e) =>
                              deliv.setter(
                                Math.max(0, Math.min(20, Math.floor(Number(e.target.value) || 0))),
                              )
                            }
                            className="h-11 w-14 rounded-xl border border-[#DDD6FE] bg-white px-2 text-center font-mono text-sm font-extrabold text-[#17142B] outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${deliv.label}`}
                            disabled={deliv.count >= 20}
                            onClick={() => deliv.setter(Math.min(20, deliv.count + 1))}
                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD6FE] bg-white text-base font-bold text-[#4328D9] outline-none transition hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add-ons & Rights Toggles */}
                <div className="border-t border-border pt-6 space-y-3">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Campaign Add-Ons & Usage Rights
                  </span>
                  <div className="space-y-2">
                    {[
                      {
                        id: "usage",
                        label: "30-Day Paid Ad Whitelisting Usage Rights (+25%)",
                        desc: "Allows the brand to run paid ads through your handle.",
                        checked: usageRights,
                        setter: setUsageRights,
                      },
                      {
                        id: "exclusivity",
                        label: "30-Day Category Exclusivity (+30%)",
                        desc: "Prevents you from working with competing brands for 30 days.",
                        checked: categoryExclusivity,
                        setter: setCategoryExclusivity,
                      },
                      {
                        id: "linkInBio",
                        label: "30-Day Link in Bio Placement (+15%)",
                        desc: "Feature their product prominently on your link-in-bio page.",
                        checked: linkInBio,
                        setter: setLinkInBio,
                      },
                    ].map((addon) => (
                      <label
                        key={addon.id}
                        className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-3.5 transition hover:bg-[#EEEAFE]/60 focus-within:ring-4 focus-within:ring-[#5738F5]/25"
                      >
                        <input
                          type="checkbox"
                          checked={addon.checked}
                          onChange={(e) => addon.setter(e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[#5738F5]"
                        />
                        <div>
                          <span className="text-xs font-bold text-foreground block">
                            {addon.label}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{addon.desc}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Pricing Estimates & Pitch Quote (5 cols) */}
              <div className="lg:col-span-5 min-w-0 space-y-6 lg:sticky lg:top-24">
                {/* Currency Toggle & Main Rate Card */}
                <div className="rounded-2xl border-2 border-[#5738F5]/30 bg-white p-6 text-[#17142B] shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#17142B]">
                      Suggested Rate Card
                    </span>
                    {/* Currency Selector */}
                    <div className="flex gap-1 rounded-xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-1">
                      <button
                        type="button"
                        aria-pressed={currency === "INR"}
                        onClick={() => setCurrency("INR")}
                        className={`min-h-11 rounded-xl px-4 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          currency === "INR" ? "bg-[#5738F5] text-white" : "text-muted-foreground"
                        }`}
                      >
                        ₹ INR
                      </button>
                      <button
                        type="button"
                        aria-pressed={currency === "USD"}
                        onClick={() => setCurrency("USD")}
                        className={`min-h-11 rounded-xl px-4 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          currency === "USD" ? "bg-[#5738F5] text-white" : "text-muted-foreground"
                        }`}
                      >
                        $ USD
                      </button>
                    </div>
                  </div>

                  {/* 3-Tier Outputs */}
                  <div className="space-y-3">
                    {/* Market Rate (Primary) */}
                    <div className="rounded-2xl border-2 border-primary bg-lavender/40 p-4 relative overflow-hidden">
                      <span className="absolute top-3 right-3 rounded-xl bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        Recommended
                      </span>
                      <span className="text-sm font-extrabold text-[#17142B]">
                        Illustrative Quote
                      </span>
                      <div className="mt-1 flex items-baseline gap-1">
                        <span className="break-all text-3xl font-extrabold tabular-nums tracking-tight text-[#17142B]">
                          {currSymbol}
                          {rates.marketRate.toLocaleString(numberLocale)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        A starting point for one deal. Compare it with your past rates before
                        quoting.
                      </p>
                    </div>

                    {/* Floor Rate & Premium Rate Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-border bg-pale/30 p-3.5">
                        <span className="text-sm font-extrabold text-[#17142B] block">
                          Floor Rate (80%)
                        </span>
                        <span className="text-lg font-bold text-foreground">
                          {currSymbol}
                          {rates.floorRate.toLocaleString(numberLocale)}
                        </span>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          For multi-video bundles or long-term retainers.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-border bg-pale/30 p-3.5">
                        <span className="text-sm font-extrabold text-[#17142B] block">
                          Premium (130%)
                        </span>
                        <span className="text-lg font-bold text-foreground">
                          {currSymbol}
                          {rates.premiumRate.toLocaleString(numberLocale)}
                        </span>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          For rush delivery (&lt;7 days) or Q4 peak season.
                        </p>
                      </div>
                    </div>
                  </div>

                  {rates.totalDeliverables === 0 ? (
                    <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
                      Select at least one deliverable to build a quote. The estimate is zero until
                      you do.
                    </p>
                  ) : (
                    <p className="rounded-2xl bg-[#EEEAFE] px-4 py-3 text-[11px] leading-relaxed text-[#4B4566]">
                      Illustrative model: {effectiveViews.toLocaleString(numberLocale)} average
                      views{rawViews > 0 ? " (entered by you)" : " (estimated from followers)"},{" "}
                      {engagementRate}% engagement, {activeNicheConfig.multiplier}x niche
                      adjustment, add-ons priced as shown
                      {currency === "INR" ? ", converted at an assumed ₹85 = $1" : ""}. Floor is 80%
                      and premium is 130% of the illustrative quote by arithmetic, not observed
                      market data.
                    </p>
                  )}

                  {/* Itemized Deliverables Cost */}
                  <div className="border-t border-border/80 pt-4 space-y-2 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Base Deliverables Total</span>
                      <span className="font-mono font-bold text-foreground">
                        {currSymbol}
                        {rates.deliverablesSubtotal.toLocaleString(numberLocale)}
                      </span>
                    </div>
                    {rates.addOnsValue > 0 && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>Add-ons & Rights Premium</span>
                        <span className="font-mono font-bold text-primary">
                          +{currSymbol}
                          {rates.addOnsValue.toLocaleString(numberLocale)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pb-4">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10 grid items-start gap-6 lg:grid-cols-2">
            {/* Ready-to-Send Pitch Proposal Box */}
            <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#17142B] flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  Draft Pitch Quote — review before sending
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={rates.totalDeliverables === 0}
                  title={
                    rates.totalDeliverables === 0
                      ? "Select at least one deliverable first"
                      : undefined
                  }
                  onClick={copyPitch}
                  className="min-h-11 shrink-0 rounded-xl px-4 text-xs font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copiedPitch ? (
                    <>
                      <Check className="mr-1 h-3 w-3 text-success" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-3 w-3" />
                      Copy Quote
                    </>
                  )}
                </Button>
              </div>

              <div className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-4 font-mono text-xs leading-relaxed text-[#17142B]">
                {pitchProposal}
              </div>
            </div>

            {/* Negotiation Strategies Card */}
            <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm space-y-3">
              <span className="text-sm font-extrabold text-[#17142B] flex items-center gap-1.5">
                Pitching Tips
              </span>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success flex-none mt-0.5" />
                  <span>
                    <strong>Never pitch a single flat number:</strong> Always give brands 2 or 3
                    package choices so they negotiate deliverables, not your rates.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success flex-none mt-0.5" />
                  <span>
                    <strong>Charge for paid ad rights:</strong> If a brand wants to run Spark Ads or
                    whitelisting on your video, price that usage separately instead of including it
                    free.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success flex-none mt-0.5" />
                  <span>
                    <strong>Share recent analytics:</strong> Send screenshots or exports of your
                    recent views and engagement so the brand can check the numbers.
                  </span>
                </li>
              </ul>
            </div>

            {/* Persistent Conversion CTA */}
            <div className="space-y-3 rounded-2xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-6 text-left lg:col-span-2">
              <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Put your links and offers on one page
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Create a QRslice page to share your links, products, and contact details with brands
                from one link.
              </p>
              <Button
                asChild
                className="min-h-12 w-full rounded-xl bg-[#5738F5] px-6 py-3.5 text-sm font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 sm:w-auto"
              >
                <Link to="/sign-up">
                  Create Your QRslice Page
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <ToolGuide toolId="rate-calculator" />
            <RelatedTools currentToolId="rate-calculator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
