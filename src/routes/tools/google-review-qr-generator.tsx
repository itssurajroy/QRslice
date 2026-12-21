import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Link as LinkIcon, ExternalLink, Copy, Check, Printer } from "lucide-react";
import { toast } from "sonner";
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
import { StandeeDesigner } from "@/components/qr/StandeeDesigner";
import { downloadFile } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  buildExportPng,
  copyText,
  defaultDesign,
  effectiveDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { validateQrUrlInput } from "@/lib/validation";
import { ReviewStandeeArt } from "@/components/illustrations/HostedArt";

// Final analytics slug for this tool. Registration in FREE_TOOLS and the
// tools catalog is handled by the catalog slice; the slug string is fixed.
const TOOL_SLUG = "google-review-qr-generator" as const;

export const Route = createFileRoute("/tools/google-review-qr-generator")({
  head: () => buildToolHead("google-review-qr-generator"),
  component: GoogleReviewQrGeneratorPage,
});

/**
 * Accept only https links that point at Google review / place surfaces:
 * g.page short links, Google Maps place links (including country domains
 * such as google.co.in/maps), maps.app.goo.gl share links and
 * search.google.com review links. Everything else is rejected so the QR
 * can never quietly send customers somewhere else.
 */
function validateGoogleReviewLink(
  raw: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const base = validateQrUrlInput(raw);
  if (!base.ok) return base;
  let parsed: URL;
  try {
    parsed = new URL(base.url);
  } catch {
    return { ok: false, error: "That does not look like a valid Google review link." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Use the https version of your Google review link." };
  }
  const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  const path = parsed.pathname.toLowerCase();
  const isGoogleMapsHost =
    /^(www\.|maps\.)?google\.[a-z]{2,}(\.[a-z]{2})?$/.test(host) && path.startsWith("/maps");
  const accepted =
    host === "g.page" ||
    host === "maps.app.goo.gl" ||
    host === "search.google.com" ||
    isGoogleMapsHost;
  if (!accepted) {
    return {
      ok: false,
      error:
        "Paste a Google review or place link, for example a g.page link, a google.com/maps place link, or a maps.app.goo.gl share link.",
    };
  }
  return { ok: true, url: parsed.href };
}

/**
 * Printable standee PNG: headline band, QR, optional business name and the
 * plan caption. Free exports carry "Made with QRslice" and a 512px QR;
 * Pro/Business exports are 1024px with no caption. All text is drawn with
 * canvas fillText, so user text can never inject markup.
 */
async function buildStandeePng(opts: {
  payload: string;
  design: QrDesign;
  isPro: boolean;
  businessName: string;
}): Promise<string> {
  const qrSize = opts.isPro ? 1024 : 512;
  const qrUrl = await buildExportPng({
    payload: opts.payload,
    design: effectiveDesign(opts.design, opts.isPro),
    watermark: false,
    errorCorrectionLevel: "M",
    qrSize,
  });
  const pad = Math.round(qrSize * 0.12);
  const width = qrSize + pad * 2;
  const headerH = Math.round(qrSize * 0.34);
  const nameH = opts.businessName ? Math.round(qrSize * 0.11) : 0;
  const subH = Math.round(qrSize * 0.1);
  const captionH = opts.isPro ? 0 : Math.round(qrSize * 0.075);
  const height = headerH + pad + qrSize + nameH + subH + captionH + pad;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrUrl;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, headerH);
  gradient.addColorStop(0, "#4328D9");
  gradient.addColorStop(1, "#5738F5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, headerH);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EEEAFE";
  ctx.font = `800 ${Math.round(qrSize * 0.055)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("★★★★★", width / 2, headerH * 0.3, width - pad);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${Math.round(qrSize * 0.085)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("Review us on Google", width / 2, headerH * 0.68, width - pad);

  const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = qrUrl;
  });
  if (!qrImg) return qrUrl;
  const qrY = headerH + pad;
  ctx.drawImage(qrImg, pad, qrY, qrSize, qrSize);

  let cursorY = qrY + qrSize;
  if (opts.businessName) {
    ctx.fillStyle = "#17142B";
    ctx.font = `800 ${Math.round(qrSize * 0.055)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(opts.businessName.slice(0, 60), width / 2, cursorY + nameH / 2, width - pad);
    cursorY += nameH;
  }
  ctx.fillStyle = "#4B4566";
  ctx.font = `600 ${Math.round(qrSize * 0.042)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("Scan with your phone camera", width / 2, cursorY + subH / 2, width - pad);
  cursorY += subH;

  if (!opts.isPro) {
    ctx.fillStyle = "#6B6584";
    ctx.font = `700 ${Math.round(qrSize * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("Made with QRslice", width / 2, cursorY + captionH / 2, width - pad);
  }
  return canvas.toDataURL("image/png");
}

function GoogleReviewQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [linkInput, setLinkInput] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("REVIEW US ON GOOGLE"));
  const [copied, setCopied] = useState(false);
  const [standeeBusy, setStandeeBusy] = useState(false);

  const trimmed = linkInput.trim();
  const validation = trimmed ? validateGoogleReviewLink(trimmed) : null;
  const verifiedUrl = validation?.ok ? validation.url : null;
  const valid = Boolean(verifiedUrl);
  const linkError = validation && !validation.ok ? validation.error : null;

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, verifiedUrl]);

  const handleCopyLink = async () => {
    if (!verifiedUrl) return;
    if (await copyText(verifiedUrl, "Google review link copied to clipboard.")) {
      trackToolEvent(TOOL_SLUG, "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStandee = async () => {
    if (!verifiedUrl || standeeBusy) return;
    setStandeeBusy(true);
    try {
      const url = await buildStandeePng({
        payload: verifiedUrl,
        design,
        isPro,
        businessName: businessName.trim(),
      });
      downloadFile("qrslice-google-review-standee.png", url, "image/png");
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success("Printable standee PNG downloaded.");
    } catch {
      toast.error("Standee download failed. Please try again.");
    } finally {
      setStandeeBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="google-review-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Google Review QR Code Generator"
          subtitle="Turn your Google review link into a QR code and a printable counter standee, so happy customers can reach your review page in one scan."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="google-review-link" className={labelCls}>
                    Your Google review or place link
                  </label>
                  <div className="relative mt-2">
                    <LinkIcon className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="google-review-link"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value)}
                      placeholder="https://g.page/r/your-business/review"
                      aria-invalid={Boolean(linkError)}
                      aria-describedby={
                        linkError ? "google-review-link-error" : "google-review-link-hint"
                      }
                      className={`${pillInputCls} pl-12 ${verifiedUrl ? "pr-24" : ""}`}
                    />
                    {verifiedUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="absolute right-2 top-1/2 h-9 -translate-y-1/2 gap-1 rounded-xl px-3 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                      >
                        <a href={verifiedUrl} target="_blank" rel="noopener noreferrer">
                          Test <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  {linkError ? (
                    <p id="google-review-link-error" role="alert" className={errorCls}>
                      {linkError}
                    </p>
                  ) : (
                    <p id="google-review-link-hint" className={hintCls}>
                      In Google Business Profile, open &ldquo;Ask for reviews&rdquo; and copy the
                      link it gives you. We only accept Google review and place links, so the QR
                      always sends customers to Google.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="google-business-name" className={labelCls}>
                    Business name on the standee{" "}
                    <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id="google-business-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value.slice(0, 60))}
                    placeholder="e.g. Sharma Cafe"
                    autoComplete="organization"
                    aria-describedby="google-business-name-hint"
                    className={`${pillInputCls} mt-2`}
                  />
                  <p id="google-business-name-hint" className={hintCls}>
                    Printed under the QR on the standee download only. It is not encoded in the QR
                    code itself.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Button
                    type="button"
                    onClick={handleStandee}
                    disabled={!valid || standeeBusy}
                    aria-busy={standeeBusy}
                    aria-label="Download printable review standee PNG"
                    className="min-h-11 gap-2 rounded-xl bg-[#5738F5] text-sm font-extrabold text-white hover:bg-[#4328D9] disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4" />
                    {standeeBusy ? "Preparing…" : "Download standee PNG"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLink}
                    disabled={!valid}
                    aria-label="Copy your Google review link"
                    className="min-h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Copied" : "Copy review link"}
                  </Button>
                </div>
                <p className={hintCls}>
                  Free standees use a 512px QR with a small &ldquo;Made with QRslice&rdquo; caption.
                  Pro (₹149/month) and Business (₹299/month) standees use a 1024px QR with no
                  caption. Print at A5 or A6 and test-scan before putting it on the counter.
                </p>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={verifiedUrl ?? ""}
                  valid={valid}
                  invalidMessage="Paste your Google review link and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-google-review-qr"
                />
              </div>
            </div>

            <div className="mt-8">
              <StandeeDesigner
                payload={verifiedUrl ?? ""}
                valid={valid}
                headline="Review us on Google"
                eyebrow="Google reviews"
                businessName={businessName.trim()}
                subline="Scan with your phone camera"
                isPro={isPro}
                fileNamePrefix="qrslice-google-review-standee"
                onExport={() => trackToolEvent(TOOL_SLUG, "download_png")}
              />
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Where to find your link",
                  body: 'Open your Google Business Profile, choose "Ask for reviews", and copy the short link. That link opens your review form directly.',
                },
                {
                  title: "Static and direct",
                  body: "The QR encodes your Google link itself, with no QRslice redirect in between. It keeps working as long as the Google link does.",
                },
                {
                  title: "Ask, never buy reviews",
                  body: "QRslice only makes the code. Genuine reviews come from real customers, and Google can remove reviews that break its policies.",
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

            <section
              aria-label="Review standee example"
              className="mt-8 grid items-center gap-5 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6 md:grid-cols-2"
            >
              <figure className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]">
                <ReviewStandeeArt className="block h-auto w-full" />
              </figure>
              <div>
                <h2 className="text-xl font-black text-[#17142B]">One standee at the counter</h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                  Place the printed standee where customers pay or collect their order. A quick scan
                  opens your Google review page while the experience is still fresh, with no link to
                  type and no app to install.
                </p>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B4566]">
                  Print at A5 or A6, keep the code at least 3 cm wide, and test-scan the printed
                  copy before it goes on display.
                </p>
              </div>
            </section>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Which Google links work here?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Review links from Google Business Profile (g.page), Google Maps place links,
                    maps.app.goo.gl share links and search.google.com review links. Other websites
                    are rejected on purpose; use the URL QR generator for general links.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does QRslice create or manage my Google reviews?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. QRslice is not affiliated with Google and does not post, buy or manage
                    reviews. The QR simply opens the Google link you paste, where the customer
                    writes their own review.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What size should I print the standee?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    A5 or A6 on a counter works well for most shops. Keep the QR at least 3 cm wide
                    in print, avoid glossy reflections over the code, and test-scan the printed copy
                    with two different phones.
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

            <ToolGuide toolId="google-review-qr-generator" />
            <RelatedTools currentToolId="google-review-qr-generator" />
            <QrSliceConversionCard toolContext="Google review link" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
