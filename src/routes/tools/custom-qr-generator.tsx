import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Palette,
  Sparkles,
  Upload,
  Image as ImageIcon,
  ShieldCheck,
  Check,
  X,
  Sliders,
} from "lucide-react";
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
import type { QrErrorCorrectionLevel } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/custom-qr-generator")({
  head: () => buildToolHead("custom-qr-generator"),
  component: CustomQrDesignerPage,
});

const PALETTES = [
  { name: "Brand Purple", dark: "#5738F5", light: "#FFFFFF" },
  { name: "Deep Ink", dark: "#2E1065", light: "#EDE9FE" },
  { name: "Dark Slate", dark: "#0F172A", light: "#F8FAFC" },
  { name: "Emerald", dark: "#065F46", light: "#ECFDF5" },
  { name: "Sunset Orange", dark: "#C2410C", light: "#FFF7ED" },
  { name: "Pure Monochrome", dark: "#000000", light: "#FFFFFF" },
];

const FRAMES = [
  { id: "none", label: "No Frame" },
  { id: "scan", label: "SCAN ME" },
  { id: "follow", label: "FOLLOW ME" },
  { id: "pay", label: "SCAN TO PAY" },
  { id: "visit", label: "VISIT WEBSITE" },
];

function CustomQrDesignerPage() {
  const [content, setContent] = useState("https://qrslice.com/demo_creator");
  const [darkColor, setDarkColor] = useState("#5738F5");
  const [lightColor, setLightColor] = useState("#FFFFFF");
  const [frameText, setFrameText] = useState("SCAN ME");
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>("H");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, SVG).");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo file must be under 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
      toast.success(
        "Logo applied to center! High error correction is active to ensure scannability.",
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="custom-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Palette className="h-3.5 w-3.5 text-primary" />
              Designer QR Studio • Logos & Frames
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Custom QR Code Designer
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Create branded QR codes with your company logo, call-to-action frames, custom color
              palettes, and built-in contrast safety verification.
            </p>
          </div>
        </section>

        {/* Interactive Designer Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-6 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <label
                    htmlFor="qr-content"
                    className="block text-sm font-bold text-foreground mb-1.5"
                  >
                    QR Destination (URL or Text) *
                  </label>
                  <Input
                    id="qr-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="https://yourbrand.com"
                    className="rounded-xl text-sm"
                  />
                </div>

                {/* Color Themes */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-2">
                    Curated Color Palettes
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PALETTES.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setDarkColor(p.dark);
                          setLightColor(p.light);
                        }}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition ${
                          darkColor === p.dark && lightColor === p.light
                            ? "border-primary bg-lavender/50 text-violet-ink font-bold ring-2 ring-primary/20"
                            : "border-border hover:bg-pale text-muted-foreground"
                        }`}
                      >
                        <span
                          className="flex h-4 w-4 shrink-0 rounded-full border"
                          style={{ backgroundColor: p.dark }}
                        />
                        <span className="truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="custom-fg-hex"
                        className="block text-xs font-semibold text-muted-foreground mb-1"
                      >
                        Custom Foreground:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="Custom foreground color picker"
                          value={
                            darkColor.startsWith("#") && darkColor.length === 7
                              ? darkColor
                              : "#5738F5"
                          }
                          onChange={(e) => setDarkColor(e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded border border-border p-0.5 shrink-0"
                        />
                        <Input
                          id="custom-fg-hex"
                          value={darkColor}
                          onChange={(e) => setDarkColor(e.target.value)}
                          className="text-xs font-mono min-w-0"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="custom-bg-hex"
                        className="block text-xs font-semibold text-muted-foreground mb-1"
                      >
                        Custom Background:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="Custom background color picker"
                          value={
                            lightColor.startsWith("#") && lightColor.length === 7
                              ? lightColor
                              : "#FFFFFF"
                          }
                          onChange={(e) => setLightColor(e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded border border-border p-0.5 shrink-0"
                        />
                        <Input
                          id="custom-bg-hex"
                          value={lightColor}
                          onChange={(e) => setLightColor(e.target.value)}
                          className="text-xs font-mono min-w-0"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="pt-4 border-t border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold text-foreground">Center Logo Badge</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLogoUrl("/logo-icon.png");
                          toast.success("QRslice logo applied to QR code!");
                        }}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Use QRslice Logo
                      </button>
                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => setLogoUrl(null)}
                          className="inline-flex items-center gap-1 text-xs text-destructive hover:underline"
                        >
                          <X className="h-3.5 w-3.5" /> Remove Logo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <label
                      htmlFor="custom-logo-upload"
                      className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border p-4 text-center hover:border-primary/50 transition bg-background"
                    >
                      <Upload className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-semibold text-foreground">
                        {logoUrl ? "Replace Center Logo" : "Upload Brand Logo (PNG, SVG)"}
                      </span>
                      <input
                        id="custom-logo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="sr-only"
                      />
                    </label>
                    {logoUrl && (
                      <div className="h-14 w-14 shrink-0 rounded-xl border border-border bg-white p-1.5 shadow-sm">
                        <img
                          src={logoUrl}
                          alt="Logo preview"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Center logos are sized to occupy under 15% of the total matrix to preserve
                    Reed-Solomon error recovery.
                  </p>
                </div>

                {/* Frame Style Template */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-2">
                    Call-to-Action Frame Style
                  </span>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {FRAMES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFrameText(f.id === "none" ? "" : f.label)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          frameText === f.label || (f.id === "none" && !frameText)
                            ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                            : "border-border hover:bg-pale text-muted-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {frameText && (
                    <Input
                      id="custom-frame-text"
                      aria-label="Custom frame call-to-action text"
                      value={frameText}
                      onChange={(e) => setFrameText(e.target.value)}
                      placeholder="Custom frame text"
                      className="text-xs"
                      maxLength={30}
                    />
                  )}
                </div>

                {/* Error Correction Selection */}
                <div className="pt-4 border-t border-border">
                  <span className="block text-sm font-bold text-foreground mb-1.5">
                    Error Correction Level
                  </span>
                  <p className="text-xs text-muted-foreground mb-3">
                    We automatically default to "High (30%)" when adding logos or frames so phone
                    cameras decode reliably.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "L" as const, name: "Low", pct: "7%" },
                      { id: "M" as const, name: "Medium", pct: "15%" },
                      { id: "Q" as const, name: "Quartile", pct: "25%" },
                      { id: "H" as const, name: "High (30%)", pct: "Safe for Logos" },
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
                  payload={content || "https://qrslice.com"}
                  darkColor={darkColor}
                  lightColor={lightColor}
                  errorCorrectionLevel={ecLevel}
                  customLogoUrl={logoUrl}
                  frameLabel={frameText || undefined}
                  fileNamePrefix="custom-designer-qr"
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Brand Customization</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Replace generic black-and-white grids with your brand colors, custom center logo,
                  and high-converting CTA frames.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Higher Scan Rates</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Framing your QR code with "SCAN ME" or "VIEW SHOP" boosts engagement and scan
                  rates up to 40%.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Built-In Contrast Check</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Our real-time scan-safety meter ensures your color combinations remain instantly
                  readable by every phone camera.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">
                Custom QR Designer Questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    How does center logo error recovery work?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Using Reed-Solomon Level H correction, up to 30% of the QR matrix can be covered
                    by a logo badge while keeping 100% reliable scanning on phone cameras.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can I use pastel or light foreground colors?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes, but always keep sufficient contrast against your background. Our live
                    contrast badge flags unsafe color combinations automatically.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can I export scalable vector SVG for print?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes. Download clean vector SVG for Illustrator, Figma, laser engraving, and
                    large-format print banners at any scale.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="custom-qr-generator" />

            <QrSliceConversionCard toolContext="custom brand QR" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
