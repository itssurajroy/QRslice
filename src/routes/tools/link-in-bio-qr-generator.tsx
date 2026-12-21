import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";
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
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { publicUrl, validateUsername } from "@/lib/validation";
import { qrSize } from "@/lib/access";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import { PhoneFrame } from "@/components/landing/PhoneFrame";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { sampleProfile, sampleBlocks, sampleProducts } from "@/components/landing/sample";
import {
  cardCls,
  FieldError,
  InfoCard,
  labelCls,
  PlanNote,
  PremiumGate,
  ProBadge,
  ToolHero,
  toolFont,
  useToolPlan,
} from "@/components/tools/qr-tool-kit";

export const Route = createFileRoute("/tools/link-in-bio-qr-generator")({
  head: () => buildToolHead("link-in-bio-qr-generator"),
  component: LinkInBioQrGeneratorPage,
});

const PALETTES = [
  { name: "QRslice Ink", dark: "#17142B", light: "#FFFFFF", pro: false },
  { name: "QRslice Violet", dark: "#5738F5", light: "#FFFFFF", pro: false },
  { name: "Deep Violet", dark: "#4328D9", light: "#EEEAFE", pro: true },
  { name: "Emerald", dark: "#065F46", light: "#ECFDF5", pro: true },
  { name: "Burgundy", dark: "#881337", light: "#FFF1F2", pro: true },
];

/** Accepts a handle, @handle, or a pasted qrslice.com/handle link. */
function normalizeHandle(raw: string): string {
  let value = raw.trim().toLowerCase();
  value = value.replace(/^https?:\/\//, "").replace(/^www\./, "");
  if (value.startsWith("qrslice.com/")) value = value.slice("qrslice.com/".length);
  value = value.replace(/^@/, "").split(/[/?#]/)[0] ?? "";
  return value;
}

function LinkInBioQrGeneratorPage() {
  useToolOpen("link-in-bio-qr-generator");
  const { premium, signedIn, watermark } = useToolPlan();
  const [handleInput, setHandleInput] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [palette, setPalette] = useState(PALETTES[0]!);
  const [showFrame, setShowFrame] = useState(true);

  const handle = useMemo(() => normalizeHandle(handleInput), [handleInput]);
  const check = validateUsername(handle);
  const error = handleInput.trim()
    ? check.ok
      ? null
      : `${check.message} Usernames use lowercase letters, numbers and underscore (3–30 characters).`
    : "Enter your QRslice username to build its QR code.";
  const profileUrl = check.ok ? publicUrl(handle) : "";
  const effectivePalette = premium || !palette.pro ? palette : PALETTES[0]!;

  const copyUrl = async () => {
    if (!profileUrl) return;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopiedUrl(true);
      trackToolEvent("link-in-bio-qr-generator", "copy");
      toast.success("Page link copied to clipboard");
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error("Copy failed in this browser. Select the link and copy it manually.");
    }
  };

  return (
    <div className={`min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased ${toolFont}`}>
      <ToolJsonLd toolId="link-in-bio-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Link-in-Bio QR Code Generator"
          subtitle="Turn your QRslice page address into a print-ready QR. Update your page links anytime; the printed QR keeps working."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className={`space-y-7 lg:col-span-7 ${cardCls}`}>
                <div>
                  <label htmlFor="handle-input" className={labelCls}>
                    Your QRslice username *
                  </label>
                  <div className="mt-2 flex items-center rounded-xl border-2 border-[#DDD6FE] bg-white p-1.5 shadow-sm transition focus-within:border-[#5738F5] focus-within:ring-4 focus-within:ring-[#5738F5]/20">
                    <span className="shrink-0 select-none pl-3 text-xs font-extrabold text-[#6B6584] sm:pl-4 sm:text-sm">
                      qrslice.com/
                    </span>
                    <Input
                      id="handle-input"
                      value={handleInput}
                      onChange={(e) => setHandleInput(e.target.value)}
                      placeholder="yourhandle"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-invalid={Boolean(error && handleInput.trim())}
                      aria-describedby={
                        error && handleInput.trim() ? "handle-error" : "handle-hint"
                      }
                      className="h-11 min-w-0 border-0 bg-transparent text-sm font-extrabold text-[#17142B] shadow-none focus-visible:ring-0"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={!profileUrl}
                      onClick={copyUrl}
                      className="min-h-11 shrink-0 gap-1.5 rounded-xl px-3 font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:cursor-not-allowed sm:px-4"
                    >
                      {copiedUrl ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedUrl ? "Copied" : "Copy link"}
                    </Button>
                  </div>
                  <p
                    id="handle-hint"
                    className="mt-2 text-xs font-medium leading-relaxed text-[#4B4566]"
                  >
                    You can also paste your full qrslice.com link — the username is picked out
                    automatically.
                  </p>
                  {error && handleInput.trim() && (
                    <div id="handle-error">
                      <FieldError>{error}</FieldError>
                    </div>
                  )}
                  {profileUrl && (
                    <a
                      href={profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-11 flex-wrap items-center gap-1.5 break-all rounded-lg text-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                    >
                      Open {profileUrl} to check it is your page
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <div className="rounded-2xl bg-[#EEEAFE] p-5">
                  <p className="text-sm font-extrabold text-[#17142B]">
                    Why point a printed QR at your page?
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">
                    The QR encodes your permanent page address. When your links, products or videos
                    change, edit the page in your dashboard — every printed copy still lands in the
                    right place. The QR itself is static; the page behind it is what you can update.
                  </p>
                </div>

                <PlanNote premium={premium} signedIn={signedIn} />

                <div>
                  <span id="bio-qr-colour-label" className={labelCls}>
                    QR colour
                  </span>
                  <div
                    role="group"
                    aria-labelledby="bio-qr-colour-label"
                    className="mt-3 flex flex-wrap gap-2.5"
                  >
                    {PALETTES.map((p) => {
                      const locked = p.pro && !premium;
                      return (
                        <button
                          key={p.name}
                          type="button"
                          disabled={locked}
                          aria-pressed={effectivePalette.name === p.name}
                          title={locked ? "Premium colour — included with Pro" : undefined}
                          onClick={() => setPalette(p)}
                          className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            effectivePalette.name === p.name
                              ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9]"
                              : "border-[#E4DEFF] bg-white text-[#4B4566] hover:border-[#DDD6FE]"
                          } ${locked ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: p.dark }}
                          />
                          {p.name}
                          {p.pro && <ProBadge />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <PremiumGate premium={premium} title="Handle frame">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#EEEAFE] p-4">
                    <div>
                      <p className="text-sm font-extrabold text-[#17142B]">
                        “Scan for @{handle || "you"}” frame
                      </p>
                      <p className="text-xs font-medium text-[#4B4566]">
                        A call-to-action banner above the QR in the downloaded file.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={showFrame}
                      onClick={() => setShowFrame((v) => !v)}
                      className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                        showFrame
                          ? "bg-[#5738F5] text-white shadow-sm"
                          : "bg-[#EEEAFE] text-[#4328D9]"
                      }`}
                    >
                      {showFrame ? "Frame on" : "Frame off"}
                    </button>
                  </div>
                </PremiumGate>

                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-[#6B6584]">
                    Sample page preview
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#4B4566]">
                    This is sample content showing how a QRslice page looks on a phone — it is not
                    your live page.
                  </p>
                  <div className="mt-3 flex justify-center overflow-hidden rounded-2xl bg-[#EEEAFE]/50 p-3 sm:p-4">
                    <PhoneFrame variant="minimal">
                      <PublicPageView
                        profile={sampleProfile("violet")}
                        blocks={sampleBlocks.slice(0, 3)}
                        products={sampleProducts.slice(0, 1)}
                        preview
                      />
                    </PhoneFrame>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEAFE] pt-6">
                  <div>
                    <p className="text-sm font-extrabold text-[#17142B]">
                      Don&apos;t have a QRslice page yet?
                    </p>
                    <p className="text-xs font-medium text-[#4B4566]">
                      Create a free page first, then come back for its QR.
                    </p>
                  </div>
                  <Button
                    asChild
                    className="min-h-12 w-full rounded-xl bg-[#5738F5] px-6 py-3.5 text-center font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 sm:w-auto"
                  >
                    <Link to="/sign-up">Create your free page</Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <SharedQrPreview
                  toolSlug="link-in-bio-qr-generator"
                  payload={profileUrl}
                  darkColor={effectivePalette.dark}
                  lightColor={effectivePalette.light}
                  errorCorrectionLevel="M"
                  frameLabel={
                    premium && showFrame && check.ok
                      ? `SCAN FOR @${handle.toUpperCase()}`
                      : undefined
                  }
                  watermark={watermark}
                  exportWidth={qrSize(premium ? "pro" : "free")}
                  disabledReason={error}
                  emptyHint="Enter your username and your page QR will appear here."
                  fileNamePrefix={check.ok ? `qrslice-bio-${handle}` : "qrslice-bio"}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              <InfoCard title="Print once, update often">
                Hoodie tags, sticker sheets and table standees keep working while you swap links and
                products on the page behind the QR.
              </InfoCard>
              <InfoCard title="Video outros">
                A page QR in the corner of a video lets TV and laptop viewers scan straight to your
                links, store and tip options.
              </InfoCard>
              <InfoCard title="Check before you print">
                Open the page link above to confirm the username is yours and the page is live. This
                tool does not check whether a username is claimed.
              </InfoCard>
            </div>

            <div className={`mt-12 ${cardCls}`}>
              <h2 className="mb-4 text-xl font-black tracking-tight text-[#17142B]">
                Link-in-bio QR questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What exactly does this QR encode?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Your page address, https://qrslice.com/yourhandle. Scanners open that page,
                    where your current links, videos and products live.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Will it still work if I change my links?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Yes. The printed QR never changes, and dashboard updates to your page are what
                    scanners see. If you change your username itself, you will need a new QR.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What do free downloads include?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    A basic ink or violet QR at 512px PNG plus vector SVG, with a small “Made with
                    QRslice” caption below the code. Pro adds the handle frame, more colours,
                    high-resolution PNG and no caption.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="link-in-bio-qr-generator" />
            <RelatedTools currentToolId="link-in-bio-qr-generator" />
            <QrSliceConversionCard toolContext="creator link-in-bio" strongCta />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
