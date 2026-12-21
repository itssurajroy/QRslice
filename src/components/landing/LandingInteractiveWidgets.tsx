import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { QrCode, Download, Check, ArrowRight, CheckCircle2 } from "lucide-react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { renderCompositeQrSvg } from "@/lib/qr-engine";
import { openAuthModal } from "@/components/auth/AuthModal";

/**
 * 1. Live Interactive Mini QR Builder Widget
 * Lets landing page visitors generate, customize, and test a real dynamic QR code right on the homepage.
 */
/**
 * Synchronous first-paint QR for the demo's default state, built with
 * QRCode.create (already bundled via @/lib/qr-engine). This makes a real,
 * scannable QR render on the very first paint — server and client alike —
 * instead of an empty box while the framed composite SVG resolves async.
 * The framed composite then swaps in via the layout effect below.
 */
function buildInitialDemoQrSvg(): string {
  try {
    const qr = QRCode.create("https://qrslice.com/creator", {
      errorCorrectionLevel: "M",
    });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const margin = 2;
    const total = size + margin * 2;
    let path = "";
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (data[y * size + x]) {
          path += `M${x + margin} ${y + margin}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" role="img" aria-label="QR code for https://qrslice.com/creator"><rect width="100%" height="100%" fill="#FFFFFF"/><path d="${path}" fill="#5738F5"/></svg>`;
  } catch {
    return "";
  }
}

// Run before paint on the client so the framed composite replaces the
// synchronous QR without a visible blank/loading state; plain effect on SSR.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export function LiveMiniQrDemo() {
  const [targetUrl, setTargetUrl] = useState("https://qrslice.com/creator");
  const [darkColor, setDarkColor] = useState("#5738F5");
  const [frameStyle, setFrameStyle] = useState<"banner-top" | "banner-bottom" | "card" | "none">(
    "banner-bottom",
  );
  const [frameLabel, setFrameLabel] = useState("SCAN ME");
  const [svgOutput, setSvgOutput] = useState<string>(buildInitialDemoQrSvg);
  const [qrError, setQrError] = useState(false);

  // Generate genuine framed vector SVG live. The previous SVG stays on
  // screen while the next one renders, so the preview never blanks and
  // the download button never sits disabled waiting on a re-render.
  useIsomorphicLayoutEffect(() => {
    let active = true;
    const payload = targetUrl.trim() || "https://qrslice.com";
    void renderCompositeQrSvg({
      payload,
      darkColor,
      lightColor: "#FFFFFF",
      frameStyle,
      frameLabel,
      frameColor: darkColor,
      errorCorrectionLevel: "M",
    })
      .then((svg) => {
        if (active) {
          setSvgOutput(svg);
          setQrError(false);
        }
      })
      .catch(() => {
        // Keep the last good QR on screen, but say so instead of failing silently.
        if (active) setQrError(true);
      });
    return () => {
      active = false;
    };
  }, [targetUrl, darkColor, frameStyle, frameLabel]);

  const handleDownloadSvg = () => {
    if (!svgOutput) return;
    const blob = new Blob([svgOutput], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qrslice-demo-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("SVG downloaded.");
  };

  const COLOR_PRESETS = [
    { label: "Purple", hex: "#5738F5" },
    { label: "Indigo", hex: "#17142B" },
    { label: "Emerald", hex: "#047857" },
    { label: "Crimson", hex: "#BE123C" },
    { label: "Amber", hex: "#B45309" },
  ];

  return (
    <div className="grid items-center gap-8 rounded-3xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-8 lg:grid-cols-12">
      {/* Controls (7 cols) */}
      <div className="lg:col-span-7 min-w-0 space-y-6">
        <div>
          <h3 className="text-2xl font-extrabold tracking-tight text-[#17142B] sm:text-3xl">
            Try the QR maker
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#17142B]/70">
            Pick a colour and frame. The preview is a real QR code — scan it to check.
          </p>
        </div>

        {/* Input Bar */}
        <div className="space-y-2">
          <label
            htmlFor="demo-qr-target"
            className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
          >
            Destination URL or Creator Handle
          </label>
          <div className="relative">
            <Input
              id="demo-qr-target"
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://yourwebsite.com or username"
              className="h-12 rounded-full border-2 border-[#17142B]/10 bg-white pl-5 pr-10 text-sm font-semibold text-[#17142B] focus:border-[#5738F5]"
            />
            <QrCode className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {/* Color Presets */}
        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Brand Accent Color
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.hex}
                type="button"
                aria-label={`Set QR color to ${p.label}`}
                aria-pressed={darkColor === p.hex}
                onClick={() => setDarkColor(p.hex)}
                className={`flex min-h-10 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  darkColor === p.hex
                    ? "ring-2 ring-primary ring-offset-2 scale-105 shadow-sm text-white"
                    : "bg-pale border border-border text-foreground hover:bg-muted"
                }`}
                style={{ backgroundColor: darkColor === p.hex ? p.hex : undefined }}
              >
                <span
                  className="h-3 w-3 rounded-full border border-white/40"
                  style={{ backgroundColor: p.hex }}
                />
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Frame Style Templates */}
        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Frame Banner Style
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "banner-bottom", label: "Bottom Banner" },
              { id: "banner-top", label: "Top Banner" },
              { id: "card", label: "Badge Frame" },
              { id: "none", label: "Frameless" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={frameStyle === f.id}
                onClick={() => setFrameStyle(f.id as any)}
                className={`min-h-10 rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                  frameStyle === f.id
                    ? "bg-[#5738F5] text-white shadow-[0_10px_20px_-8px_rgba(87,56,245,0.7)]"
                    : "border border-[#17142B]/10 bg-white text-[#17142B]/60 hover:border-[#5738F5]/40 hover:text-[#4328D9]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {frameStyle !== "none" && (
          <div className="space-y-1.5">
            <label
              htmlFor="demo-frame-callout"
              className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Frame Callout Text
            </label>
            <Input
              id="demo-frame-callout"
              type="text"
              value={frameLabel}
              onChange={(e) => setFrameLabel(e.target.value.toUpperCase().slice(0, 24))}
              placeholder="SCAN ME"
              className="h-11 max-w-xs rounded-full border-[#17142B]/10 px-5 text-xs font-bold tracking-wider"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            type="button"
            onClick={handleDownloadSvg}
            disabled={!svgOutput}
            className="h-12 rounded-full bg-[#5738F5] px-6 text-[15px] font-bold text-white hover:bg-[#4328D9] disabled:opacity-60"
          >
            <Download className="mr-2 h-4 w-4" />
            {svgOutput ? "Download SVG" : "Preparing QR…"}
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-12 rounded-full border-[#17142B]/15 px-6 text-[15px] font-extrabold text-[#17142B] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
          >
            <Link to="/tools/custom-qr-generator">
              Open the full tool
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Live Preview Box (5 cols) */}
      <div className="flex min-w-0 flex-col items-center justify-center rounded-3xl bg-[#F4F1FF] p-5 sm:p-7 lg:col-span-5">
        <span className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#4328D9]/70">
          Live preview
        </span>
        {svgOutput ? (
          <div
            aria-label="Live QR code preview"
            className="flex aspect-square w-full max-w-[14rem] items-center justify-center overflow-hidden rounded-3xl bg-white p-3 shadow-sm sm:max-w-[16rem] [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svgOutput }}
          />
        ) : (
          <div
            aria-busy="true"
            className="flex aspect-square w-full max-w-[14rem] animate-pulse flex-col items-center justify-center gap-3 rounded-[24px] bg-white p-3 text-[#4328D9] ring-1 ring-[#EEEAFE] sm:max-w-[16rem]"
          >
            <QrCode className="h-10 w-10 text-[#5738F5]/50" />
            <span className="text-xs font-bold">Preparing your QR…</span>
          </div>
        )}
        {qrError && (
          <p role="alert" className="mt-4 max-w-xs text-center text-xs font-bold text-destructive">
            That destination could not be encoded. Showing the last working QR — check the text and
            try again.
          </p>
        )}
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#17142B]/70">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>Scannable on iOS &amp; Android cameras</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. Live Creator Revenue & 0% Fee Savings Calculator
 */
export function LiveEarningsSimulator() {
  const [supporters, setSupporters] = useState<number>(500);
  const [avgOrderVal, setAvgOrderVal] = useState<number>(99);
  const [comparisonFeePct, setComparisonFeePct] = useState<number>(10);

  // Math (realistic defaults: 500 supporters × ₹99 = ₹49,500/mo)
  const monthlyRevenue = supporters * avgOrderVal;
  const annualRevenue = monthlyRevenue * 12;
  const annualSavings = Math.round(annualRevenue * (comparisonFeePct / 100));

  return (
    <div className="mx-auto max-w-5xl rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm sm:p-8">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h3 className="text-2xl font-extrabold tracking-tight text-[#17142B] sm:text-3xl">
          What a platform fee would cost
        </h3>
        <p className="mt-2 text-base text-muted-foreground">
          QRslice takes 0%. Move the sliders to see what a percentage fee would take.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-stretch">
        {/* Controls (7 cols) */}
        <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex justify-between items-center gap-3 text-sm">
              <label htmlFor="calc-supporters" className="font-bold text-foreground">
                Monthly Paying Supporters
              </label>
              <Input
                id="calc-supporters"
                type="number"
                min={10}
                max={10000}
                value={supporters}
                onChange={(e) => {
                  const n = Math.max(0, Math.min(10000, Number(e.target.value) || 0));
                  setSupporters(n);
                }}
                className="w-28 text-right font-bold tabular-nums"
              />
            </div>
            <Slider
              aria-label="Monthly Paying Supporters"
              value={[Math.min(5000, supporters)]}
              min={10}
              max={5000}
              step={10}
              onValueChange={(val) => setSupporters(val[0] ?? 500)}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>10</span>
              <span>500</span>
              <span>5,000+</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center gap-3 text-sm">
              <label htmlFor="calc-price" className="font-bold text-foreground">
                Average Tip (₹)
              </label>
              <Input
                id="calc-price"
                type="number"
                min={10}
                max={50000}
                value={avgOrderVal}
                onChange={(e) => {
                  const n = Math.max(0, Math.min(50000, Number(e.target.value) || 0));
                  setAvgOrderVal(n);
                }}
                className="w-28 text-right font-bold tabular-nums"
              />
            </div>
            <Slider
              aria-label="Average Tip in INR"
              value={[Math.min(2000, avgOrderVal)]}
              min={10}
              max={2000}
              step={10}
              onValueChange={(val) => setAvgOrderVal(val[0] ?? 99)}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>₹10</span>
              <span>₹99</span>
              <span>₹2,000+</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center gap-3 text-sm">
              <label htmlFor="calc-fee" className="font-bold text-foreground">
                Example platform fee (%)
              </label>
              <Input
                id="calc-fee"
                type="number"
                min={1}
                max={30}
                value={comparisonFeePct}
                onChange={(e) => {
                  const n = Math.max(1, Math.min(30, Number(e.target.value) || 10));
                  setComparisonFeePct(n);
                }}
                className="w-28 text-right font-bold tabular-nums"
              />
            </div>
            <Slider
              aria-label="Example platform fee percentage compared"
              value={[comparisonFeePct]}
              min={1}
              max={30}
              step={1}
              onValueChange={(val) => setComparisonFeePct(val[0] ?? 10)}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1%</span>
              <span>10%</span>
              <span>30%</span>
            </div>
          </div>
        </div>

        {/* Output Card (5 cols) — stretched to align with left column */}
        <div className="flex h-full min-w-0 flex-col justify-between gap-6 rounded-3xl bg-[#4328D9] p-6 text-white sm:p-7 lg:col-span-5">
          <div>
            <span className="text-xs font-bold text-[#DDD3FF] uppercase tracking-wider">
              Estimated Monthly Total
            </span>
            <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
              ₹{monthlyRevenue.toLocaleString("en-IN")}
              <span className="text-sm text-[#DDD3FF] font-normal"> /mo</span>
            </div>
            <p className="mt-1.5 text-sm text-[#EEEAFE]">
              {supporters.toLocaleString("en-IN")}
              {" paying supporters × ₹"}
              {avgOrderVal.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="border-t border-white/15 pt-5">
            <span className="text-xs font-bold text-[#DDD3FF] uppercase tracking-wider">
              Annual Fee Difference ({comparisonFeePct}%)
            </span>
            <div className="mt-1 text-2xl font-extrabold text-white tabular-nums">
              +₹{annualSavings.toLocaleString("en-IN")}
            </div>
            <p className="mt-1.5 text-xs text-[#DDD3FF] leading-relaxed">
              Estimate only. UPI tips go straight to your UPI ID with 0% platform fee.
            </p>
          </div>

          <Button
            type="button"
            className="h-12 w-full rounded-full bg-white text-[15px] font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
            onClick={() => openAuthModal("sign-up")}
          >
            Start free
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * 3. Plan capability summary. QRslice plans only — no competitor claims,
 * which go stale and cannot be verified from here.
 */
export function PlatformComparisonMatrix() {
  const MATRIX = [
    { feature: "Platform fee on UPI tips", free: "0%", pro: "0%", business: "0%" },
    {
      feature: "Direct UPI support button",
      free: "Included",
      pro: "Included",
      business: "Included",
    },
    { feature: "Email lead capture", free: "Not included", pro: "Included", business: "Included" },
    { feature: "Media kit", free: "Not included", pro: "Included", business: "Included" },
    {
      feature: "Page QR download",
      free: "512px PNG",
      pro: "High-res and custom colours",
      business: "High-res and custom colours",
    },
    { feature: "Custom domain", free: "Not included", pro: "Not included", business: "Included" },
    { feature: "Monthly price", free: "₹0", pro: "₹149/mo", business: "₹299/mo" },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <p className="mb-3 text-center text-xs font-bold text-[#4B4763] sm:hidden">
        Swipe sideways to compare all three plans
      </p>
      <div className="overflow-x-auto rounded-3xl border border-[#E4DEFF] bg-white shadow-sm">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
          <caption className="sr-only">QRslice plan capability summary</caption>
          <thead>
            <tr className="border-b border-[#EEEAFE] bg-[#EEEAFE]/50 text-[#17142B]">
              <th
                scope="col"
                className="px-6 py-5 text-sm font-extrabold tracking-tight sm:text-base"
              >
                Capability
              </th>
              <th scope="col" className="px-6 py-5 font-extrabold">
                Free
              </th>
              <th
                scope="col"
                className="bg-[#5738F5] px-6 py-5 text-sm font-extrabold tracking-tight text-white sm:text-base"
              >
                Pro
              </th>
              <th scope="col" className="px-6 py-5 font-extrabold">
                Business
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17142B]/5">
            {MATRIX.map((row) => (
              <tr key={row.feature} className="transition-colors hover:bg-[#EEEAFE]/40">
                <td className="px-6 py-4 font-bold text-[#17142B]">{row.feature}</td>
                <td className="px-6 py-4 font-medium text-[#4B4763]">{row.free}</td>
                <td className="bg-[#EEEAFE]/50 px-6 py-4 font-extrabold text-[#4328D9]">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[#5738F5]">
                      <Check className="h-3 w-3 stroke-[3] text-white" aria-hidden="true" />
                    </span>
                    <span>{row.pro}</span>
                  </div>
                </td>
                <td className="px-6 py-4 font-medium text-[#4B4763]">{row.business}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * 4. Integrations Marquee Grid with Authentic Brand SVGs
 */
function YouTubeBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#FF0000"
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
      />
      <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function SpotifyBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#1DB954" />
      <path
        fill="#FFFFFF"
        d="M17.9 10.87c-3.26-1.94-8.65-2.12-11.76-1.17-.5.15-1.02-.13-1.17-.63-.15-.5.13-1.02.63-1.17 3.59-1.09 9.54-.88 13.3 1.35.45.27.6.85.33 1.3-.27.44-.85.6-1.3.32zm-.11 2.87c-.25.39-.77.52-1.16.27-2.69-1.65-6.79-2.13-9.97-1.17-.44.13-.91-.12-1.04-.56-.13-.44.12-.91.56-1.04 3.63-1.1 8.15-.57 11.24 1.33.4.25.52.77.27 1.17zm-1.33 2.76c-.2.31-.61.41-.92.21-2.35-1.44-5.31-1.76-8.79-.96-.36.08-.72-.14-.8-.5-.08-.36.14-.72.5-.8 3.81-.87 7.08-.5 9.71 1.11.31.2.41.61.21.92z"
      />
    </svg>
  );
}

function GooglePayBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
      <path
        fill="#4285F4"
        d="M17.64 12.2c0-.63-.06-1.25-.16-1.84H12v3.49h3.17a2.71 2.71 0 0 1-1.18 1.78v1.48h1.91c1.12-1.03 1.74-2.55 1.74-4.91z"
      />
      <path
        fill="#34A853"
        d="M12 18c1.62 0 2.98-.54 3.98-1.45l-1.91-1.48c-.54.36-1.23.58-2.07.58-1.56 0-2.89-1.05-3.36-2.47H6.67v1.53C7.66 16.69 9.68 18 12 18z"
      />
      <path
        fill="#FBBC05"
        d="M8.64 13.18c-.12-.36-.19-.75-.19-1.18 0-.43.07-.82.19-1.18V9.29H6.67A5.99 5.99 0 0 0 6 12c0 .97.24 1.88.67 2.71l1.97-1.53z"
      />
      <path
        fill="#EA4335"
        d="M12 8.35c.88 0 1.67.3 2.3.9l1.72-1.72C14.98 6.56 13.62 6 12 6 9.68 6 7.66 7.31 6.67 9.29l1.97 1.53c.47-1.42 1.8-2.47 3.36-2.47z"
      />
    </svg>
  );
}

function PhonePeBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#5F259F" />
      <path
        fill="#FFFFFF"
        d="M26.8 10.2c-1.5-3-4.1-4-7.2-3-3.1 1-4.6 3.8-3.8 7l.8 3.2H11c-1.2 0-2.1.9-2.1 2.1 0 1.2.9 2.1 2.1 2.1h4.7l-3.3 16.2c-.2 1.2.5 2.4 1.8 2.6 1.2.2 2.4-.5 2.6-1.8l3.6-17h6.4c7.9 0 13.9-6 13.9-13.7 0-6.2-4.1-11.7-10.5-13.2l-3.3-5.7c-.4-.7-1.3-.9-2-.5-.7.4-.9 1.3-.5 2l2.5 4.7zm-2.3 16.8h-6.8l2-10.1h4.8c3.5 0 6.3 2.8 6.3 6.3 0 3.5-2.8 3.8-6.3 3.8z"
      />
    </svg>
  );
}

function PaytmBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
      <g transform="translate(4, 14)">
        <text
          x="1"
          y="18"
          fill="#002E6E"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="17"
          letterSpacing="-0.5px"
        >
          Pay
        </text>
        <text
          x="26"
          y="15"
          fill="#00BAF2"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="14"
          letterSpacing="-0.3px"
        >
          tm
        </text>
      </g>
    </svg>
  );
}

function InstagramBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="widget-ig-grad" cx="20%" cy="105%" r="130%">
          <stop offset="0%" stopColor="#ffdb55" />
          <stop offset="15%" stopColor="#fca541" />
          <stop offset="35%" stopColor="#e95950" />
          <stop offset="65%" stopColor="#c13584" />
          <stop offset="100%" stopColor="#833ab4" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill="url(#widget-ig-grad)" />
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="4.2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3.7" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="16.6" cy="7.4" r="1.1" fill="#FFFFFF" />
    </svg>
  );
}

function AppleMusicBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FC3C44" />
      <path
        fill="#FFFFFF"
        d="M16 5.5v8.2a2.3 2.3 0 1 1-1.8-2.25V7.8l-4.5 1.1v5.6a2.3 2.3 0 1 1-1.8-2.25V7.4l8.1-1.9z"
      />
    </svg>
  );
}

function WhatsAppBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#25D366" />
      <path
        fill="#FFFFFF"
        d="M17.2 13.9c-.2-.1-1.2-.6-1.4-.7-.2-.1-.3-.1-.5.1-.2.2-.5.7-.7.9-.1.1-.3.2-.5.1-.2-.1-.9-.3-1.7-1-.6-.6-1-1.3-1.2-1.5-.1-.2 0-.4.1-.5.1-.1.2-.2.3-.4.1-.1.1-.2.2-.3 0-.1 0-.3-.1-.4-.1-.1-.5-1.2-.7-1.7-.2-.4-.3-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.5 4 3.5.6.3 1 .4 1.4.5.6.2 1.1.2 1.5.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .2-1.1-.1-.1-.3-.2-.5-.3zM12 4.8c-3.8 0-6.9 3.1-6.9 6.9 0 1.2.3 2.4.9 3.4L4.8 19l4-1.3c1 .5 2.1.8 3.2.8 3.8 0 6.9-3.1 6.9-6.9s-3.1-6.8-6.9-6.8zm0 12.5c-1 0-2-.3-2.9-.8l-.2-.1-2.2.7.7-2.1-.2-.3c-.5-.9-.9-2-.9-3 0-3.1 2.5-5.6 5.6-5.6 3.1 0 5.6 2.5 5.6 5.6-.1 3.1-2.6 5.6-5.7 5.6z"
      />
    </svg>
  );
}

function RazorpayBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#0C2340" />
      <path fill="#3395FF" d="m14 4-6 9h4.5l-2.5 7 6.5-9h-4.5l2-7z" />
    </svg>
  );
}

function SoundCloudBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FF5500" />
      <path
        fill="#FFFFFF"
        d="M2.5 13.5c0-.3.2-.5.5-.5s.5.2.5.5v2c0 .3-.2.5-.5.5s-.5-.2-.5-.5v-2zm1.6-1.5c0-.4.3-.7.7-.7s.7.3.7.7v4c0 .4-.3.7-.7.7s-.7-.3-.7-.7v-4zm1.6-.8c0-.4.3-.8.8-.8s.8.3.8.8v5.5c0 .4-.3.8-.8.8s-.8-.3-.8-.8v-5.5zm1.6-1c0-.4.4-.8.8-.8s.8.4.8.8v7.5c0 .4-.4.8-.8.8s-.8-.4-.8-.8V10.2zm1.6-.5c0-.5.4-.9.9-.9s.9.4.9.9v8.5c0 .5-.4.9-.9.9s-.9-.4-.9-.9V9.7zm3.8-1.2c-.4 0-.7.1-1 .2v8.2c.3.1.6.2 1 .2 2.4 0 4.4-1.9 4.4-4.3 0-2.2-1.7-4-3.9-4.2-.2-.1-.3-.1-.5-.1z"
      />
    </svg>
  );
}

function VimeoBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#1AB7EA" />
      <path
        fill="#FFFFFF"
        d="M18.8 8c-.1 2.1-1.6 4.9-4.4 8.5-2.9 3.7-5.5 3.6-6.1 3.4-.6-.2-1.3-1.2-1.9-3L5 11.8C4.5 10.3 4 9.6 3.3 9.7L2.8 9.2c1.2-1 2.3-2.1 3.5-3.3 1.3-1.2 2.2-1.2 2.7.2.7 1.7 1.3 3.4 1.7 5.2 1-1.6 1.7-2.9 2.1-3.8.6-1.3.3-2.1-1.1-2.1-.4 0-.9.1-1.4.3 1-3.2 2.9-4.8 5.7-4.8 2 0 3 1.4 2.8 3.5z"
      />
    </svg>
  );
}

export function IntegrationsEcosystem() {
  const INTEGRATIONS = [
    { name: "YouTube", tag: "Video & Shorts", Icon: YouTubeBrandIcon },
    { name: "Spotify", tag: "Audio & Podcasts", Icon: SpotifyBrandIcon },
    { name: "Google Pay", tag: "Zero-Fee UPI", Icon: GooglePayBrandIcon },
    { name: "PhonePe", tag: "Direct UPI", Icon: PhonePeBrandIcon },
    { name: "Paytm", tag: "UPI & Wallet", Icon: PaytmBrandIcon },
    { name: "Instagram", tag: "Reels & Bio", Icon: InstagramBrandIcon },
    { name: "Apple Music", tag: "Music Embeds", Icon: AppleMusicBrandIcon },
    { name: "WhatsApp", tag: "Direct Chat", Icon: WhatsAppBrandIcon },
    { name: "Razorpay", tag: "Card Checkout", Icon: RazorpayBrandIcon },
    { name: "SoundCloud", tag: "Audio Tracks", Icon: SoundCloudBrandIcon },
    { name: "Vimeo", tag: "HD Players", Icon: VimeoBrandIcon },
  ];

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {INTEGRATIONS.map((item) => (
        <div
          key={item.name}
          className="group flex flex-col items-center justify-center rounded-3xl border border-[#EEEAFE] bg-white p-4 text-center shadow-[0_12px_28px_-18px_rgba(23,20,43,0.35)] ring-1 ring-[#17142B]/5 transition-all hover:-translate-y-0.5 hover:border-[#5738F5]/40 hover:shadow-[0_20px_36px_-18px_rgba(87,56,245,0.45)]"
        >
          <div className="w-11 h-11 flex items-center justify-center mb-2 transition-transform duration-200 group-hover:scale-110 drop-shadow-xs">
            <item.Icon className="w-10 h-10" />
          </div>
          <span className="text-xs font-extrabold tracking-tight text-[#17142B]">{item.name}</span>
          <span className="mt-0.5 text-[11px] font-semibold text-[#17142B]/65">{item.tag}</span>
        </div>
      ))}
    </div>
  );
}
