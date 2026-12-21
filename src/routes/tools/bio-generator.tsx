import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  ArrowRight,
  ShieldCheck,
  Hash,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";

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
    linkCallout: "qrslice.com/yourname",
  },
  tiktok: {
    name: "TikTok",
    charLimit: 80,
    handlePrefix: "@",
    linkCallout: "qrslice.com/yourname",
  },
  youtube: {
    name: "YouTube",
    charLimit: 200,
    handlePrefix: "@",
    linkCallout: "qrslice.com/yourname",
  },
  twitter: {
    name: "X (Twitter)",
    charLimit: 160,
    handlePrefix: "@",
    linkCallout: "qrslice.com/yourname",
  },
  linkedin: {
    name: "LinkedIn",
    charLimit: 220,
    handlePrefix: "in/",
    linkCallout: "qrslice.com/yourname",
  },
};

const NICHES: { id: Niche; label: string; sampleWork: string; sampleProof: string }[] = [
  {
    id: "tech",
    label: "Tech & AI",
    sampleWork: "Building software & explaining AI agents",
    sampleProof: "Posting weekly tech tutorials",
  },
  {
    id: "finance",
    label: "Finance & Wealth",
    sampleWork: "Explaining saving and index investing basics",
    sampleProof: "Sharing my own investing journal",
  },
  {
    id: "fitness",
    label: "Fitness & Health",
    sampleWork: "Science-based fat loss & hypertrophy programs",
    sampleProof: "Sharing weekly workout plans",
  },
  {
    id: "lifestyle",
    label: "Lifestyle & Travel",
    sampleWork: "Documenting slow travel and everyday life",
    sampleProof: "New travel notes every week",
  },
  {
    id: "gaming",
    label: "Gaming & Esports",
    sampleWork: "High-tier gameplay & tactical breakdowns",
    sampleProof: "Streaming on weekends",
  },
  {
    id: "beauty",
    label: "Beauty & Skincare",
    sampleWork: "Testing skincare routines and sharing results",
    sampleProof: "Honest reviews, no filters",
  },
  {
    id: "education",
    label: "Education & Career",
    sampleWork: "Career lessons and study resources",
    sampleProof: "Sharing what I learn each week",
  },
  {
    id: "food",
    label: "Food & Recipes",
    sampleWork: "Easy 20-minute gourmet high-protein recipes",
    sampleProof: "New recipes every week",
  },
  {
    id: "art",
    label: "Art & Design",
    sampleWork: "UI/UX design systems & 3D motion graphics",
    sampleProof: "Sharing design process and templates",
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

export function BioGeneratorTool() {
  useToolOpen("bio-generator");
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [niche, setNiche] = useState<Niche>("tech");
  const [tone, setTone] = useState<Tone>("casual");
  const [creatorName, setCreatorName] = useState("Alex Creator");
  const [whatYouDo, setWhatYouDo] = useState("Building software & explaining AI agents");
  const [proofPoint, setProofPoint] = useState("Posting weekly tech tutorials");
  const [callToAction, setCallToAction] = useState("See my latest guide");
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
      ["Zero fluff.", "No gatekeeping.", "Just practical ideas.", "Real systems."],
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
      v4 =
        `Building ${what}. ${proof ? `${proof}. ` : ""}Follow along for weekly posts. ${cta}`.trim();
      v5 =
        `Documenting the reality of ${what}. ${proof ? `${proof}. ` : ""}Connect with me below.`.trim();
    } else {
      // Instagram, YouTube, X (150-200 chars)
      const toneFlair =
        tone === "witty"
          ? "Serious work, not-so-serious posts. "
          : tone === "inspiring"
            ? "Small steps, shared weekly. "
            : tone === "bold"
              ? "No fluff. Just the work. "
              : tone === "professional"
                ? "Practical insights, shared clearly. "
                : tone === "minimalist"
                  ? ""
                  : "Hi, I share what I am learning. ";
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
      { id: 1, title: "Clear and Direct", text: v1, badge: "Value first" },
      { id: 2, title: "Punchy One-Liner", text: v2, badge: "Minimalist" },
      { id: 3, title: "Proof First", text: v3, badge: "Your proof first" },
      { id: 4, title: "Community Builder", text: v4, badge: "Invitation style" },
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
      title: "Clear and Direct",
      text: "",
      badge: "Value first",
    };
  const charCount = [...activeBio.text].length;
  const isOverLimit = charCount > activePlatform.charLimit;
  const isNearLimit = charCount >= activePlatform.charLimit * 0.85 && !isOverLimit;

  const copyBioText = async (text: string, index: number) => {
    if (await copyTextToClipboard(text)) {
      setCopiedIndex(index);
      trackToolEvent("bio-generator", "copy");
      toast.success("Bio copied to clipboard!");
      setTimeout(() => setCopiedIndex(null), 2000);
    } else {
      toast.error("Copy failed. Select the bio text and copy it manually.");
    }
  };

  const copyHashtag = async (tag: string) => {
    if (await copyTextToClipboard(tag)) {
      trackToolEvent("bio-generator", "copy");
      toast.success(`Copied ${tag}!`);
    } else toast.error("Copy failed. Copy the hashtag manually.");
  };

  const handleShuffle = () => {
    trackToolEvent("bio-generator", "generate");
    setSeed((prev) => prev + 1);
    toast.info("Regenerated copy hooks!");
  };

  const handleNicheChange = (newNiche: Niche) => {
    setNiche(newNiche);
    const selected = NICHES.find((n) => n.id === newNiche);
    if (!selected) return;
    // Only replace untouched sample text; never overwrite words the user typed.
    const sampleWorks = NICHES.map((n) => n.sampleWork);
    const sampleProofs = NICHES.map((n) => n.sampleProof);
    if (!whatYouDo.trim() || sampleWorks.includes(whatYouDo.trim())) {
      setWhatYouDo(selected.sampleWork);
    }
    if (!proofPoint.trim() || sampleProofs.includes(proofPoint.trim())) {
      setProofPoint(selected.sampleProof);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased selection:bg-[#EEEAFE] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <ToolJsonLd toolId="bio-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="pt-10 pb-8 text-center md:pt-14 md:pb-10">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <h1 className="text-balance text-[2rem] font-black leading-[1.08] tracking-tight text-[#17142B] sm:text-4xl md:text-5xl">
              Creator Bio & Caption Generator
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4566]">
              Draft clear social bios with character-limit warnings and a live mobile preview. Edit
              every line so it only claims what is true for you.
            </p>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Controls Card (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-2xl border border-[#E4DEFF] bg-white p-5 text-[#17142B] shadow-sm sm:p-6 md:p-8 space-y-7">
                {/* Platform Selector */}
                <div>
                  <span
                    id="bio-platform-label"
                    className="block text-sm font-extrabold text-[#17142B]"
                  >
                    Target Social Platform
                  </span>
                  <div
                    role="group"
                    aria-labelledby="bio-platform-label"
                    className="mt-2.5 flex flex-wrap gap-2"
                  >
                    {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={platform === p}
                        onClick={() => setPlatform(p)}
                        className={`min-h-11 rounded-xl border px-4 py-2.5 text-xs font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          platform === p
                            ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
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
                  <span className="block text-sm font-extrabold text-[#17142B]">Creator Niche</span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        aria-pressed={niche === n.id}
                        onClick={() => handleNicheChange(n.id)}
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
                </div>

                {/* Tone Selector */}
                <div className="border-t border-border pt-6">
                  <span className="block text-sm font-extrabold text-[#17142B]">Tone of Voice</span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {TONES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={tone === t.id}
                        onClick={() => setTone(t.id)}
                        className={`min-h-11 rounded-xl border px-4 py-2.5 text-xs font-medium outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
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
                    <span className="text-sm font-extrabold text-[#17142B]">Customize Details</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleShuffle}
                      className="min-h-11 rounded-xl px-4 text-xs font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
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
                        maxLength={60}
                        value={creatorName}
                        onChange={(e) => setCreatorName(e.target.value)}
                        placeholder="Your name or @yourhandle"
                        className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="proof-point" className="text-xs font-semibold">
                        Proof Point / Credibility
                      </Label>
                      <Input
                        id="proof-point"
                        maxLength={120}
                        value={proofPoint}
                        onChange={(e) => setProofPoint(e.target.value)}
                        placeholder="Only add proof that is true for you"
                        className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="what-you-do" className="text-xs font-semibold">
                      What You Do / Core Value Offer
                    </Label>
                    <Input
                      id="what-you-do"
                      maxLength={160}
                      value={whatYouDo}
                      onChange={(e) => setWhatYouDo(e.target.value)}
                      placeholder="Building software & explaining AI agents"
                      className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cta" className="text-xs font-semibold">
                      Call To Action (CTA)
                    </Label>
                    <Input
                      id="cta"
                      maxLength={80}
                      value={callToAction}
                      onChange={(e) => setCallToAction(e.target.value)}
                      placeholder="See my latest guide"
                      className="h-11 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm text-[#17142B] shadow-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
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
                          aria-pressed={emojiStyle === st}
                          onClick={() => setEmojiStyle(st)}
                          className={`min-h-11 rounded-xl px-3.5 py-2 text-xs font-bold capitalize outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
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
                      aria-pressed={includeHashtags}
                      onClick={() => setIncludeHashtags(!includeHashtags)}
                      className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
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
                {/* 5 Distinct Bio Variants List */}
                <div className="space-y-3">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Generated Variations (Click to Preview)
                  </span>

                  {bioVariants.map((v, idx) => (
                    <div
                      key={v.id}
                      className={`rounded-2xl border p-4 transition-all ${
                        selectedBioIndex === idx
                          ? "border-primary bg-primary/[0.03] shadow-sm shadow-primary/5"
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
                          disabled={[...v.text].length > activePlatform.charLimit}
                          title={
                            [...v.text].length > activePlatform.charLimit
                              ? "Over the character limit — shorten before copying"
                              : undefined
                          }
                          onClick={() => copyBioText(v.text, idx)}
                          aria-label={`Copy ${v.title} bio`}
                          className="min-h-11 shrink-0 rounded-xl px-4 text-xs font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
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
                        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#4B4566]">
                          {v.text}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span
                            className={
                              [...v.text].length > activePlatform.charLimit
                                ? "font-bold text-red-700"
                                : ""
                            }
                          >
                            {[...v.text].length} / {activePlatform.charLimit} characters
                            {[...v.text].length > activePlatform.charLimit
                              ? " — over limit, shorten before posting"
                              : ""}
                          </span>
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
                  <span className="text-sm font-extrabold text-[#17142B] flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-primary" />
                    Suggested {NICHES.find((n) => n.id === niche)?.label} Hashtags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {HASHTAG_BANK[niche].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => copyHashtag(tag)}
                        className="min-h-11 rounded-xl bg-[#EEEAFE] px-3.5 py-2 text-xs font-bold text-[#4328D9] outline-none transition hover:bg-[#DDD6FE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conversion CTA Card */}
                <div className="rounded-2xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Put all your links in one bio page
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Put your QRslice link in your bio to share your links, products, and UPI tip
                    option from one page.
                  </p>
                  <Button
                    asChild
                    className="w-full rounded-xl bg-[#5738F5] py-6 text-sm font-extrabold text-white shadow-sm hover:bg-[#4328D9]"
                  >
                    <Link to="/sign-up">
                      Create Your Bio Page Free
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Right Column: sticky phone preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0 space-y-6 lg:sticky lg:top-24">
                {/* Smartphone Mockup Preview */}
                <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#17142B] flex items-center gap-1.5">
                      <Smartphone className="h-3.5 w-3.5 text-primary" />
                      Live Phone Preview
                    </span>
                    <Badge
                      variant="outline"
                      className={`rounded-xl text-[10px] font-bold ${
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
                      <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#5738F5] text-white font-extrabold text-sm shadow">
                        {creatorName.replace(/^@/, "").trim().slice(0, 2).toUpperCase() || "QR"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold truncate">
                            {creatorName.trim() || "Your name"}
                          </span>
                        </div>
                        <p className="truncate text-[11px] font-mono text-[#6B6584]">
                          {activePlatform.handlePrefix}
                          {creatorName
                            .toLowerCase()
                            .replace(/^@/, "")
                            .replace(/[^a-z0-9._]/g, "") || "creator"}
                        </p>
                      </div>
                    </div>

                    {/* Active Bio Preview Text */}
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#17142B]">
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
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <ToolGuide toolId="bio-generator" />
            <RelatedTools currentToolId="bio-generator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
