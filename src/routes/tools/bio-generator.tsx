import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  ArrowRight,
  ShieldCheck,
  Hash,
  Flame,
  CheckCircle2,
  Heart,
  Globe,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/bio-generator")({
  head: () => buildToolHead("bio-generator"),
  pendingComponent: PanelPending,
  component: BioGeneratorTool,
});

type Platform = "instagram" | "tiktok" | "youtube" | "twitter" | "linkedin";
type Niche =
  "tech" | "beauty" | "fitness" | "gaming" | "finance" | "lifestyle" | "education" | "food" | "art";
type Tone = "casual" | "witty" | "professional" | "bold" | "minimalist" | "inspiring";
type EmojiStyle = "rich" | "subtle" | "none";

interface PlatformConfig {
  name: string;
  charLimit: number;
  handlePrefix: string;
  linkCallout: string;
}

const PLATFORMS: Record<Platform, PlatformConfig> = {
  instagram: {
    name: "Instagram",
    charLimit: 150,
    handlePrefix: "@",
    linkCallout: "qrslice.com/creator",
  },
  tiktok: {
    name: "TikTok",
    charLimit: 80,
    handlePrefix: "@",
    linkCallout: "qrslice.com/creator",
  },
  youtube: {
    name: "YouTube",
    charLimit: 200,
    handlePrefix: "@",
    linkCallout: "qrslice.com/creator",
  },
  twitter: {
    name: "X (Twitter)",
    charLimit: 160,
    handlePrefix: "@",
    linkCallout: "qrslice.com/creator",
  },
  linkedin: {
    name: "LinkedIn",
    charLimit: 220,
    handlePrefix: "in/",
    linkCallout: "qrslice.com/creator",
  },
};

const NICHES: { id: Niche; label: string; sampleWork: string; sampleProof: string }[] = [
  {
    id: "tech",
    label: "Tech & AI",
    sampleWork: "Building software & explaining AI agents",
    sampleProof: "Ex-Google • 100k+ builders",
  },
  {
    id: "finance",
    label: "Finance & Wealth",
    sampleWork: "Helping creators build wealth & index investing",
    sampleProof: "₹2 Cr+ portfolio • CFA",
  },
  {
    id: "fitness",
    label: "Fitness & Health",
    sampleWork: "Science-based fat loss & hypertrophy programs",
    sampleProof: "500+ clients transformed",
  },
  {
    id: "lifestyle",
    label: "Lifestyle & Travel",
    sampleWork: "Documenting intentional living & global travel",
    sampleProof: "32 countries • 80k fam",
  },
  {
    id: "gaming",
    label: "Gaming & Esports",
    sampleWork: "High-tier gameplay & tactical breakdowns",
    sampleProof: "Top 500 Radiant • Daily streams",
  },
  {
    id: "beauty",
    label: "Beauty & Skincare",
    sampleWork: "Honest dermatologist-approved beauty routines",
    sampleProof: "Licensed aesthetician",
  },
  {
    id: "education",
    label: "Education & Career",
    sampleWork: "Breaking into product & landing 6-figure offers",
    sampleProof: "Mentored 1,200+ students",
  },
  {
    id: "food",
    label: "Food & Recipes",
    sampleWork: "Easy 20-minute gourmet high-protein recipes",
    sampleProof: "Cookbook author",
  },
  {
    id: "art",
    label: "Art & Design",
    sampleWork: "UI/UX design systems & 3D motion graphics",
    sampleProof: "Figma Community leader",
  },
];

const TONES: { id: Tone; label: string }[] = [
  { id: "casual", label: "Casual & Friendly" },
  { id: "witty", label: "Witty & Sarcastic" },
  { id: "professional", label: "Professional & Authority" },
  { id: "bold", label: "Bold & High-Energy" },
  { id: "minimalist", label: "Minimalist & Clean" },
  { id: "inspiring", label: "Inspiring & Motivational" },
];

const HASHTAG_BANK: Record<Niche, string[]> = {
  tech: ["#buildinpublic", "#techcreator", "#softwareengineer", "#aiagents", "#indiehacker"],
  finance: [
    "#personalfinance",
    "#investingtips",
    "#creatorwealth",
    "#financialfreedom",
    "#moneytips",
  ],
  fitness: [
    "#fitnesstips",
    "#sciencebasedtraining",
    "#bodybuilding",
    "#workoutmotivation",
    "#healthylifestyle",
  ],
  lifestyle: ["#slowliving", "#creatorlife", "#travelgram", "#intentionality", "#vlog"],
  gaming: ["#esports", "#gamingcommunity", "#streamer", "#twitchclips", "#gameplay"],
  beauty: ["#skincarejunkie", "#cleanbeauty", "#beautytips", "#glowingskin", "#cosmetics"],
  education: ["#careeradvice", "#productmanagement", "#techjobs", "#learningeveryday", "#upskill"],
  food: ["#easyrecipes", "#highprotein", "#homechef", "#foodie", "#quickmeals"],
  art: ["#uidesign", "#motiongraphics", "#designsystem", "#creativecoder", "#digitalart"],
};

function pickEmoji(
  emojiStyle: EmojiStyle,
  type: "sparkle" | "rocket" | "pin" | "link" | "trophy" | "fire",
) {
  if (emojiStyle === "none") return "";
  if (emojiStyle === "subtle") {
    if (type === "link") return " 🔗";
    if (type === "pin") return " •";
    return "";
  }
  // Rich
  switch (type) {
    case "sparkle":
      return "✨ ";
    case "rocket":
      return " 🚀";
    case "pin":
      return " 📍";
    case "link":
      return " 👇 ";
    case "trophy":
      return " 🏆 ";
    case "fire":
      return " 🔥 ";
    default:
      return " ";
  }
}

export function BioGeneratorTool() {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [niche, setNiche] = useState<Niche>("tech");
  const [tone, setTone] = useState<Tone>("casual");
  const [creatorName, setCreatorName] = useState("Alex Rivera");
  const [whatYouDo, setWhatYouDo] = useState("Building software & explaining AI agents");
  const [proofPoint, setProofPoint] = useState("Ex-Google • 100k+ builders");
  const [callToAction, setCallToAction] = useState("Grab my free Notion launch guide");
  const [emojiStyle, setEmojiStyle] = useState<EmojiStyle>("rich");
  const [includeHashtags, setIncludeHashtags] = useState(false);
  const [seed, setSeed] = useState(0);

  // Active copied state
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [selectedBioIndex, setSelectedBioIndex] = useState(0);

  const activePlatform = PLATFORMS[platform];

  // Generate 5 distinct variations based on state & seed
  const bioVariants = useMemo(() => {
    const what = whatYouDo.trim() || "Creating awesome content";
    const proof = proofPoint.trim();
    const cta = callToAction.trim() || "Check my link below";

    const sp = pickEmoji(emojiStyle, "sparkle");
    const rk = pickEmoji(emojiStyle, "rocket");
    const lk = pickEmoji(emojiStyle, "link");
    const tr = pickEmoji(emojiStyle, "trophy");
    const fr = pickEmoji(emojiStyle, "fire");

    const ePrefix = emojiStyle === "none" ? "" : emojiStyle === "subtle" ? "• " : "✨ ";

    // Shuffling hooks based on seed
    const hookVariations: [string[], string[], string[]] = [
      ["Helping you master", "Daily drops on", "Building & sharing", "The candid guide to"],
      ["Zero fluff.", "No gatekeeping.", "Just real results.", "Real systems."],
      ["Join the squad below:", "Tap in below:", "Everything you need:", "Start here:"],
    ];
    const hookA = hookVariations[0][seed % hookVariations[0].length] ?? "Helping you master";
    const hookB = hookVariations[1][(seed + 1) % hookVariations[1].length] ?? "Zero fluff.";
    const hookC =
      hookVariations[2][(seed + 2) % hookVariations[2].length] ?? "Join the squad below:";

    let v1 = "";
    let v2 = "";
    let v3 = "";
    let v4 = "";
    let v5 = "";

    if (platform === "tiktok") {
      // Ultra concise (80 chars max)
      v1 = `${what.slice(0, 32)} ${rk}\n${cta.slice(0, 24)}${lk}`.trim();
      v2 = `${proof ? proof.slice(0, 28) + " • " : ""}${what.slice(0, 28)}${lk}`.trim();
      v3 = `${hookA} ${what.slice(0, 25)}${fr}\n${cta.slice(0, 22)}`.trim();
      v4 = `${what.slice(0, 35)}.\n${hookC}${lk}`.trim();
      v5 = `${hookB} ${what.slice(0, 30)}${rk}`.trim();
    } else if (platform === "linkedin") {
      // Professional Headline / Summary (220 chars)
      v1 =
        `${what} | ${proof ? `${proof} | ` : ""}${cta} | Follow along for actionable insights.`.trim();
      v2 = `${what}. ${proof ? `${proof}. ` : ""}Systems for creators & founders. ${cta}`.trim();
      v3 =
        `${what} ${tr} Helping ambitious teams scale faster. ${proof ? `(${proof}). ` : ""}${cta}`.trim();
      v4 = `Building ${what}. ${proof ? `${proof}. ` : ""}Join 10k+ builders. ${cta}`.trim();
      v5 =
        `Documenting the reality of ${what}. ${proof ? `${proof}. ` : ""}Connect with me below.`.trim();
    } else {
      // Instagram, YouTube, X (150-200 chars)
      const toneFlair =
        tone === "witty"
          ? "Unapologetically building. "
          : tone === "inspiring"
            ? "Your daily reminder to build. "
            : tone === "bold"
              ? "Zero excuses. "
              : "";
      v1 = `${ePrefix}${what}${rk}\n${proof ? `${tr}${proof}\n` : ""}${lk}${cta}`;
      v2 = `${what}. ${hookB}\n${proof ? `${proof} • ` : ""}${cta}${lk}`;
      v3 = `${proof ? `${tr}${proof}\n` : ""}${ePrefix}${what}\n${hookC}${lk}${cta}`;
      v4 = `Let's master ${what} together${sp}\n${proof ? `${proof}\n` : ""}${cta}${lk}`;
      v5 = `${toneFlair}Turning coffee into ${what}${fr}\n${proof ? `${proof} | ` : ""}${cta}${lk}`;
    }

    if (includeHashtags) {
      const tags = HASHTAG_BANK[niche].slice(0, 2).join(" ");
      v1 += `\n${tags}`;
      v2 += `\n${tags}`;
      v3 += `\n${tags}`;
      v4 += `\n${tags}`;
      v5 += `\n${tags}`;
    }

    return [
      { id: 1, title: "High-Converting Bio", text: v1, badge: "Best for conversions" },
      { id: 2, title: "Punchy One-Liner", text: v2, badge: "Minimalist" },
      { id: 3, title: "Authority & Proof", text: v3, badge: "Social proof first" },
      { id: 4, title: "Community Builder", text: v4, badge: "High engagement" },
      { id: 5, title: "Witty & Authentic", text: v5, badge: "Memorable" },
    ];
  }, [
    whatYouDo,
    proofPoint,
    callToAction,
    platform,
    niche,
    tone,
    emojiStyle,
    includeHashtags,
    seed,
  ]);

  const activeBio = bioVariants[selectedBioIndex] ??
    bioVariants[0] ?? {
      id: 1,
      title: "High-Converting Bio",
      text: "",
      badge: "Best for conversions",
    };
  const charCount = activeBio.text.length;
  const isOverLimit = charCount > activePlatform.charLimit;
  const isNearLimit = charCount >= activePlatform.charLimit * 0.85 && !isOverLimit;

  const copyBioText = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      toast.success("Bio copied to clipboard!");
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error("Failed to copy bio.");
    }
  };

  const copyHashtag = async (tag: string) => {
    try {
      await navigator.clipboard.writeText(tag);
      toast.success(`Copied ${tag}!`);
    } catch {
      toast.error("Failed to copy hashtag.");
    }
  };

  const handleShuffle = () => {
    setSeed((prev) => prev + 1);
    toast.info("Regenerated copy hooks!");
  };

  const handleNicheChange = (newNiche: Niche) => {
    setNiche(newNiche);
    const selected = NICHES.find((n) => n.id === newNiche);
    if (selected) {
      setWhatYouDo(selected.sampleWork);
      setProofPoint(selected.sampleProof);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="bio-generator" />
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
              Creator Bio & Caption Generator
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Generate punchy, high-converting social bios and captions with real-time character
              limit warnings and a live mobile preview card.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-6xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Controls Card (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm space-y-7">
                {/* Platform Selector */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Target Social Platform
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPlatform(p)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          platform === p
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        {PLATFORMS[p].name}
                        <span className="ml-1.5 opacity-75 font-mono text-[10px]">
                          ({PLATFORMS[p].charLimit}c)
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Creator Niche Selector */}
                <div className="border-t border-border pt-6">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Creator Niche
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNicheChange(n.id)}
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
                </div>

                {/* Tone Selector */}
                <div className="border-t border-border pt-6">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Tone of Voice
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {TONES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTone(t.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          tone === t.id
                            ? "border-primary bg-primary/10 text-primary font-semibold"
                            : "border-border/80 bg-pale/30 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customizer Inputs */}
                <div className="border-t border-border pt-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Customize Details
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleShuffle}
                      className="h-8 rounded-lg text-xs text-primary hover:text-primary"
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      Shuffle Hooks
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="creator-name" className="text-xs font-semibold">
                        Name or Handle
                      </Label>
                      <Input
                        id="creator-name"
                        value={creatorName}
                        onChange={(e) => setCreatorName(e.target.value)}
                        placeholder="Alex Rivera or @alexrivera"
                        className="rounded-xl text-xs h-10"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="proof-point" className="text-xs font-semibold">
                        Proof Point / Credibility
                      </Label>
                      <Input
                        id="proof-point"
                        value={proofPoint}
                        onChange={(e) => setProofPoint(e.target.value)}
                        placeholder="Ex-Google • 100k+ builders"
                        className="rounded-xl text-xs h-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="what-you-do" className="text-xs font-semibold">
                      What You Do / Core Value Offer
                    </Label>
                    <Input
                      id="what-you-do"
                      value={whatYouDo}
                      onChange={(e) => setWhatYouDo(e.target.value)}
                      placeholder="Building software & explaining AI agents"
                      className="rounded-xl text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cta" className="text-xs font-semibold">
                      Call To Action (CTA)
                    </Label>
                    <Input
                      id="cta"
                      value={callToAction}
                      onChange={(e) => setCallToAction(e.target.value)}
                      placeholder="Grab my free launch guide"
                      className="rounded-xl text-xs h-10"
                    />
                  </div>

                  {/* Style Switches */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground font-medium">
                        Emoji Style:
                      </span>
                      {(["rich", "subtle", "none"] as EmojiStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setEmojiStyle(st)}
                          className={`rounded-lg px-2.5 py-1 text-xs capitalize transition ${
                            emojiStyle === st
                              ? "bg-lavender text-violet-ink font-bold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIncludeHashtags(!includeHashtags)}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                        includeHashtags
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      <Hash className="h-3.5 w-3.5" />
                      {includeHashtags ? "Hashtags On" : "Add Hashtags"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Generated Variants & Phone Mockup (5 cols) */}
              <div className="lg:col-span-5 min-w-0 space-y-6">
                {/* Smartphone Mockup Preview */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Smartphone className="h-3.5 w-3.5 text-primary" />
                      Live Phone Preview
                    </span>
                    <Badge
                      variant="outline"
                      className={`rounded-full text-[10px] font-bold ${
                        isOverLimit
                          ? "border-destructive text-destructive bg-destructive/10"
                          : isNearLimit
                            ? "border-amber-500 text-amber-600 bg-amber-50"
                            : "border-success text-success bg-success/10"
                      }`}
                    >
                      {charCount} / {activePlatform.charLimit} chars
                    </Badge>
                  </div>

                  {/* Simulated Phone Header Card */}
                  <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-sm space-y-3 text-foreground">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-violet-ink text-white font-extrabold text-sm shadow">
                        {creatorName.slice(0, 2).toUpperCase() || "QR"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold truncate">{creatorName}</span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-none" />
                        </div>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {activePlatform.handlePrefix}
                          {creatorName.toLowerCase().replace(/\s+/g, "") || "creator"}
                        </p>
                      </div>
                    </div>

                    {/* Active Bio Preview Text */}
                    <p className="text-xs leading-relaxed whitespace-pre-line text-foreground/90 font-sans">
                      {activeBio.text}
                    </p>

                    {/* Mockup Link Button */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between rounded-xl bg-lavender/60 border border-lavender px-3 py-2 text-xs font-semibold text-violet-ink transition hover:bg-lavender">
                        <div className="flex items-center gap-1.5 truncate">
                          <Globe className="h-3.5 w-3.5 text-primary flex-none" />
                          <span className="truncate">{activePlatform.linkCallout}</span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 flex-none opacity-60" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5 Distinct Bio Variants List */}
                <div className="space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Generated Variations (Click to Preview)
                  </span>

                  {bioVariants.map((v, idx) => (
                    <div
                      key={v.id}
                      className={`rounded-2xl border p-4 transition-all ${
                        selectedBioIndex === idx
                          ? "border-primary bg-primary/[0.03] shadow-md shadow-primary/5"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBioIndex(idx)}
                          aria-pressed={selectedBioIndex === idx}
                          className="flex flex-wrap items-center gap-2 text-left min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="text-xs font-bold text-violet-ink">{v.title}</span>
                          <span className="rounded bg-lavender/70 px-1.5 py-0.5 text-[10px] font-semibold text-violet-ink">
                            {v.badge}
                          </span>
                        </button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => copyBioText(v.text, idx)}
                          aria-label={`Copy ${v.title} bio`}
                          className="h-7 px-2.5 text-xs text-primary hover:text-primary shrink-0"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check className="mr-1 h-3 w-3 text-success" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="mr-1 h-3 w-3" />
                              Copy
                            </>
                          )}
                        </Button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedBioIndex(idx)}
                        aria-pressed={selectedBioIndex === idx}
                        className="block w-full text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line line-clamp-3">
                          {v.text}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{v.text.length} characters</span>
                          <span className="text-primary font-medium">
                            {selectedBioIndex === idx ? "Previewing in phone" : "Select to preview"}
                          </span>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Hashtag Drawer */}
                <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-primary" />
                    Trending {NICHES.find((n) => n.id === niche)?.label} Hashtags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {HASHTAG_BANK[niche].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => copyHashtag(tag)}
                        className="rounded-lg bg-pale/70 px-2.5 py-1 text-xs text-foreground/80 hover:bg-lavender hover:text-violet-ink transition"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conversion CTA Card */}
                <div className="rounded-3xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Turn your social bio into revenue
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Drop your dynamic QRslice link in your bio. Sell digital products, receive
                    instant UPI tips, and keep 100% of your revenue.
                  </p>
                  <Button
                    asChild
                    className="w-full rounded-2xl py-5 font-semibold shadow-md shadow-primary/20"
                  >
                    <Link to="/sign-up">
                      Create Your Bio Page Free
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
            <RelatedTools currentToolId="bio-generator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
