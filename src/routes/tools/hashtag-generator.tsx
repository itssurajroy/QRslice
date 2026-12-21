import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Copy, Hash } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  ToolHero,
  copyText,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/hashtag-generator")({
  head: () => buildToolHead("hashtag-generator"),
  component: HashtagGeneratorPage,
});

type Platform = "instagram" | "youtube" | "x";

const PLATFORMS: Record<
  Platform,
  { name: string; limitNote: string; setSizes: [number, number, number] }
> = {
  instagram: {
    name: "Instagram",
    limitNote:
      "Instagram allows up to 30 hashtags in a caption. Fewer, relevant tags are usually easier to read — pick the set size that fits your post.",
    setSizes: [5, 15, 30],
  },
  youtube: {
    name: "YouTube",
    limitNote:
      "YouTube shows the first three hashtags above the title and ignores all of them if a description contains more than 15. Keep the full set at 15 or fewer.",
    setSizes: [3, 8, 15],
  },
  x: {
    name: "X (Twitter)",
    limitNote:
      "X has no hard hashtag limit, but posts read better with one or two. The larger sets here are for picking from, not pasting whole.",
    setSizes: [2, 3, 5],
  },
};

function titleCaseWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Rule-based hashtag suggestions built from the topic words only — no
 * trend data, no reach estimates. Order is most-specific first so the
 * smaller sets stay the most relevant. Duplicates and tags over
 * 40 characters are dropped.
 */
function buildHashtagPool(topic: string, indiaAudience: boolean): string[] {
  const words = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  if (words.length === 0) return [];

  const joined = words.map(titleCaseWord).join("");
  const first = titleCaseWord(words[0] ?? "");
  const pool: string[] = [`#${joined}`];

  // Each topic word on its own (when the topic has more than one).
  if (words.length > 1) {
    for (const word of words) pool.push(`#${titleCaseWord(word)}`);
  }

  const suffixes = [
    "Tips",
    "Guide",
    "Daily",
    "Life",
    "Community",
    "Lovers",
    "World",
    "Hub",
    "Club",
    "Journey",
    "Diaries",
    "Vibes",
    "Goals",
    "Inspiration",
    "ForBeginners",
    "101",
    "Hacks",
    "Ideas",
    "Trends",
    "Reels",
    "Shorts",
    "Video",
    "Creator",
    "Content",
    "Explore",
    "Discover",
    "Trending",
    "Viral",
    "FYP",
    "ForYou",
  ];
  for (const suffix of suffixes) pool.push(`#${joined}${suffix}`);

  const prefixes = ["Best", "Daily", "Love", "My", "The", "Insta", "Pro"];
  for (const prefix of prefixes) pool.push(`#${prefix}${joined}`);

  if (indiaAudience) {
    pool.push(
      `#${joined}India`,
      `#India${joined}`,
      `#${first}India`,
      "#India",
      "#IndianCreator",
      "#DesiCreator",
      "#MadeInIndia",
    );
  }

  const seen = new Set<string>();
  return pool.filter((tag) => {
    const key = tag.toLowerCase();
    if (seen.has(key) || tag.length > 41) return false;
    seen.add(key);
    return true;
  });
}

function HashtagGeneratorPage() {
  useToolOpen("hashtag-generator");
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [indiaAudience, setIndiaAudience] = useState(true);
  const [copiedSet, setCopiedSet] = useState<string | null>(null);

  const topicError =
    topic.trim() === ""
      ? "Enter a keyword or topic, for example “street food” or “fitness”."
      : topic.trim().length > 60
        ? "Keep the topic to 60 characters or fewer."
        : !/[a-z0-9]/i.test(topic)
          ? "Use letters or numbers in your topic so hashtags can be built from it."
          : null;

  const pool = topicError ? [] : buildHashtagPool(topic, indiaAudience);
  const platformInfo = PLATFORMS[platform];
  const sets = [
    { id: "focused", name: "Focused set", tags: pool.slice(0, platformInfo.setSizes[0]) },
    { id: "balanced", name: "Balanced set", tags: pool.slice(0, platformInfo.setSizes[1]) },
    { id: "full", name: "Full set", tags: pool.slice(0, platformInfo.setSizes[2]) },
  ].filter((set) => set.tags.length > 0);

  useEffect(() => {
    if (pool.length > 0) trackToolEvent("hashtag-generator", "generate");
    // pool identity changes every render; key on its inputs instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, platform, indiaAudience]);

  const handleCopy = async (setId: string, tags: string[]) => {
    if (await copyText(tags.join(" "), "Hashtags copied to clipboard.")) {
      trackToolEvent("hashtag-generator", "copy");
      setCopiedSet(setId);
      setTimeout(() => setCopiedSet(null), 2000);
    }
  };

  const toggleCls = (active: boolean) =>
    `flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
      active
        ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
        : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
    }`;

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="hashtag-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Hashtag Generator"
          subtitle="Turn a topic into ready-to-paste hashtag sets for Instagram, YouTube, or X — sized to each platform's limits."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className={`space-y-6 ${toolCardCls}`}>
              <div>
                <label htmlFor="hashtag-topic" className={labelCls}>
                  Keyword or topic *
                </label>
                <div className="relative mt-2">
                  <Hash className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                  <Input
                    id="hashtag-topic"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="street food, fitness, travel vlog…"
                    aria-invalid={Boolean(topicError && topic)}
                    aria-describedby={
                      topicError && topic ? "hashtag-topic-error" : "hashtag-topic-hint"
                    }
                    className={`${pillInputCls} pl-12`}
                  />
                </div>
                {topicError && topic ? (
                  <p id="hashtag-topic-error" role="alert" className={errorCls}>
                    {topicError}
                  </p>
                ) : (
                  <p id="hashtag-topic-hint" className={hintCls}>
                    Suggestions are built from your words by simple rules — they are starting points
                    to edit, not trending-tag data or reach predictions.
                  </p>
                )}
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <span id="hashtag-platform-label" className={labelCls}>
                    Platform
                  </span>
                  <div
                    role="group"
                    aria-labelledby="hashtag-platform-label"
                    className="mt-3 grid grid-cols-3 gap-2"
                  >
                    {(Object.keys(PLATFORMS) as Platform[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPlatform(id)}
                        aria-pressed={platform === id}
                        className={toggleCls(platform === id)}
                      >
                        {PLATFORMS[id].name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span id="hashtag-audience-label" className={labelCls}>
                    Audience
                  </span>
                  <div
                    role="group"
                    aria-labelledby="hashtag-audience-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setIndiaAudience(true)}
                      aria-pressed={indiaAudience}
                      className={toggleCls(indiaAudience)}
                    >
                      India-focused
                    </button>
                    <button
                      type="button"
                      onClick={() => setIndiaAudience(false)}
                      aria-pressed={!indiaAudience}
                      className={toggleCls(!indiaAudience)}
                    >
                      Global
                    </button>
                  </div>
                </div>
              </div>

              <p className="rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE]/60 px-5 py-4 text-sm font-medium leading-relaxed text-[#4B4566]">
                {platformInfo.limitNote}
              </p>

              {sets.length > 0 ? (
                <div className="space-y-5">
                  {sets.map((set) => (
                    <div key={set.id} className="rounded-2xl border border-[#DDD6FE] bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-sm font-extrabold text-[#17142B]">
                          {set.name}{" "}
                          <span className="font-bold text-[#6B6584]">
                            · {set.tags.length} hashtags
                          </span>
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleCopy(set.id, set.tags)}
                          className="flex min-h-11 items-center gap-2 rounded-xl bg-[#5738F5] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm outline-none transition hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                        >
                          {copiedSet === set.id ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          {copiedSet === set.id ? "Copied" : "Copy set"}
                        </button>
                      </div>
                      <p className="mt-3 break-words text-sm font-semibold leading-relaxed text-[#4328D9]">
                        {set.tags.join(" ")}
                      </p>
                    </div>
                  ))}
                  <p className={hintCls}>
                    Tip: delete any tag that does not match your actual post. Relevant tags help the
                    right people find it; unrelated tags do not.
                  </p>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-[#DDD6FE] px-5 py-8 text-center text-sm font-medium text-[#6B6584]">
                  Enter a topic above and your hashtag sets will appear here.
                </p>
              )}
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Are these trending hashtags?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No — and we will not pretend otherwise. These sets are generated from your topic
                    words with fixed patterns (topic + Tips, Guide, Community, and so on). They save
                    typing and keep you within platform limits; check the platform itself for what
                    is currently popular in your niche.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How many hashtags should I actually use?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Instagram allows 30, YouTube ignores hashtags beyond 15 in a description, and X
                    posts read best with one or two. Within those limits, relevance beats quantity —
                    a smaller set that matches the post is the safer choice.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why CamelCase hashtags like #StreetFood?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Capitalising each word makes multi-word tags easier for people and screen
                    readers to parse. Platforms treat #StreetFood and #streetfood as the same tag.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="hashtag-generator" />
            <RelatedTools currentToolId="hashtag-generator" />
            <QrSliceConversionCard toolContext="hashtag sets" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
