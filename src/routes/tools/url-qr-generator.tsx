import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Link as LinkIcon,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Check,
  ArrowRight,
  Sliders,
  HelpCircle,
} from "lucide-react";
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
import type { QrErrorCorrectionLevel } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { safeUrl } from "@/lib/validation";

export const Route = createFileRoute("/tools/url-qr-generator")({
  head: () => buildToolHead("url-qr-generator"),
  component: UrlQrGeneratorPage,
});

const COLOR_PRESETS = [
  { name: "Violet Ink", hex: "#2E1065" },
  { name: "Primary Violet", hex: "#7C3AED" },
  { name: "Deep Navy", hex: "#0F172A" },
  { name: "Pure Black", hex: "#000000" },
  { name: "Forest Green", hex: "#059669" },
  { name: "Crimson", hex: "#E11D48" },
];

const BG_PRESETS = [
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Soft Lavender", hex: "#EDE9FE" },
  { name: "Light Gray", hex: "#F8FAFC" },
  { name: "Transparent", hex: "#00000000" },
];

function UrlQrGeneratorPage() {
  const [urlInput, setUrlInput] = useState("https://qrslice.com");
  const [darkColor, setDarkColor] = useState("#2E1065");
  const [lightColor, setLightColor] = useState("#FFFFFF");
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>("M");

  const sanitizedUrl = urlInput.trim();
  const candidateUrl =
    sanitizedUrl.startsWith("http://") || sanitizedUrl.startsWith("https://")
      ? sanitizedUrl
      : sanitizedUrl
        ? `https://${sanitizedUrl}`
        : "";
  const verifiedUrl = safeUrl(candidateUrl);
  const testUrl = verifiedUrl || "https://qrslice.com";

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="url-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free URL QR Code Generator
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              URL QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Instantly turn any website link into a scannable, custom-colored QR code with genuine
              vector SVG and PNG downloads.
            </p>
          </div>
        </section>

        {/* Interactive Tool Main Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-6 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <label htmlFor="url-input" className="block text-sm font-bold text-foreground">
                    Target Website URL
                  </label>
                  <div className="mt-2 flex items-center rounded-2xl border border-border bg-background p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <LinkIcon className="h-4 w-4 ml-3 text-muted-foreground shrink-0" />
                    <Input
                      id="url-input"
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://yourwebsite.com/landing"
                      className="border-0 shadow-none focus-visible:ring-0 text-sm min-w-0"
                    />
                    {verifiedUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="gap-1 text-xs text-primary shrink-0"
                      >
                        <a href={verifiedUrl} target="_blank" rel="noopener noreferrer">
                          Test <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  {sanitizedUrl && !verifiedUrl && (
                    <p className="mt-1.5 text-xs text-destructive">
                      Enter a valid public https:// URL to preview and test safely.
                    </p>
                  )}
                </div>

                {/* Color Customization */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-3">
                    Foreground QR Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setDarkColor(p.hex)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          darkColor === p.hex
                            ? "border-primary bg-lavender text-violet-ink ring-2 ring-primary/20"
                            : "border-border hover:bg-pale"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border"
                          style={{ backgroundColor: p.hex }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="url-qr-hex" className="text-xs text-muted-foreground">
                      Custom Hex:
                    </label>
                    <input
                      type="color"
                      aria-label="Custom foreground color picker"
                      value={
                        darkColor.startsWith("#") && darkColor.length === 7 ? darkColor : "#2E1065"
                      }
                      onChange={(e) => setDarkColor(e.target.value)}
                      className="h-8 w-12 rounded cursor-pointer border border-border bg-transparent p-0.5"
                    />
                    <Input
                      id="url-qr-hex"
                      value={darkColor}
                      onChange={(e) => setDarkColor(e.target.value)}
                      className="w-32 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Background Color */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-3">
                    Background Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {BG_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setLightColor(p.hex)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          lightColor === p.hex
                            ? "border-primary bg-lavender text-violet-ink ring-2 ring-primary/20"
                            : "border-border hover:bg-pale"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border"
                          style={{ backgroundColor: p.hex === "#00000000" ? "#fff" : p.hex }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error Correction Level */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-2">
                    Error Correction Level
                  </span>
                  <p className="text-xs text-muted-foreground mb-3">
                    Higher redundancy allows the QR code to be scanned even if damaged or obscured.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                        className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                          ecLevel === level.id
                            ? "border-primary bg-lavender/50 text-violet-ink font-bold"
                            : "border-border hover:bg-pale text-muted-foreground"
                        }`}
                      >
                        <span className="text-xs">{level.name}</span>
                        <span className="text-[10px] opacity-75">{level.pct}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Live Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={testUrl}
                  darkColor={darkColor}
                  lightColor={lightColor}
                  errorCorrectionLevel={ecLevel}
                  fileNamePrefix="qrslice-url-qr"
                />
              </div>
            </div>

            {/* Educational Content & Use Cases */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Print &amp; Merch Ready</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Download vector SVG or 1024px PNG for posters, packaging, stickers, and business
                  cards without pixelation.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Video Outros &amp; Streams</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Drop your QR code onto YouTube outros, stream overlays, or slides so viewers scan
                  and open your link instantly.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Permanent &amp; Direct</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Static codes embed your URL directly into the matrix. Zero redirects, zero
                  expiration, and zero middleman limits.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">Frequently Asked Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Do these URL QR codes ever expire?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    No. The destination URL is encoded directly into the QR matrix. It works forever
                    with zero expiration and zero redirects.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    PNG vs SVG: Which one should I download?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Download PNG (1024px) for screens, social posts, and slides. Download SVG for
                    merchandise, packaging, apparel tags, and print shops.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can I change the destination link after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Static QR codes cannot be edited once printed. For links you can update anytime
                    without reprinting, claim a free dynamic QRslice page.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="url-qr-generator" />

            {/* Conversion CTA */}
            <QrSliceConversionCard toolContext="website link" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
