import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Type } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import type { QrErrorCorrectionLevel } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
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
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/text-qr-generator")({
  head: () => buildToolHead("text-qr-generator"),
  component: TextQrGeneratorPage,
});

/**
 * Maximum payload of a version-40 QR code in byte mode, per error
 * correction level (ISO/IEC 18004 capacity table). Higher correction
 * survives more damage but holds fewer bytes.
 */
const BYTE_CAPACITY: Record<QrErrorCorrectionLevel, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
};

/** UTF-8 byte length — what actually fills the QR matrix, unlike char count. */
function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

function TextQrGeneratorPage() {
  useToolOpen("text-qr-generator");
  const { isPro } = useQrPlan();
  const [text, setText] = useState("");
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>("M");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO READ"));

  const bytes = utf8Bytes(text);
  const capacity = BYTE_CAPACITY[ecLevel];
  const textError = !text.trim()
    ? "Type the text this QR should show."
    : bytes > capacity
      ? `This text is ${bytes.toLocaleString("en-IN")} bytes, over the ${capacity.toLocaleString("en-IN")}-byte limit at this error correction level. Shorten it or pick a lower level.`
      : null;
  const denseWarning =
    !textError && bytes > 500
      ? "Long text makes a dense code that needs to be printed larger to scan reliably. Keep it short where you can."
      : null;
  const valid = !textError;

  useEffect(() => {
    if (valid) trackToolEvent("text-qr-generator", "generate");
  }, [valid, text]);

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="text-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Text QR Code Generator"
          subtitle="Turn plain text — a note, a code, instructions — into a QR code that shows it on scan. No link, no sign-up."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="text-content" className={labelCls}>
                    Your text *
                  </label>
                  <Textarea
                    id="text-content"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Table 12 — WiFi password is on the counter card. Ask us for today's specials!"
                    rows={6}
                    aria-invalid={Boolean(textError && text)}
                    aria-describedby={
                      textError && text ? "text-content-error" : "text-content-hint"
                    }
                    className="mt-2 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                  />
                  {textError && text ? (
                    <p id="text-content-error" role="alert" className={errorCls}>
                      {textError}
                    </p>
                  ) : (
                    <p id="text-content-hint" className={hintCls}>
                      {text.length.toLocaleString("en-IN")} characters ·{" "}
                      {bytes.toLocaleString("en-IN")} of {capacity.toLocaleString("en-IN")} bytes at
                      this error correction level. Emoji and non-English scripts use more bytes per
                      character.
                    </p>
                  )}
                  {denseWarning ? (
                    <p role="status" className="mt-1.5 text-xs font-bold text-amber-700">
                      {denseWarning}
                    </p>
                  ) : null}
                </div>

                <div>
                  <span id="text-ec-label" className={labelCls}>
                    Error correction level
                  </span>
                  <p className={hintCls}>
                    Higher redundancy keeps the code scannable if it is scratched or partly covered,
                    but holds less text. A center logo (Pro) always uses High.
                  </p>
                  <div
                    role="group"
                    aria-labelledby="text-ec-label"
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
                        <span className="text-[10px] opacity-80">
                          {level.pct} recovery · {BYTE_CAPACITY[level.id].toLocaleString("en-IN")}{" "}
                          bytes
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="text-qr-generator"
                  payload={valid ? text : ""}
                  valid={valid}
                  invalidMessage="Type your text and the QR code will appear here."
                  design={design}
                  isPro={isPro}
                  errorCorrectionLevel={ecLevel}
                  fileNamePrefix="qrslice-text-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Notes and instructions",
                  body: "Care instructions, setup steps, or a welcome note — readable on scan, no website needed.",
                },
                {
                  title: "Codes and references",
                  body: "Coupon codes, asset IDs, and serial references that staff can scan instead of typing.",
                },
                {
                  title: "Offline by design",
                  body: "The text lives inside the code itself, so it reads fine with no internet connection at all.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm"
                >
                  <h3 className="flex items-center gap-2 text-base font-black text-[#17142B]">
                    <Type className="h-4 w-4 text-[#5738F5]" /> {card.title}
                  </h3>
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
                    How much text fits in a QR code?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    At most 2,953 bytes at Low error correction, down to 1,273 bytes at High. In
                    practice, stay well under that: the more text, the denser the code and the
                    larger it must be printed to scan reliably.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why do characters and bytes differ?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    QR codes store bytes. Plain English letters take one byte each, while many
                    Indian-language characters take three and most emoji take four — so the byte
                    count is the one that decides whether your text fits.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads (512px PNG) carry a small caption below the code. Pro and
                    Business remove the caption, export 1024px PNG, and unlock custom colors,
                    frames, and a center logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="text-qr-generator" />
            <RelatedTools currentToolId="text-qr-generator" />
            <QrSliceConversionCard toolContext="text QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
