import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Link as LinkIcon, ExternalLink } from "lucide-react";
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
import type { QrErrorCorrectionLevel } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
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

export const Route = createFileRoute("/tools/url-qr-generator")({
  head: () => buildToolHead("url-qr-generator"),
  component: UrlQrGeneratorPage,
});

function UrlQrGeneratorPage() {
  useToolOpen("url-qr-generator");
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("https://qrslice.com");
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>("M");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN ME"));

  const validation = validateQrUrlInput(urlInput);
  const verifiedUrl = validation.ok ? validation.url : null;
  const valid = validation.ok;
  const urlError = validation.ok ? null : validation.error;

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="url-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="URL QR Code Generator"
          subtitle="Turn any website link into a scannable QR code with PNG and genuine vector SVG downloads. No sign-up needed."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="url-input" className={labelCls}>
                    Target website URL
                  </label>
                  <div className="relative mt-2">
                    <LinkIcon className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="url-input"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://yourwebsite.com/landing"
                      aria-invalid={Boolean(urlError)}
                      aria-describedby={urlError ? "url-input-error" : "url-input-hint"}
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
                  {urlError ? (
                    <p id="url-input-error" role="alert" className={errorCls}>
                      {urlError}
                    </p>
                  ) : (
                    <p id="url-input-hint" className={hintCls}>
                      The QR encodes this exact link. It never expires and has no redirect.
                    </p>
                  )}
                </div>

                <div>
                  <span id="url-ec-label" className={labelCls}>
                    Error correction level
                  </span>
                  <p className={hintCls}>
                    Higher redundancy keeps the code scannable if it is scratched or partly covered.
                    A center logo (Pro) always uses High.
                  </p>
                  <div
                    role="group"
                    aria-labelledby="url-ec-label"
                    className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    {[
                      { id: "L" as const, name: "Low", pct: "7%" },
                      { id: "M" as const, name: "Medium", pct: "15%" },
                      { id: "Q" as const, name: "Quartile", pct: "25%" },
                      { id: "H" as const, name: "High", pct: "30%" },
                    ].map((level) => (
                      <button
                        key={level.id}
                        type="button"
                        onClick={() => setEcLevel(level.id)}
                        aria-pressed={ecLevel === level.id}
                        className={`flex min-h-11 flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          ecLevel === level.id
                            ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
                            : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
                        }`}
                      >
                        <span className="text-xs">{level.name}</span>
                        <span className="text-[10px] opacity-80">{level.pct} recovery</span>
                      </button>
                    ))}
                  </div>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="url-qr-generator"
                  payload={verifiedUrl ?? ""}
                  valid={valid}
                  invalidMessage="Enter a valid URL and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  errorCorrectionLevel={ecLevel}
                  fileNamePrefix="qrslice-url-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Print and merch ready",
                  body: "Download vector SVG for posters, packaging, stickers, and business cards. Free PNG is 512px; Pro PNG is 1024px.",
                },
                {
                  title: "Video outros and streams",
                  body: "Drop your QR code onto YouTube outros, stream overlays, or slides so viewers scan and open your link.",
                },
                {
                  title: "Permanent and direct",
                  body: "Static codes embed your URL directly into the matrix. No redirects and no expiration.",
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
                    Do these URL QR codes ever expire?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. The destination URL is encoded directly into the QR matrix, so it works
                    without expiration or redirects.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    PNG vs SVG: which one should I download?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Download PNG for screens, social posts, and slides (512px on Free, 1024px on
                    Pro). Download SVG for merchandise, packaging, apparel tags, and print shops.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change the destination link after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Static QR codes cannot be edited once printed. For links you can update anytime
                    without reprinting, create a free QRslice page and encode that page link
                    instead.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads carry a small caption below the code. Pro and Business plans
                    remove the caption and unlock custom colors, frames, and a center logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="url-qr-generator" />
            <RelatedTools currentToolId="url-qr-generator" />
            <QrSliceConversionCard toolContext="website link" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
