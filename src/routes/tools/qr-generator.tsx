import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Download,
  Copy,
  Sparkles,
  Check,
  ArrowRight,
  Palette,
  Sliders,
  ShieldCheck,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadDataUrl } from "@/components/qr/qr-utils";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/qr-generator")({
  head: () => buildToolHead("qr-generator"),
  component: QrGeneratorTool,
});

const COLOR_PRESETS = [
  { name: "Violet Ink", hex: "#2E1065" },
  { name: "Primary Violet", hex: "#7C3AED" },
  { name: "Pure Black", hex: "#000000" },
  { name: "Deep Navy", hex: "#0F172A" },
  { name: "Emerald Green", hex: "#059669" },
  { name: "Ruby Sunset", hex: "#E11D48" },
];

const BG_PRESETS = [
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Soft Lavender", hex: "#EDE9FE" },
  { name: "Pale Gray", hex: "#F6F3FF" },
  { name: "Transparent", hex: "#00000000" },
];

function QrGeneratorTool() {
  const [url, setUrl] = useState("https://qrslice.com/demo");
  const [color, setColor] = useState("#2E1065");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [size, setSize] = useState<number>(800);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    const target = url.trim() || "https://qrslice.com";
    QRCode.toDataURL(target, {
      width: size,
      margin: 2,
      color: {
        dark: color,
        light: bgColor,
      },
      errorCorrectionLevel: "H",
    })
      .then((dataUri) => {
        if (alive) setQrDataUrl(dataUri);
      })
      .catch(() => {
        if (alive) setQrDataUrl(null);
      });
    return () => {
      alive = false;
    };
  }, [url, color, bgColor, size]);

  const handleCopy = async () => {
    if (!qrDataUrl) return;
    try {
      if (
        typeof window !== "undefined" &&
        "ClipboardItem" in window &&
        navigator.clipboard?.write
      ) {
        const res = await fetch(qrDataUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
        setCopied(true);
        toast.success("QR code image copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch {
      // Fallback to text copy
    }
    try {
      await navigator.clipboard.writeText(qrDataUrl);
      setCopied(true);
      toast.success("QR code Data URL copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy QR code.");
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    downloadDataUrl(qrDataUrl, "qrslice-custom-qr.png");
    toast.success("High-res QR code downloaded!");
  };

  return (
    <div className="min-h-screen bg-background">
      <ToolJsonLd toolId="qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Tool • No Sign-up Required
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl">
              Custom High-Resolution QR Generator
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Create sharp, scan-ready QR codes for packaging, posters, business cards, and video
              overlays.
            </p>
          </div>
        </section>

        {/* Generator Tool Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm space-y-6">
                <div>
                  <label
                    htmlFor="qr-gen-url"
                    className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Destination URL or Text
                  </label>
                  <div className="mt-2">
                    <Input
                      id="qr-gen-url"
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://yourwebsite.com or https://qrslice.com/username"
                      className="h-12 rounded-xl border-border bg-pale/30 text-base"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Enter any valid website URL, social link, or YouTube video link.
                    </p>
                  </div>
                </div>

                {/* Color Customization */}
                <div className="border-t border-border pt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Palette className="h-4 w-4 text-primary" />
                    QR Color Presets
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setColor(p.hex)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          color === p.hex
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/10 shadow-sm"
                          style={{ backgroundColor: p.hex }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>

                  {/* Custom Color Input */}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="qr-gen-fg-color"
                      className="flex items-center gap-2 rounded-xl border border-border bg-pale/20 px-3 py-1.5 cursor-pointer"
                    >
                      <input
                        id="qr-gen-fg-color"
                        type="color"
                        aria-label="Custom foreground color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="text-xs font-mono font-semibold uppercase">{color}</span>
                    </label>
                    <span className="text-xs text-muted-foreground">Custom foreground color</span>
                  </div>
                </div>

                {/* Background Color Customization */}
                <div className="border-t border-border pt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Palette className="h-4 w-4 text-primary" />
                    Background Color
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {BG_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setBgColor(p.hex)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          bgColor === p.hex
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-sm"
                          style={{
                            backgroundColor: p.hex === "#00000000" ? "transparent" : p.hex,
                          }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resolution settings */}
                <div className="border-t border-border pt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Sliders className="h-4 w-4 text-primary" />
                    Resolution & Quality
                  </span>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { label: "Standard (512px)", val: 512 },
                      { label: "HD (800px)", val: 800 },
                      { label: "Print Ultra (1200px)", val: 1200 },
                    ].map((s) => (
                      <button
                        key={s.val}
                        type="button"
                        onClick={() => setSize(s.val)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold text-center transition ${
                          size === s.val
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Preview & Action Card (5 cols) */}
              <div className="lg:col-span-5 min-w-0 flex flex-col items-center rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
                  Live Scan Preview
                </span>

                <div className="relative flex h-64 w-64 max-w-full items-center justify-center rounded-2xl border border-border/80 bg-white p-4 shadow-inner">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Custom QR Preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <QrCode className="h-16 w-16 text-muted-foreground/30 animate-pulse" />
                    </div>
                  )}
                </div>

                <div className="mt-6 flex w-full flex-col gap-2.5">
                  <Button
                    type="button"
                    onClick={handleDownload}
                    disabled={!qrDataUrl}
                    className="w-full rounded-2xl py-6 font-semibold shadow-md shadow-primary/20 hover:shadow-lg"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download High-Res PNG ({size}x{size}px)
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCopy}
                    disabled={!qrDataUrl}
                    variant="outline"
                    className="w-full rounded-2xl py-6 font-semibold"
                  >
                    {copied ? (
                      <Check className="mr-2 h-4 w-4 text-success" />
                    ) : (
                      <Copy className="mr-2 h-4 w-4" />
                    )}
                    {copied ? "Copied Data URI" : "Copy QR Image Data"}
                  </Button>
                </div>

                <div className="mt-6 w-full rounded-2xl border border-lavender bg-pale/50 p-4 text-left">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Want dynamic QR codes with live analytics?
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    With a free QRslice account, change your links anytime without reprinting your
                    QR stickers.
                  </p>
                  <Button
                    asChild
                    size="sm"
                    className="mt-3 w-full rounded-xl text-xs font-semibold"
                  >
                    <Link to="/sign-up">Claim Your Dynamic QR Page</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Guide: How creators use QR codes */}
        <section className="border-t border-border bg-pale/40 py-16">
          <div className="container-app max-w-4xl">
            <h2 className="text-2xl font-bold text-violet-ink sm:text-3xl text-center mb-10">
              How Top Creators Use QR Codes to Multiply Growth
            </h2>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-base font-bold text-violet-ink">YouTube Video Overlays</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Add your custom QR code in the corner of your video outro so viewers on TVs and
                  laptops can scan and instantly reach your store or socials.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-base font-bold text-violet-ink">Packaging & Merch</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Print QR codes on your thank-you cards, apparel tags, stickers, or packaging to
                  turn one-time shoppers into repeat fans.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-base font-bold text-violet-ink">Pop-Ups & Live Events</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Place tabletop standees at creator meetups and conventions so fans can scan,
                  follow, and tip you directly via UPI.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="container-app max-w-5xl">
            <RelatedTools currentToolId="qr-generator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
