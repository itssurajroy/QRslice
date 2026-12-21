import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AtSign, ExternalLink, Copy, Check } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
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
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  copyText,
  defaultDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import {
  parseFacebook,
  parseGitHub,
  parseLinkedIn,
  parseTelegram,
  parseX,
  parseYouTube,
  type LinkParseResult,
} from "@/lib/qr-link-parsers";

// Final analytics slug for this tool. Registration in FREE_TOOLS and the
// tools catalog is handled by the catalog slice; the slug string is fixed.
const TOOL_SLUG = "social-qr-generator" as const;

export const Route = createFileRoute("/tools/social-qr-generator")({
  head: () => buildToolHead("social-qr-generator"),
  component: SocialQrGeneratorPage,
});

type PlatformId = "youtube" | "x" | "linkedin" | "facebook" | "telegram" | "github";

interface Platform {
  id: PlatformId;
  name: string;
  placeholder: string;
  hint: string;
  parse: (raw: string) => LinkParseResult;
}

/**
 * Per-platform parsers are shared with the dedicated platform tools
 * (qr-link-parsers), so a pasted link is validated the same way here:
 * linkedin.com/company/... stays a company page, facebook.com/groups/...
 * and x.com/home are rejected instead of being trimmed to a wrong
 * profile, and the domain is always the platform's own.
 */
const PLATFORMS: Platform[] = [
  {
    id: "youtube",
    name: "YouTube",
    placeholder: "yourchannel",
    hint: "Your channel handle, with or without @, or paste a channel, video, Shorts or playlist link.",
    parse: parseYouTube,
  },
  {
    id: "x",
    name: "X",
    placeholder: "yourhandle",
    hint: "Your X username, with or without @, or paste your x.com profile link.",
    parse: parseX,
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    placeholder: "your-name",
    hint: "Your username after linkedin.com/in/, or paste a profile, company or school page link.",
    parse: parseLinkedIn,
  },
  {
    id: "facebook",
    name: "Facebook",
    placeholder: "yourpage",
    hint: "Your Facebook username after facebook.com/, or paste the full Page or profile link.",
    parse: parseFacebook,
  },
  {
    id: "telegram",
    name: "Telegram",
    placeholder: "yourchannel",
    hint: "Your public Telegram username or channel, with or without @, or paste the t.me link.",
    parse: parseTelegram,
  },
  {
    id: "github",
    name: "GitHub",
    placeholder: "yourusername",
    hint: "Your GitHub username, owner/repository, or paste the github.com link.",
    parse: parseGitHub,
  },
];

function SocialQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [platformId, setPlatformId] = useState<PlatformId>("youtube");
  const [handleInput, setHandleInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO FOLLOW"));
  const [copied, setCopied] = useState(false);

  const platform = PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0]!;
  const parsed = handleInput.trim() ? platform.parse(handleInput) : null;
  const handleError = parsed && !parsed.ok ? parsed.error : null;
  // The parser returns one canonical, validator-screened https payload.
  const profileUrl = parsed?.ok ? parsed.payload : null;
  const valid = Boolean(profileUrl);

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, profileUrl]);

  const handleCopyLink = async () => {
    if (!profileUrl) return;
    if (await copyText(profileUrl, `${platform.name} profile link copied to clipboard.`)) {
      trackToolEvent(TOOL_SLUG, "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="social-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Social Media QR Code Generator"
          subtitle="Pick a platform, type your handle, and get a QR code that opens your profile. YouTube, X, LinkedIn, Facebook, Telegram and GitHub."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <span id="social-platform-label" className={labelCls}>
                    Platform
                  </span>
                  <div
                    role="group"
                    aria-labelledby="social-platform-label"
                    className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
                  >
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatformId(p.id)}
                        aria-pressed={platformId === p.id}
                        aria-label={`${p.name} profile QR`}
                        className={`flex min-h-11 items-center justify-center rounded-xl border px-3 py-2.5 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          platformId === p.id
                            ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
                            : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="social-handle" className={labelCls}>
                    {platform.name} handle
                  </label>
                  <div className="relative mt-2">
                    <AtSign className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="social-handle"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={handleInput}
                      onChange={(e) => setHandleInput(e.target.value)}
                      placeholder={platform.placeholder}
                      aria-invalid={Boolean(handleError)}
                      aria-describedby={handleError ? "social-handle-error" : "social-handle-hint"}
                      className={`${pillInputCls} pl-12 ${profileUrl ? "pr-24" : ""}`}
                    />
                    {profileUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="absolute right-2 top-1/2 h-9 -translate-y-1/2 gap-1 rounded-xl px-3 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                      >
                        <a href={profileUrl} target="_blank" rel="noopener noreferrer">
                          Test <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  {handleError ? (
                    <p id="social-handle-error" role="alert" className={errorCls}>
                      {handleError}
                    </p>
                  ) : (
                    <p id="social-handle-hint" className={hintCls}>
                      {profileUrl ? (
                        <>
                          This QR opens{" "}
                          <span className="font-extrabold text-[#4328D9] [overflow-wrap:anywhere]">
                            {profileUrl.replace("https://", "")}
                          </span>
                          . Check the spelling before printing.
                        </>
                      ) : (
                        platform.hint
                      )}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyLink}
                  disabled={!valid}
                  aria-label={`Copy your ${platform.name} profile link`}
                  className="min-h-11 w-full gap-2 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50 sm:w-auto sm:px-6"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Copied" : "Copy profile link"}
                </Button>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={profileUrl ?? ""}
                  valid={valid}
                  invalidMessage={`Enter your ${platform.name} handle and your QR code will appear here.`}
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={`qrslice-${platform.id}-qr`}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "One handle, no typos",
                  body: "People scan instead of typing, so long or similar-looking handles stop costing you profile visits.",
                },
                {
                  title: "Cards, resumes and booths",
                  body: "LinkedIn on a visiting card, GitHub on a resume, YouTube on a standee: the same tool covers each profile you promote offline.",
                },
                {
                  title: "Static and direct",
                  body: "The QR encodes the platform profile link itself, with no QRslice redirect. Change your handle and you will need a fresh code.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-black text-[#17142B]">{card.title}</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does scanning follow or subscribe automatically?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. The QR opens your profile or channel page, and the visitor decides what to
                    do there. QRslice is not affiliated with these platforms and cannot add
                    followers or subscribers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    I want one QR for all my profiles. What should I use?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Create a free QRslice page with all your links and encode that page with the
                    link-in-bio QR generator. One printed code then covers every platform, and you
                    can update the links without reprinting.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I paste my full profile link instead of the handle?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes. Paste the profile link and we take the handle from it, then rebuild the
                    address on the platform&apos;s real domain. The preview always shows the exact
                    address the QR will open.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads carry a small caption below the code and export at 512px. Pro
                    (₹149/month) and Business (₹299/month) remove the caption, export at 1024px and
                    unlock custom colours, frames and a centre logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="social-qr-generator" />
            <RelatedTools currentToolId="social-qr-generator" />
            <QrSliceConversionCard toolContext="social profile" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
