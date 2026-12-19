import { useState, useEffect } from "react";
import { Download, Copy, Check, AlertTriangle, ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  generateQrPng,
  generateQrSvg,
  renderCompositeQrPng,
  renderCompositeQrSvg,
  downloadQrPng,
  downloadQrSvg,
  downloadFile,
  copyQrImageToClipboard,
  checkColorContrast,
  type QrErrorCorrectionLevel,
} from "@/lib/qr-engine";

export interface SharedQrPreviewProps {
  payload: string;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  fileNamePrefix?: string;
  customLogoUrl?: string | null;
  frameLabel?: string;
  frameStyle?: "banner-top" | "banner-bottom" | "card" | "none";
  frameColor?: string;
  logoHaloShape?: "circle" | "square";
  showContrastWarning?: boolean;
}

export function SharedQrPreview({
  payload,
  darkColor = "#2E1065",
  lightColor = "#FFFFFF",
  errorCorrectionLevel = "M",
  fileNamePrefix = "qrslice-code",
  customLogoUrl = null,
  frameLabel,
  frameStyle = "banner-top",
  frameColor,
  logoHaloShape = "circle",
  showContrastWarning = true,
}: SharedQrPreviewProps) {
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [svgStr, setSvgStr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const contrast = checkColorContrast(darkColor, lightColor);

  useEffect(() => {
    let alive = true;
    if (!payload.trim()) {
      setPngUrl(null);
      setSvgStr(null);
      return;
    }

    setLoading(true);
    Promise.all([
      generateQrPng(payload, {
        width: 1024,
        margin: 2,
        color: { dark: darkColor, light: lightColor },
        errorCorrectionLevel,
      }),
      generateQrSvg(payload, {
        width: 512,
        margin: 2,
        color: { dark: darkColor, light: lightColor },
        errorCorrectionLevel,
      }),
    ])
      .then(([png, svg]) => {
        if (!alive) return;
        setPngUrl(png);
        setSvgStr(svg);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoading(false);
        setPngUrl(null);
        setSvgStr(null);
      });

    return () => {
      alive = false;
    };
  }, [payload, darkColor, lightColor, errorCorrectionLevel]);

  const handleDownloadPng = async () => {
    if (!payload.trim()) return;
    try {
      await downloadQrPng({
        payload,
        darkColor,
        lightColor,
        errorCorrectionLevel,
        frameLabel,
        frameStyle,
        frameColor,
        customLogoUrl,
        logoHaloShape,
        fileName: `${fileNamePrefix}.png`,
        width: 1024,
      });
      toast.success("Downloaded high-resolution PNG (1024px)");
    } catch {
      if (pngUrl) {
        downloadFile(`${fileNamePrefix}.png`, pngUrl, "image/png");
        toast.success("Downloaded high-resolution PNG (1024px)");
      }
    }
  };

  const handleDownloadSvg = async () => {
    if (!payload.trim()) return;
    try {
      await downloadQrSvg({
        payload,
        darkColor,
        lightColor,
        errorCorrectionLevel,
        frameLabel,
        frameStyle,
        frameColor,
        customLogoUrl,
        logoHaloShape,
        fileName: `${fileNamePrefix}.svg`,
        width: 512,
      });
      toast.success("Downloaded genuine vector SVG");
    } catch {
      if (svgStr) {
        downloadFile(`${fileNamePrefix}.svg`, svgStr, "image/svg+xml");
        toast.success("Downloaded genuine vector SVG");
      }
    }
  };

  const handleCopy = async () => {
    if (!payload.trim()) return;
    try {
      const compositeUrl = await renderCompositeQrPng({
        payload,
        darkColor,
        lightColor,
        errorCorrectionLevel,
        frameLabel,
        frameStyle,
        frameColor,
        customLogoUrl,
        logoHaloShape,
        width: 1024,
      });
      const targetUrl = compositeUrl || pngUrl;
      if (!targetUrl) return;
      const ok = await copyQrImageToClipboard(targetUrl);
      if (ok) {
        setCopied(true);
        toast.success("QR code copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
      } else {
        toast.error("Unable to copy image directly. Please download the PNG.");
      }
    } catch {
      toast.error("Unable to copy image directly. Please download the PNG.");
    }
  };

  return (
    <div className="flex flex-col items-center rounded-3xl border border-border bg-card p-6 shadow-sm">
      <div className="text-center mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">
          Live Preview
        </span>
        <h3 className="text-lg font-bold text-foreground">Scannable QR Code</h3>
      </div>

      {showContrastWarning && !contrast.isSafe && (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{contrast.warning}</span>
        </div>
      )}

      {/* Frame wrapper if frameLabel exists */}
      <div
        className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border transition-all ${
          frameLabel
            ? "border-primary/40 bg-gradient-to-b from-card to-lavender/30 shadow-md"
            : "border-border/80 bg-background"
        }`}
      >
        {frameLabel && frameStyle !== "banner-bottom" && (
          <div
            className="mb-3 rounded-full px-3 py-1 text-xs font-extrabold text-white tracking-wide shadow-sm uppercase"
            style={{ backgroundColor: frameColor || darkColor || "#5738F5" }}
          >
            {frameLabel}
          </div>
        )}

        <div className="relative flex w-full max-w-[16rem] aspect-square items-center justify-center overflow-hidden rounded-xl bg-white shadow-inner">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground animate-pulse">
              <Sparkles className="h-6 w-6 text-primary animate-spin" />
              <span>Generating vector QR...</span>
            </div>
          ) : pngUrl ? (
            <div className="relative h-full w-full">
              <img
                src={pngUrl}
                alt="Generated QR Code"
                loading="lazy"
                decoding="async"
                className="h-full w-full p-2 object-contain transition-transform"
              />
              {customLogoUrl && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div
                    className={`flex h-12 w-12 items-center justify-center bg-white p-1.5 shadow-md border border-border ${
                      logoHaloShape === "square" ? "rounded-xl" : "rounded-full"
                    }`}
                  >
                    <img
                      src={customLogoUrl}
                      alt="Logo"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="p-4 text-center text-xs text-muted-foreground">
              Enter details on the left to generate your QR code.
            </p>
          )}
        </div>

        {frameLabel && frameStyle === "banner-bottom" && (
          <div
            className="mt-3 rounded-full px-3 py-1 text-xs font-extrabold text-white tracking-wide shadow-sm uppercase"
            style={{ backgroundColor: frameColor || darkColor || "#5738F5" }}
          >
            {frameLabel}
          </div>
        )}

        {frameLabel && (
          <p className="mt-2.5 text-[11px] font-bold text-muted-foreground tracking-wider uppercase">
            Powered by QRslice
          </p>
        )}
      </div>

      {/* Download & Copy Buttons */}
      <div className="mt-6 flex w-full flex-col gap-2.5">
        <Button
          type="button"
          onClick={handleDownloadPng}
          disabled={!pngUrl || loading}
          className="w-full gap-2 rounded-2xl py-6 font-bold shadow-md shadow-primary/20"
        >
          <Download className="h-4 w-4" />
          Download High-Res PNG
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadSvg}
            disabled={!svgStr || loading}
            className="gap-1.5 rounded-xl text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Vector SVG
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            disabled={!pngUrl || loading}
            className="gap-1.5 rounded-xl text-xs font-semibold"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy Image"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function QrSliceConversionCard({
  strongCta = false,
}: {
  toolContext?: string;
  strongCta?: boolean;
}) {
  return (
    <section className="mt-16 rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-lavender/30 to-card p-8 md:p-10 shadow-lg shadow-primary/5">
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-xs font-bold text-primary mb-4">
          <Sparkles className="h-3.5 w-3.5" />
          {strongCta ? "Level Up Your Creator Brand" : "Want more than a single QR code?"}
        </div>
        <h2 className="text-2xl font-black text-violet-ink sm:text-3xl">
          {strongCta
            ? "Connect this QR to a dynamic, high-converting QRslice page"
            : "Turn this QR into an all-in-one creator storefront"}
        </h2>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed md:text-base">
          Create your own QRslice page with links, videos, digital downloads, and 0% fee UPI
          payments — all accessible through one dynamic QR code that never expires.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="rounded-full px-8 font-bold shadow-lg shadow-primary/20"
          >
            <a href="/sign-up">
              Create Your Free QRslice Page
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full px-8 font-semibold">
            <a href="/features">Explore Features</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
