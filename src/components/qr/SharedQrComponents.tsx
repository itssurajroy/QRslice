import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Copy, Check, AlertTriangle, ArrowRight, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  renderCompositeQrPng,
  downloadQrPng,
  downloadQrSvg,
  downloadQrPdf,
  copyQrImageToClipboard,
  checkColorContrast,
  type QrBackgroundShape,
  type QrErrorCorrectionLevel,
  type QrEyeStyle,
  type QrModuleStyle,
} from "@/lib/qr-engine";
import { QrScannabilityCheck } from "@/components/tools/QrToolKit";
import { trackToolEvent, type ToolSlug } from "@/lib/tool-analytics";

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
  moduleStyle?: QrModuleStyle;
  eyeStyle?: QrEyeStyle;
  gradientTo?: string | null;
  backgroundShape?: QrBackgroundShape;
  shapeTint?: string;
  margin?: number;
  /** Free-plan exports carry a "Made with QRslice" caption below the QR. */
  watermark?: boolean;
  /** PNG export width in px. Free tools pass 512, Pro passes a high-resolution size. */
  exportWidth?: number;
  /** When set, downloads/copy are paused and this reason is shown. */
  disabledReason?: string | null;
  /** When set, successful download/copy counts in Free Tools analytics (signed-in only, counts only). */
  toolSlug?: ToolSlug;
  emptyHint?: string;
}

export function SharedQrPreview({
  payload,
  darkColor = "#4328D9",
  lightColor = "#FFFFFF",
  errorCorrectionLevel = "M",
  fileNamePrefix = "qrslice-code",
  customLogoUrl = null,
  frameLabel,
  frameStyle = "banner-top",
  frameColor,
  logoHaloShape = "circle",
  showContrastWarning = true,
  moduleStyle = "rounded",
  eyeStyle = "rounded",
  gradientTo = null,
  backgroundShape = "rounded-card",
  shapeTint = "#EEEAFE",
  margin = 4,
  // Default deny: callers must pass watermark={false} only for a verified paid plan.
  watermark = true,
  exportWidth = 1024,
  disabledReason = null,
  toolSlug,
  emptyHint = "Enter details to generate your QR code.",
}: SharedQrPreviewProps) {
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<"png" | "svg" | "pdf" | "copy" | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const contrast = checkColorContrast(darkColor, lightColor);
  const gradientContrast = gradientTo ? checkColorContrast(gradientTo, lightColor) : null;
  const contrastSafe = contrast.isSafe && (gradientContrast?.isSafe ?? true);
  const blocked = Boolean(disabledReason) || !contrastSafe;
  const transparent = lightColor === "#00000000" || lightColor.toLowerCase() === "transparent";
  const trimmedPayload = payload.trim();
  // A centre logo covers part of the matrix, so it always uses level H.
  const effectiveEc: QrErrorCorrectionLevel = customLogoUrl ? "H" : errorCorrectionLevel;

  const compositeOptions = {
    payload: trimmedPayload,
    margin: Math.max(4, margin),
    darkColor,
    lightColor,
    errorCorrectionLevel: effectiveEc,
    frameLabel: frameLabel || undefined,
    frameStyle,
    frameColor,
    customLogoUrl,
    logoHaloShape,
    moduleStyle,
    eyeStyle,
    gradientTo,
    backgroundShape,
    shapeTint,
    watermark,
  };

  useEffect(() => {
    let alive = true;
    if (blocked) {
      // Invalid input or unsafe contrast clears the preview, so a stale QR
      // from earlier valid input is never shown or downloaded.
      setPngUrl(null);
      setLoading(false);
      return;
    }
    if (!trimmedPayload) {
      setPngUrl(null);
      setGenerationError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    // Preview renders the exact composite that downloads use (frame, logo,
    // module style and watermark caption included), just at preview size.
    renderCompositeQrPng({ ...compositeOptions, width: 768 })
      .then((png) => {
        if (!alive) return;
        setPngUrl(png);
        setGenerationError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoading(false);
        setPngUrl(null);
        setGenerationError(
          "This content could not be encoded as a QR code. It may be too long for the selected error correction level — shorten it or lower the level.",
        );
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    trimmedPayload,
    darkColor,
    lightColor,
    effectiveEc,
    customLogoUrl,
    frameLabel,
    frameStyle,
    frameColor,
    logoHaloShape,
    moduleStyle,
    eyeStyle,
    gradientTo,
    backgroundShape,
    shapeTint,
    margin,
    watermark,
    blocked,
  ]);

  const handleDownloadPng = async () => {
    if (!trimmedPayload || blocked || busyAction) return;
    setBusyAction("png");
    try {
      await downloadQrPng({
        ...compositeOptions,
        fileName: `${fileNamePrefix}.png`,
        width: exportWidth,
      });
      if (toolSlug) trackToolEvent(toolSlug, "download_png");
      toast.success(`Downloaded PNG (${exportWidth}px wide QR)`);
    } catch {
      toast.error("PNG download failed. Shorten the content and try again.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadSvg = async () => {
    if (!trimmedPayload || blocked || busyAction) return;
    setBusyAction("svg");
    try {
      await downloadQrSvg({
        ...compositeOptions,
        fileName: `${fileNamePrefix}.svg`,
        width: 512,
      });
      if (toolSlug) trackToolEvent(toolSlug, "download_svg");
      toast.success("Downloaded vector SVG");
    } catch {
      toast.error("SVG download failed. Shorten the content and try again.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!trimmedPayload || blocked || busyAction) return;
    setBusyAction("pdf");
    try {
      await downloadQrPdf({
        ...compositeOptions,
        fileName: `${fileNamePrefix}.pdf`,
        width: exportWidth,
      });
      if (toolSlug) trackToolEvent(toolSlug, "download");
      toast.success("Print-ready PDF downloaded (A5)");
    } catch {
      toast.error("PDF download failed. Please try again.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopy = async () => {
    if (!trimmedPayload || blocked || busyAction) return;
    setBusyAction("copy");
    try {
      const compositeUrl = await renderCompositeQrPng({
        ...compositeOptions,
        width: exportWidth,
      });
      const ok = await copyQrImageToClipboard(compositeUrl);
      if (ok) {
        setCopied(true);
        if (toolSlug) trackToolEvent(toolSlug, "copy");
        toast.success("QR image copied to clipboard");
        setTimeout(() => setCopied(false), 2000);
      } else {
        toast.error("This browser could not copy the image. Download the PNG instead.");
      }
    } catch {
      toast.error("This browser could not copy the image. Download the PNG instead.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="flex flex-col items-center rounded-[2rem] border border-white bg-white p-6 shadow-[0_24px_55px_rgba(67,40,217,0.16)] sm:p-7">
      <div className="mb-4 text-center">
        <span className="text-xs font-black uppercase tracking-widest text-[#5738F5]">
          Live preview
        </span>
        <h3 className="text-lg font-extrabold tracking-tight text-[#17142B]">
          Exactly what you download
        </h3>
      </div>

      {showContrastWarning && contrast.warning && (
        <div
          role={contrast.isSafe ? undefined : "alert"}
          className={`mb-4 flex w-full items-start gap-2 rounded-2xl p-3.5 text-xs font-medium leading-relaxed ${
            contrast.isSafe ? "bg-amber-50 text-amber-900" : "bg-red-50 text-red-800"
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {contrast.warning}
            {contrast.ratio !== null && ` Contrast ratio: ${contrast.ratio.toFixed(1)}:1.`}
          </span>
        </div>
      )}

      {disabledReason && (
        <div
          role="alert"
          className="mb-4 flex w-full items-start gap-2 rounded-2xl bg-red-50 p-3.5 text-xs font-bold leading-relaxed text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{disabledReason}</span>
        </div>
      )}

      <div
        aria-live="polite"
        className="flex min-h-[19rem] w-full max-w-[19rem] items-center justify-center overflow-hidden rounded-3xl border border-[#EEEAFE] bg-white p-3 shadow-inner"
        style={
          transparent
            ? {
                backgroundImage: "repeating-conic-gradient(#E4DEFF 0% 25%, #FFFFFF 0% 50%)",
                backgroundSize: "24px 24px",
              }
            : undefined
        }
      >
        {loading && !pngUrl ? (
          <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 text-xs font-bold text-[#4B4566]">
            <QrCode className="h-6 w-6 animate-pulse text-[#5738F5]" />
            <span>Generating QR…</span>
          </div>
        ) : pngUrl ? (
          <img
            src={pngUrl}
            alt="Generated QR code preview"
            className="h-auto w-full object-contain"
          />
        ) : (
          <p className="flex aspect-square w-full items-center justify-center p-4 text-center text-xs font-medium leading-relaxed text-[#4B4566]">
            {disabledReason
              ? "Fix the highlighted details and your QR code will appear here."
              : (generationError ?? emptyHint)}
          </p>
        )}
      </div>

      {generationError && pngUrl && (
        <p role="alert" className="mt-3 text-center text-xs font-bold text-red-700">
          {generationError}
        </p>
      )}

      <p className="mt-4 text-center text-xs font-medium leading-relaxed text-[#4B4566]">
        {watermark ? (
          <>
            Free download: {exportWidth}px PNG with a small “Made with QRslice” caption below the
            QR.{" "}
            <Link
              to="/pricing"
              className="rounded-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
            >
              Pro removes it
            </Link>
            .
          </>
        ) : (
          <>Watermark-free download: {exportWidth}px PNG plus print-ready vector SVG.</>
        )}
      </p>
      <p className="mt-1 text-center text-[11px] font-medium leading-relaxed text-[#6B6584]">
        Keep the white quiet zone around the QR and test-scan the final print size.
      </p>

      <div className="mt-6 flex w-full flex-col gap-2.5">
        <Button
          type="button"
          onClick={handleDownloadPng}
          disabled={!pngUrl || blocked || busyAction !== null}
          aria-busy={busyAction === "png"}
          className="w-full gap-2 rounded-full bg-[#5738F5] py-6 text-base font-extrabold text-white shadow-lg shadow-[#5738F5]/30 outline-none transition hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-5 w-5" />
          {busyAction === "png" ? "Preparing PNG…" : `Download PNG (${exportWidth}px)`}
        </Button>

        <div className="grid grid-cols-3 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadSvg}
            disabled={!pngUrl || blocked || busyAction !== null}
            aria-busy={busyAction === "svg"}
            className="gap-1.5 rounded-full border-[#DDD6FE] py-5 text-sm font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {busyAction === "svg" ? "Preparing…" : "Vector SVG"}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            disabled={!pngUrl || blocked || busyAction !== null}
            aria-busy={busyAction === "copy"}
            className="gap-1.5 rounded-full border-[#DDD6FE] py-5 text-sm font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {busyAction === "copy" ? "Copying…" : copied ? "Copied" : "Copy image"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadPdf}
            disabled={!pngUrl || blocked || busyAction !== null}
            aria-busy={busyAction === "pdf"}
            className="gap-1.5 rounded-full border-[#DDD6FE] py-5 text-sm font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {busyAction === "pdf" ? "Preparing…" : "Print PDF"}
          </Button>
        </div>
      </div>
      {pngUrl && !blocked && (
        <div className="w-full">
          <QrScannabilityCheck
            design={{
              darkColor,
              lightColor,
              gradientTo,
              moduleStyle,
              eyeStyle,
              backgroundShape,
              shapeTint,
              frameStyle,
              frameLabel: frameLabel ?? "",
              logoUrl: customLogoUrl,
              margin,
            }}
            previewUrl={pngUrl}
            payload={trimmedPayload}
          />
        </div>
      )}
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
    <section className="mt-16 rounded-[2rem] bg-[#17142B] p-6 shadow-[0_24px_55px_rgba(23,20,43,0.35)] sm:p-8 md:p-10">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-white">
          <QrCode className="h-3.5 w-3.5 text-[#EEEAFE]" />
          {strongCta ? "Your page, one QR" : "Want more than a single QR code?"}
        </div>
        <h2 className="text-balance text-2xl font-black tracking-tight text-white sm:text-3xl">
          {strongCta
            ? "Point this QR at a QRslice page you can update anytime"
            : "Turn this QR into an all-in-one creator page"}
        </h2>
        <p className="mt-3 text-sm font-medium leading-relaxed text-white/75 md:text-base">
          Create a QRslice page with your links, videos and digital downloads, then print one QR for
          it. Update the page in your dashboard whenever your links change — the printed QR stays
          the same. 0% platform fees on every plan; only your payment gateway’s charges apply.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="w-full rounded-full bg-[#5738F5] px-6 py-6 text-center font-extrabold text-white shadow-lg shadow-[#5738F5]/40 outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-white/40 sm:w-auto sm:px-8"
          >
            <a href="/sign-up">
              Create your free QRslice page
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="w-full rounded-full border-white/30 bg-transparent px-6 py-6 text-center font-extrabold text-white outline-none hover:bg-white/10 hover:text-white focus-visible:ring-4 focus-visible:ring-white/40 sm:w-auto sm:px-8"
          >
            <a href="/features">Explore features</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
