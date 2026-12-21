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
import { validateQrUrlInput } from "@/lib/validation";

// Final analytics slug for this tool. Registration in FREE_TOOLS and the
// tools catalog is handled by the catalog slice; the slug string is fixed.
const TOOL_SLUG = "instagram-qr-generator" as const;

export const Route = createFileRoute("/tools/instagram-qr-generator")({
  head: () => buildToolHead("instagram-qr-generator"),
  component: InstagramQrGeneratorPage,
});

/**
 * Normalise whatever the user pastes (plain username, @username, or a full
 * instagram.com profile link) down to the bare username, then apply
 * Instagram's username rules: 1-30 characters of letters, numbers, dots and
 * underscores, no leading/trailing dot and no consecutive dots.
 */
function parseInstagramUsername(
  raw: string,
): { ok: true; username: string } | { ok: false; error: string } {
  let value = raw.trim();
  // A bare username may contain dots; only a value with a slash is a link.
  if (value.includes("/")) {
    // Parse as a URL and check the host exactly, so look-alike hosts
    // (instagram.com.evil.com, notinstagram.com) never slip through.
    let url: URL | null = null;
    try {
      url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    } catch {
      url = null;
    }
    const host = url?.hostname.toLowerCase().replace(/^www\./, "") ?? "";
    if (!url || host !== "instagram.com") {
      return {
        ok: false,
        error: "Paste your instagram.com/yourbrand profile link, or just type the username.",
      };
    }
    const segment = url.pathname.split("/").filter(Boolean)[0] ?? "";
    // instagram.com/p/..., /reel/..., /explore/ and friends are posts and
    // app screens, not usernames.
    const reserved = [
      "p",
      "reel",
      "reels",
      "explore",
      "accounts",
      "stories",
      "tv",
      "direct",
      "about",
      "developer",
      "legal",
      "privacy",
      "terms",
    ];
    if (reserved.includes(segment.toLowerCase())) {
      return {
        ok: false,
        error:
          "That link opens a post or app screen, not a profile. Paste your instagram.com/yourbrand profile link.",
      };
    }
    value = segment;
  }
  value = value.replace(/^@+/, "").replace(/\/+$/, "");
  if (!value) {
    return { ok: false, error: "Enter your Instagram username, for example yourbrand." };
  }
  if (value.length > 30) {
    return { ok: false, error: "Instagram usernames are at most 30 characters." };
  }
  if (!/^[A-Za-z0-9._]+$/.test(value)) {
    return {
      ok: false,
      error: "Usernames can only use letters, numbers, dots and underscores.",
    };
  }
  if (value.startsWith(".") || value.endsWith(".")) {
    return { ok: false, error: "Usernames cannot start or end with a dot." };
  }
  if (value.includes("..")) {
    return { ok: false, error: "Usernames cannot contain two dots in a row." };
  }
  return { ok: true, username: value.toLowerCase() };
}

function InstagramQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [usernameInput, setUsernameInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO FOLLOW"));
  const [copied, setCopied] = useState(false);

  const trimmed = usernameInput.trim();
  const parsed = trimmed ? parseInstagramUsername(trimmed) : null;
  const username = parsed?.ok ? parsed.username : null;
  const usernameError = parsed && !parsed.ok ? parsed.error : null;

  // Screen the built profile URL through the shared QR URL validator too,
  // so the payload is always a clean public https address.
  const profileCheck = username ? validateQrUrlInput(`https://instagram.com/${username}`) : null;
  const profileUrl = profileCheck?.ok ? profileCheck.url : null;
  const valid = Boolean(profileUrl);

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, profileUrl]);

  const handleCopyLink = async () => {
    if (!profileUrl) return;
    if (await copyText(profileUrl, "Instagram profile link copied to clipboard.")) {
      trackToolEvent(TOOL_SLUG, "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="instagram-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Instagram QR Code Generator"
          subtitle="Type your username and get a QR code that opens your Instagram profile. Put it on packaging, counters, posters and visiting cards."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="instagram-username" className={labelCls}>
                    Instagram username
                  </label>
                  <div className="relative mt-2">
                    <AtSign className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="instagram-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="yourbrand"
                      aria-invalid={Boolean(usernameError)}
                      aria-describedby={
                        usernameError ? "instagram-username-error" : "instagram-username-hint"
                      }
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
                  {usernameError ? (
                    <p id="instagram-username-error" role="alert" className={errorCls}>
                      {usernameError}
                    </p>
                  ) : (
                    <p id="instagram-username-hint" className={hintCls}>
                      {profileUrl ? (
                        <>
                          This QR opens{" "}
                          <span className="font-extrabold text-[#4328D9] [overflow-wrap:anywhere]">
                            instagram.com/{username}
                          </span>
                          . Check the spelling before printing.
                        </>
                      ) : (
                        "Just the username, with or without @. Pasting your full profile link works too."
                      )}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyLink}
                  disabled={!valid}
                  aria-label="Copy your Instagram profile link"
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
                  invalidMessage="Enter your Instagram username and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-instagram-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Packaging and counters",
                  body: "Print the QR on boxes, bags, bills and counter cards so customers land on your profile while the purchase is still fresh.",
                },
                {
                  title: "Events and pop-ups",
                  body: "A standee with this QR turns footfall into profile visits without anyone typing a long username from memory.",
                },
                {
                  title: "Static and direct",
                  body: "The QR encodes your instagram.com profile link itself, with no QRslice redirect. If you change your username, print a fresh code.",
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
                    Does scanning follow me automatically?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. The QR opens your profile page, and the visitor chooses whether to follow.
                    QRslice is not affiliated with Instagram or Meta and cannot add followers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What if I change my username later?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The printed QR still points at the old username, so generate a new code after a
                    rename. To avoid reprinting, put a QRslice page link on packaging and update the
                    Instagram link on that page instead.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    PNG or SVG for print?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Use SVG for packaging, posters and anything a print shop will scale. PNG is
                    512px on Free and 1024px on Pro, which suits screens, stories and small cards.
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

            <ToolGuide toolId="instagram-qr-generator" />
            <RelatedTools currentToolId="instagram-qr-generator" />
            <QrSliceConversionCard toolContext="Instagram profile" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
