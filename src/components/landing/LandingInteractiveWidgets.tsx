import React, { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  QrCode,
  Sparkles,
  Download,
  Copy,
  Check,
  ArrowRight,
  TrendingUp,
  Percent,
  CheckCircle2,
  X,
  IndianRupee,
  Layers,
  Smartphone,
  ShieldCheck,
  Zap,
  ShoppingBag,
  ExternalLink,
  Sliders,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { renderCompositeQrSvg } from "@/lib/qr-engine";

/**
 * 1. Live Interactive Mini QR Builder Widget
 * Lets landing page visitors generate, customize, and test a real dynamic QR code right on the homepage.
 */
export function LiveMiniQrDemo() {
  const [targetUrl, setTargetUrl] = useState("https://qrslice.com/creator");
  const [darkColor, setDarkColor] = useState("#7C3AED");
  const [frameStyle, setFrameStyle] = useState<"banner-top" | "banner-bottom" | "card" | "none">(
    "banner-bottom",
  );
  const [frameLabel, setFrameLabel] = useState("SCAN ME");
  const [svgOutput, setSvgOutput] = useState<string>("");

  // Generate genuine vector SVG live
  React.useEffect(() => {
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
        if (active) setSvgOutput(svg);
      })
      .catch(() => {
        if (active) setSvgOutput("");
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
    toast.success("Vector SVG downloaded successfully!");
  };

  const COLOR_PRESETS = [
    { label: "Violet", hex: "#7C3AED" },
    { label: "Midnight", hex: "#0F172A" },
    { label: "Emerald", hex: "#059669" },
    { label: "Crimson", hex: "#E11D48" },
    { label: "Amber", hex: "#D97706" },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-center rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-xl">
      {/* Controls (7 cols) */}
      <div className="lg:col-span-7 space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-3.5 py-1 text-xs font-bold text-violet-ink mb-3">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Interactive QR Playground • Test Live
          </div>
          <h3 className="text-2xl font-extrabold text-violet-ink sm:text-3xl">
            Design your branded QR identity in seconds
          </h3>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Test our real-time vector QR engine right now. Customize colors, add call-to-action
            frames, and export ready-to-print vector SVGs for free.
          </p>
        </div>

        {/* Input Bar */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Destination URL or Creator Handle
          </label>
          <div className="relative">
            <Input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://yourwebsite.com or username"
              className="rounded-xl border-2 border-border bg-background py-5 pl-4 pr-10 text-sm font-semibold focus:border-primary"
            />
            <QrCode className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {/* Color Presets */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Brand Accent Color
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.hex}
                type="button"
                onClick={() => setDarkColor(p.hex)}
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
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
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Frame Banner Style
          </label>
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
                onClick={() => setFrameStyle(f.id as any)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  frameStyle === f.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-pale border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {frameStyle !== "none" && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Frame Callout Text
            </label>
            <Input
              type="text"
              value={frameLabel}
              onChange={(e) => setFrameLabel(e.target.value.toUpperCase().slice(0, 24))}
              placeholder="SCAN ME"
              className="max-w-xs rounded-xl text-xs font-bold"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            onClick={handleDownloadSvg}
            className="rounded-xl px-5 py-5 font-bold shadow-md shadow-primary/20"
          >
            <Download className="mr-2 h-4 w-4" />
            Download Vector SVG
          </Button>
          <Button asChild variant="outline" className="rounded-xl px-5 py-5 font-semibold">
            <Link to="/tools/custom-qr-generator">
              Open Full Studio
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Live Preview Box (5 cols) */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-gradient-to-br from-pale/60 via-background to-lavender/40 rounded-2xl border border-border/80">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-4">
          Live Rendered Vector Output
        </span>
        <div
          className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl bg-white p-3 shadow-2xl flex items-center justify-center border border-slate-100 overflow-hidden"
          dangerouslySetInnerHTML={{ __html: svgOutput }}
        />
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Scannable on all iOS & Android cameras</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. Live Creator Revenue & 0% Fee Savings Calculator
 */
export function LiveEarningsSimulator() {
  const [audience, setAudience] = useState<number>(35000);
  const [conversionRate, setConversionRate] = useState<number>(2.5);
  const [avgOrderVal, setAvgOrderVal] = useState<number>(499);

  // Math
  const monthlyBuyers = Math.round(audience * (conversionRate / 100));
  const monthlyRevenue = monthlyBuyers * avgOrderVal;
  const annualRevenue = monthlyRevenue * 12;

  // Traditional platforms take 9% to 12% (Gumroad 10%, Patreon 8-12%, Linktree commerce fee)
  const competitorFee = Math.round(annualRevenue * 0.1);
  const qrsliceFee = 0; // 0% platform commission
  const annualSavings = competitorFee;

  return (
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-xl max-w-5xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700 mb-3 border border-emerald-200">
          <Percent className="h-3.5 w-3.5 text-emerald-600" />
          0% Platform Commission • 100% Creator Retained
        </div>
        <h3 className="text-2xl font-extrabold text-violet-ink sm:text-3xl">
          See how much you save with QRslice
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Traditional platforms charge 9% to 12% on your digital product sales and fan tips. QRslice
          charges zero.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-center">
        {/* Sliders (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-foreground">Total Audience / Followers</span>
              <span className="font-extrabold text-primary">{audience.toLocaleString("en-IN")}</span>
            </div>
            <Slider
              value={[audience]}
              min={5000}
              max={250000}
              step={5000}
              onValueChange={(val) => setAudience(val[0] ?? 35000)}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>5,000</span>
              <span>100,000</span>
              <span>250,000+</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-foreground">Monthly Fan Conversion Rate</span>
              <span className="font-extrabold text-primary">{conversionRate.toFixed(1)}%</span>
            </div>
            <Slider
              value={[conversionRate]}
              min={0.5}
              max={10}
              step={0.5}
              onValueChange={(val) => setConversionRate(val[0] ?? 2.5)}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>0.5% (Casual)</span>
              <span>2.5% (Average)</span>
              <span>10% (High Engagement)</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-foreground">Average Digital Item / Tip Price</span>
              <span className="font-extrabold text-primary">₹{avgOrderVal}</span>
            </div>
            <Slider
              value={[avgOrderVal]}
              min={99}
              max={2999}
              step={50}
              onValueChange={(val) => setAvgOrderVal(val[0] ?? 499)}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>₹99</span>
              <span>₹499 (Standard Preset)</span>
              <span>₹2,999+ (Masterclass)</span>
            </div>
          </div>
        </div>

        {/* Output Cards (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#1E293B] p-6 text-white shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Estimated Monthly Earnings
            </span>
            <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-emerald-400">
              ₹{monthlyRevenue.toLocaleString("en-IN")}
              <span className="text-xs text-slate-400 font-normal"> /mo</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {monthlyBuyers.toLocaleString("en-IN")} paying supporters each month
            </p>
          </div>

          <div className="my-6 border-t border-slate-700/80 pt-6">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest">
              Your Annual Platform Savings
            </span>
            <div className="mt-1 text-2xl font-extrabold text-white">
              +₹{annualSavings.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Money kept in your bank account instead of paying 10% platform cuts on competitors.
            </p>
          </div>

          <Button
            asChild
            className="w-full rounded-xl py-5 font-bold bg-primary hover:bg-primary-deep text-white shadow-lg"
          >
            <Link to="/sign-up">
              Start Free with 0% Fee
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * 3. Feature Comparison Matrix: QRslice vs Legacy Linktrees
 */
export function PlatformComparisonMatrix() {
  const MATRIX = [
    {
      feature: "Platform Commission on Sales & Tips",
      qrslice: "0% Permanently",
      linktree: "5% to 10%",
      beacons: "9% on Free Tier",
    },
    {
      feature: "Direct UPI Payments (GPay, PhonePe, Paytm)",
      qrslice: "Native Deep-Links & Zero Fee",
      linktree: "No native UPI",
      beacons: "No native UPI",
    },
    {
      feature: "Dynamic QR Studio with Destination Editing",
      qrslice: "Included on Business",
      linktree: "Static QR only",
      beacons: "Basic QR only",
    },
    {
      feature: "Multi-Page Tabs (Links, Shop, About, Contact)",
      qrslice: "Included on Business",
      linktree: "Single page only",
      beacons: "Tabs with fee",
    },
    {
      feature: "High-Res Vector SVG & 2048px Print Export",
      qrslice: "Included on Pro (512px on Free)",
      linktree: "PNG only",
      beacons: "Basic PNG only",
    },
    {
      feature: "Automated Creator Media Kit with Live Stats",
      qrslice: "Included on Pro",
      linktree: "Paid Add-on",
      beacons: "Paid Add-on",
    },
    {
      feature: "Custom Domain with Automated SSL",
      qrslice: "Included on Business",
      linktree: "$24/mo Pro Tier",
      beacons: "$30/mo Pro Tier",
    },
  ];

  return (
    <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-sm max-w-5xl mx-auto">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-border bg-pale/60 text-violet-ink">
            <th className="py-4 px-6 font-extrabold text-sm sm:text-base">Capability</th>
            <th className="py-4 px-6 font-extrabold text-sm sm:text-base text-primary bg-lavender/40">
              QRslice
            </th>
            <th className="py-4 px-6 font-bold text-muted-foreground">Linktree</th>
            <th className="py-4 px-6 font-bold text-muted-foreground">Beacons</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {MATRIX.map((row, idx) => (
            <tr key={idx} className="hover:bg-pale/30 transition-colors">
              <td className="py-3.5 px-6 font-bold text-foreground">{row.feature}</td>
              <td className="py-3.5 px-6 font-extrabold text-primary bg-lavender/20 flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600 flex-none stroke-[2.5]" />
                <span>{row.qrslice}</span>
              </td>
              <td className="py-3.5 px-6 text-muted-foreground font-medium">{row.linktree}</td>
              <td className="py-3.5 px-6 text-muted-foreground font-medium">{row.beacons}</td>
            </tr>
          ))}
        </tbody>
      </table>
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

function TikTokBrandIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#000000" />
      <g transform="translate(0.5, 0.5)">
        <path
          fill="#25F4EE"
          d="M12.5 4.5v9.1a3.4 3.4 0 1 1-2.4-3.2v2.2a1.4 1.4 0 1 0 .9 1.3V4.5h1.5z"
        />
        <path
          fill="#FE2C55"
          d="M13.5 5.5v9.1a3.4 3.4 0 1 1-2.4-3.2v2.2a1.4 1.4 0 1 0 .9 1.3V5.5c.9.6 1.9 1 3.1 1v-2c-1 0-1.8-.4-2.3-1h-.8z"
        />
        <path
          fill="#FFFFFF"
          d="M13 5v9.1a3.4 3.4 0 1 1-2.4-3.2v2.2a1.4 1.4 0 1 0 .9 1.3V5c.9.6 1.9 1 3.1 1v-2c-1 0-1.8-.4-2.3-1h-.8z"
        />
      </g>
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
    { name: "TikTok", tag: "Short Videos", Icon: TikTokBrandIcon },
    { name: "Apple Music", tag: "Music Embeds", Icon: AppleMusicBrandIcon },
    { name: "WhatsApp", tag: "Direct Chat", Icon: WhatsAppBrandIcon },
    { name: "Razorpay", tag: "Card Checkout", Icon: RazorpayBrandIcon },
    { name: "SoundCloud", tag: "Audio Tracks", Icon: SoundCloudBrandIcon },
    { name: "Vimeo", tag: "HD Players", Icon: VimeoBrandIcon },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 max-w-5xl mx-auto">
      {INTEGRATIONS.map((item) => (
        <div
          key={item.name}
          className="group flex flex-col items-center justify-center p-4 rounded-2xl border border-border bg-card shadow-xs hover:border-primary/50 hover:shadow-md transition-all text-center"
        >
          <div className="w-11 h-11 flex items-center justify-center mb-2 transition-transform duration-200 group-hover:scale-110 drop-shadow-xs">
            <item.Icon className="w-10 h-10" />
          </div>
          <span className="font-bold text-xs text-foreground">{item.name}</span>
          <span className="text-[10px] text-muted-foreground mt-0.5">{item.tag}</span>
        </div>
      ))}
    </div>
  );
}
