import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  DollarSign,
  TrendingUp,
  Sliders,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Share2,
  FileText,
  Percent,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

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
    desc: "Highest advertiser demand & high customer lifetime value",
  },
  {
    id: "tech",
    label: "Tech, AI & SaaS",
    multiplier: 1.55,
    desc: "High software budgets and B2B SaaS sponsor demand",
  },
  {
    id: "business",
    label: "Business & Growth",
    multiplier: 1.45,
    desc: "Enterprise tools, books, and founder products",
  },
  {
    id: "education",
    label: "Education & Career",
    multiplier: 1.3,
    desc: "Courses, bootcamps, and professional certifications",
  },
  {
    id: "fitness",
    label: "Fitness & Wellness",
    multiplier: 1.25,
    desc: "Supplements, athletic wear, and training apps",
  },
  {
    id: "beauty",
    label: "Beauty & Fashion",
    multiplier: 1.1,
    desc: "Cosmetics, skincare brands, and high repeat purchases",
  },
  {
    id: "food",
    label: "Food & Cooking",
    multiplier: 1.05,
    desc: "Kitchenware, meal kits, and grocery delivery brands",
  },
  {
    id: "lifestyle",
    label: "Lifestyle & Travel",
    multiplier: 1.0,
    desc: "Standard baseline consumer lifestyle campaigns",
  },
  {
    id: "gaming",
    label: "Gaming & Esports",
    multiplier: 0.85,
    desc: "Massive scale reach with gaming peripherals & publishers",
  },
];

// Base CPMs per 1,000 views in USD
const BASE_CPMS = {
  dedicatedVideo: 35, // 60s+ dedicated video
  integratedVideo: 22, // 30-60s midroll
  shortReel: 16, // TikTok, Reel, YT Short
  story: 8, // 3-frame story with link
  staticPost: 12, // carousel or single post
  newsletterSlot: 26, // primary header ad slot
};

const USD_TO_INR = 85;

export function RateCalculatorTool() {
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [niche, setNiche] = useState<Niche>("tech");
  const [followers, setFollowers] = useState<number>(50000);
  const [rawViews, setRawViews] = useState<number>(0); // 0 means fallback
  const [engagementRate, setEngagementRate] = useState<number>(3.5);

  // Deliverables counts
  const [dedicatedVideoCount, setDedicatedVideoCount] = useState<number>(0);
  const [integratedVideoCount, setIntegratedVideoCount] = useState<number>(1);
  const [shortReelCount, setShortReelCount] = useState<number>(1);
  const [storyCount, setStoryCount] = useState<number>(2);
  const [staticPostCount, setStaticPostCount] = useState<number>(0);
  const [newsletterSlotCount, setNewsletterSlotCount] = useState<number>(0);

  // Add-ons
  const [usageRights, setUsageRights] = useState<boolean>(true); // +25%
  const [categoryExclusivity, setCategoryExclusivity] = useState<boolean>(false); // +30%
  const [linkInBio, setLinkInBio] = useState<boolean>(true); // +15%

  // Currency
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [copiedPitch, setCopiedPitch] = useState(false);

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
    const viewsThousands = Math.max(0.5, effectiveViews / 1000);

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

    // Minimum package floor
    const baselineUsd = Math.max(100, deliverablesSubtotalUsd);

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
      `Thanks for reaching out! Based on our recent metrics (${followers.toLocaleString(numberLocale)} followers, ~${effectiveViews.toLocaleString(numberLocale)} avg views, ${engagementRate}% engagement rate), here is our recommended campaign partnership rate:`,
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
      `Let me know if this aligns with your Q campaign goals and I can share our live media kit and onboarding schedule!`,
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
    try {
      await navigator.clipboard.writeText(pitchProposal);
      setCopiedPitch(true);
      toast.success("Pitch quote copied to clipboard!");
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      toast.error("Failed to copy quote.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="rate-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Tool • Industry CPM Benchmarks
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl">
              Sponsorship & Media Kit Rate Calculator
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Stop undercharging for brand deals. Benchmark your pricing across YouTube, Instagram,
              TikTok, and newsletters with verified 2026 industry CPM standards.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-6xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Column: Form Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm space-y-7">
                {/* Platform Selector */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Select Primary Platform
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatform(p.id)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          platform === p.id
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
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
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Creator Niche
                    </span>
                    <span className="text-[11px] font-bold text-primary">
                      CPM Multiplier: {activeNicheConfig.multiplier}x
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setNiche(n.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          niche === n.id
                            ? "border-violet-ink bg-violet-ink text-white"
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
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Audience Metrics & Benchmarks
                  </span>

                  {/* Followers Slider & Input */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Followers / Subscribers</span>
                      <span className="font-mono font-bold text-violet-ink text-sm">
                        {followers.toLocaleString(numberLocale)}
                      </span>
                    </div>
                    <Slider
                      aria-label="Followers or Subscribers"
                      min={1000}
                      max={1000000}
                      step={1000}
                      value={[followers]}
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
                        onChange={(e) => setRawViews(Number(e.target.value) || 0)}
                        placeholder={`Auto (~${effectiveViews.toLocaleString(numberLocale)})`}
                        className="rounded-xl text-xs h-10 font-mono"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Leave empty to use intelligent platform benchmark.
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
                        max={20}
                        value={engagementRate}
                        onChange={(e) => setEngagementRate(Number(e.target.value) || 2.5)}
                        className="rounded-xl text-xs h-10 font-mono"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Industry baseline average is 2.5%.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Deliverables Package Builder */}
                <div className="border-t border-border pt-6 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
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
                        className="flex items-center justify-between rounded-2xl border border-border/70 bg-pale/20 p-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-foreground block">{deliv.label}</span>
                          <span className="text-[11px] text-muted-foreground">
                            Suggested unit rate: {currSymbol}
                            {deliv.unitPrice.toLocaleString(numberLocale)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease ${deliv.label}`}
                            onClick={() => deliv.setter(Math.max(0, deliv.count - 1))}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card font-bold hover:bg-pale transition"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-mono font-bold">{deliv.count}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${deliv.label}`}
                            onClick={() => deliv.setter(deliv.count + 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card font-bold hover:bg-pale transition"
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
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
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
                        className="flex items-start gap-3 rounded-2xl border border-border/80 bg-pale/20 p-3.5 cursor-pointer hover:bg-pale/40 transition"
                      >
                        <input
                          type="checkbox"
                          checked={addon.checked}
                          onChange={(e) => addon.setter(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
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
              <div className="lg:col-span-5 min-w-0 space-y-6">
                {/* Currency Toggle & Main Rate Card */}
                <div className="rounded-3xl border-2 border-primary bg-card p-6 shadow-xl shadow-primary/10 space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Suggested Rate Card
                    </span>
                    {/* Currency Selector */}
                    <div className="flex rounded-xl border border-border bg-pale/50 p-1">
                      <button
                        type="button"
                        onClick={() => setCurrency("INR")}
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-bold transition ${
                          currency === "INR" ? "bg-violet-ink text-white" : "text-muted-foreground"
                        }`}
                      >
                        ₹ INR
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrency("USD")}
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-bold transition ${
                          currency === "USD" ? "bg-violet-ink text-white" : "text-muted-foreground"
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
                      <span className="absolute top-3 right-3 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        Recommended
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-violet-ink">
                        Market Quote (Standard)
                      </span>
                      <div className="mt-1 flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold text-violet-ink">
                          {currSymbol}
                          {rates.marketRate.toLocaleString(numberLocale)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Fair market standard for inbound single-deal collaborations.
                      </p>
                    </div>

                    {/* Floor Rate & Premium Rate Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-border bg-pale/30 p-3.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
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
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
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

                {/* Ready-to-Send Pitch Proposal Box */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      Ready-to-Send Pitch Quote
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={copyPitch}
                      className="h-7 px-2.5 text-xs text-primary hover:text-primary"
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

                  <div className="rounded-2xl border border-border bg-pale/30 p-3.5 font-mono text-[11px] leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap text-foreground/90">
                    {pitchProposal}
                  </div>
                </div>

                {/* Negotiation Strategies Card */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-ink flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Tactical Pitching Tips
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
                        <strong>Charge for paid ad rights:</strong> If a brand wants to run Spark
                        Ads or whitelisting on your video, that is an automatic +25% to +50% value
                        add.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success flex-none mt-0.5" />
                      <span>
                        <strong>Share live analytics:</strong> Ditch static PDF media kits that go
                        stale. A live verified link proves your actual retention and CTR.
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Persistent Conversion CTA */}
                <div className="rounded-3xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Publish your live, auto-updating Media Kit
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    QRslice automatically compiles your 30-day verified views, click-through rates,
                    and audience metrics into a branded media kit you can share with brands.
                  </p>
                  <Button
                    asChild
                    className="w-full rounded-2xl py-5 font-semibold shadow-md shadow-primary/20"
                  >
                    <Link to="/sign-up">
                      Create Your Live Media Kit Free
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="container-app max-w-6xl">
            <RelatedTools currentToolId="rate-calculator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
