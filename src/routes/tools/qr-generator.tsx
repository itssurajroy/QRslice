import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Copy, Check, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SharedQrPreview } from "@/components/qr/SharedQrComponents";
import { isValidHexColor, isValidQrTarget } from "@/lib/qr-engine";
import { isSafeUrl } from "@/lib/validation";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  cardCls,
  FieldError,
  InfoCard,
  inputCls,
  labelCls,
  PlanNote,
  PremiumGate,
  ProBadge,
  ToolHero,
  toolFont,
  useToolPlan,
} from "@/components/tools/qr-tool-kit";

export const Route = createFileRoute("/tools/qr-generator")({
  head: () => buildToolHead("qr-generator"),
  component: QrGeneratorTool,
});

const COLOR_PRESETS = [
  { name: "QRslice Ink", hex: "#17142B", pro: false },
  { name: "QRslice Violet", hex: "#5738F5", pro: false },
  { name: "Pure Black", hex: "#000000", pro: true },
  { name: "Deep Navy", hex: "#0F172A", pro: true },
  { name: "Emerald", hex: "#065F46", pro: true },
  { name: "Burgundy", hex: "#881337", pro: true },
];

const BG_PRESETS = [
  { name: "White", hex: "#FFFFFF", pro: false },
  { name: "Soft Lavender", hex: "#EEEAFE", pro: true },
  { name: "Pale Cream", hex: "#FFF7ED", pro: true },
  { name: "Transparent", hex: "#00000000", pro: true },
];

const SIZES = [
  { label: "Standard 512px", val: 512, pro: false },
  { label: "HD 1024px", val: 1024, pro: true },
  { label: "Print 2048px", val: 2048, pro: true },
];

function QrGeneratorTool() {
  useToolOpen("qr-generator");
  const { premium, signedIn, watermark } = useToolPlan();
  const [content, setContent] = useState("https://qrslice.com");
  const [color, setColor] = useState("#17142B");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [size, setSize] = useState(512);
  const [payloadCopied, setPayloadCopied] = useState(false);

  const { payload, error } = useMemo(() => {
    const raw = content.trim();
    if (!raw) return { payload: "", error: "Enter a link or some text to turn into a QR code." };
    const looksLikeUrl = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(raw);
    if (looksLikeUrl) {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      if (!isSafeUrl(normalized))
        return {
          payload: "",
          error:
            "That link does not look like a valid public https address. Check it and try again.",
        };
      return { payload: normalized, error: null };
    }
    const capacity = isValidQrTarget(raw);
    if (!capacity.ok) return { payload: "", error: capacity.message ?? "Content is too long." };
    return { payload: raw, error: null };
  }, [content]);

  const hexError =
    premium && !isValidHexColor(color) ? "Enter a valid hex colour, for example #17142B." : null;

  const effectiveColor = premium ? color : color === "#5738F5" ? "#5738F5" : "#17142B";
  const effectiveBg = premium ? bgColor : "#FFFFFF";
  const effectiveSize = premium ? size : 512;

  const copyPayload = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setPayloadCopied(true);
      trackToolEvent("qr-generator", "copy");
      toast.success("QR content copied to clipboard");
      setTimeout(() => setPayloadCopied(false), 2000);
    } catch {
      toast.error("Copy failed in this browser.");
    }
  };

  return (
    <div className={`min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased ${toolFont}`}>
      <ToolJsonLd toolId="qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="QR Code Generator"
          subtitle="Paste a link or text and download a scan-ready QR in PNG or vector SVG."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className={`space-y-7 lg:col-span-7 ${cardCls}`}>
                <div>
                  <label htmlFor="qr-gen-content" className={labelCls}>
                    Link or text *
                  </label>
                  <Input
                    id="qr-gen-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="https://yourwebsite.com"
                    aria-invalid={Boolean(error && content.trim())}
                    aria-describedby={error && content.trim() ? "qr-gen-error" : "qr-gen-hint"}
                    className={`${inputCls} mt-2 h-14 text-base`}
                  />
                  <p
                    id="qr-gen-hint"
                    className="mt-2 text-xs font-medium leading-relaxed text-[#4B4566]"
                  >
                    A web address opens that page when scanned. Plain text is shown as a message.
                    The content is baked into the code, so check it before printing.
                  </p>
                  {error && content.trim() && (
                    <div id="qr-gen-error">
                      <FieldError>{error}</FieldError>
                    </div>
                  )}
                  {payload && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EEEAFE]/50 px-4 py-3">
                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#4B4566]">
                        {payload}
                      </span>
                      <button
                        type="button"
                        onClick={copyPayload}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#4328D9] shadow-sm outline-none transition hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                      >
                        {payloadCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {payloadCopied ? "Copied" : "Copy content"}
                      </button>
                    </div>
                  )}
                </div>

                <PlanNote premium={premium} signedIn={signedIn} />

                <div className="border-t border-[#EEEAFE] pt-6">
                  <span id="qr-gen-colour-label" className={labelCls}>
                    QR colour
                  </span>
                  <div
                    role="group"
                    aria-labelledby="qr-gen-colour-label"
                    className="mt-3 flex flex-wrap gap-2.5"
                  >
                    {COLOR_PRESETS.map((p) => {
                      const locked = p.pro && !premium;
                      return (
                        <button
                          key={p.hex}
                          type="button"
                          disabled={locked}
                          aria-pressed={effectiveColor === p.hex}
                          title={locked ? "Premium colour — included with Pro" : undefined}
                          onClick={() => setColor(p.hex)}
                          className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            effectiveColor === p.hex
                              ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9]"
                              : "border-[#E4DEFF] bg-white text-[#4B4566] hover:border-[#DDD6FE]"
                          } ${locked ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: p.hex }}
                          />
                          {p.name}
                          {p.pro && <ProBadge />}
                        </button>
                      );
                    })}
                  </div>

                  <PremiumGate premium={premium} title="Custom colours and backgrounds">
                    <div className="mt-5 space-y-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <label
                          htmlFor="qr-gen-fg-color"
                          className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#E4DEFF] bg-white px-3 py-1.5"
                        >
                          <input
                            id="qr-gen-fg-color"
                            type="color"
                            aria-label="Custom QR colour"
                            value={isValidHexColor(color) && color.length === 7 ? color : "#17142B"}
                            onChange={(e) => setColor(e.target.value)}
                            className="h-8 w-10 cursor-pointer rounded-xl border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-xs font-extrabold uppercase text-[#17142B]">
                            {color}
                          </span>
                        </label>
                        <span className="text-xs font-medium text-[#4B4566]">
                          Custom colour — contrast is checked before download.
                        </span>
                      </div>
                      {hexError && <FieldError>{hexError}</FieldError>}

                      <div>
                        <span id="qr-gen-bg-label" className={labelCls}>
                          Background
                        </span>
                        <div
                          role="group"
                          aria-labelledby="qr-gen-bg-label"
                          className="mt-3 flex flex-wrap gap-2.5"
                        >
                          {BG_PRESETS.map((p) => (
                            <button
                              key={p.hex}
                              type="button"
                              aria-pressed={bgColor === p.hex}
                              onClick={() => setBgColor(p.hex)}
                              className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                                bgColor === p.hex
                                  ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9]"
                                  : "border-[#E4DEFF] bg-white text-[#4B4566] hover:border-[#DDD6FE]"
                              }`}
                            >
                              <span
                                className="h-4 w-4 rounded-full border border-black/20"
                                style={{
                                  backgroundColor: p.hex === "#00000000" ? "transparent" : p.hex,
                                }}
                              />
                              {p.name}
                            </button>
                          ))}
                        </div>
                        {bgColor === "#00000000" && (
                          <p className="mt-2 text-xs font-medium text-[#4B4566]">
                            Transparent background: place the QR only on a plain light surface and
                            test-scan it there.
                          </p>
                        )}
                      </div>
                    </div>
                  </PremiumGate>
                </div>

                <div className="border-t border-[#EEEAFE] pt-6">
                  <span id="qr-gen-size-label" className={labelCls}>
                    Download size
                  </span>
                  <div
                    role="group"
                    aria-labelledby="qr-gen-size-label"
                    className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                  >
                    {SIZES.map((s) => {
                      const locked = s.pro && !premium;
                      return (
                        <button
                          key={s.val}
                          type="button"
                          disabled={locked}
                          aria-pressed={effectiveSize === s.val}
                          title={locked ? "High-resolution export — included with Pro" : undefined}
                          onClick={() => setSize(s.val)}
                          className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            effectiveSize === s.val
                              ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                              : "border-[#E4DEFF] bg-white text-[#4B4566] hover:border-[#DDD6FE]"
                          } ${locked ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          {s.label}
                          {s.pro && <ProBadge />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs font-medium text-[#4B4566]">
                    Vector SVG is included at every size and scales for print without blurring.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#EEEAFE] p-5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#17142B]">
                    <ShieldCheck className="h-4 w-4 text-[#5738F5]" />
                    Need WiFi, UPI, a logo or a frame?
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">
                    The designer studio covers 12 QR types with custom colours, centre logo,
                    call-to-action frames and styled modules.
                  </p>
                  <Button
                    asChild
                    className="mt-4 min-h-12 w-full rounded-xl bg-[#5738F5] px-6 py-3.5 text-center font-extrabold text-white outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 sm:w-auto"
                  >
                    <Link to="/tools/custom-qr-generator">
                      Open the QR designer studio
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <SharedQrPreview
                  toolSlug="qr-generator"
                  payload={payload}
                  darkColor={effectiveColor}
                  lightColor={effectiveBg}
                  errorCorrectionLevel="M"
                  watermark={watermark}
                  exportWidth={effectiveSize}
                  disabledReason={error ?? hexError}
                  emptyHint="Enter a link or text and your QR code will appear here."
                  fileNamePrefix="qrslice-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              <InfoCard title="Packaging and print">
                Download the vector SVG for packaging, posters and stickers so the code stays sharp
                at any print size. Keep the white quiet zone around it.
              </InfoCard>
              <InfoCard title="Video and social">
                Drop the PNG into a video outro or story so viewers on a TV or laptop can scan with
                their phone instead of typing a link.
              </InfoCard>
              <InfoCard title="Static, honestly">
                This QR is static: the destination is baked in and cannot be changed after printing.
                For a destination you can update, point it at your QRslice page.
              </InfoCard>
            </div>

            <div className="mt-12">
              <ToolGuide toolId="qr-generator" />
              <RelatedTools currentToolId="qr-generator" />
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
