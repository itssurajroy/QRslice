import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Scan,
  Camera,
  Upload,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  ClipboardPaste,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import { safeUrl } from "@/lib/validation";
import { cardCls, InfoCard, ToolHero, toolFont } from "@/components/tools/qr-tool-kit";

export const Route = createFileRoute("/tools/qr-code-scanner")({
  head: () => buildToolHead("qr-code-scanner"),
  component: QrScannerPage,
});

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

type ResultKind = "url" | "upi" | "wifi" | "vcard" | "email" | "phone" | "sms" | "text";

function classify(text: string): { kind: ResultKind; label: string; detail?: string } {
  const t = text.trim();
  if (/^upi:\/\/pay\?/i.test(t)) {
    try {
      const params = new URL(t).searchParams;
      const payee = params.get("pn");
      const amount = params.get("am");
      return {
        kind: "upi",
        label: "UPI payment request",
        detail: [payee && `Payee: ${payee}`, amount && `Amount: ₹${amount}`]
          .filter(Boolean)
          .join(" · "),
      };
    } catch {
      return { kind: "upi", label: "UPI payment request" };
    }
  }
  if (/^WIFI:/i.test(t)) {
    const ssid = t.match(/(?:^|;)S:((?:\\.|[^;])*)/)?.[1]?.replace(/\\(.)/g, "$1");
    return {
      kind: "wifi",
      label: "WiFi network",
      detail: ssid ? `Network: ${ssid}. The password is inside the payload below.` : undefined,
    };
  }
  if (/^BEGIN:VCARD/i.test(t)) return { kind: "vcard", label: "Contact card (vCard)" };
  if (/^mailto:/i.test(t)) return { kind: "email", label: "Email" };
  if (/^tel:/i.test(t)) return { kind: "phone", label: "Phone number" };
  if (/^(SMSTO|sms):/i.test(t)) return { kind: "sms", label: "SMS" };
  if (/^https?:\/\//i.test(t)) return { kind: "url", label: "Website link" };
  return { kind: "text", label: "Plain text" };
}

/** Decode at a few scales: full-size photos often decode better downscaled. */
function decodeCanvas(source: HTMLCanvasElement): string | null {
  for (const maxDim of [1600, 1000, 640]) {
    const scale = Math.min(1, maxDim / Math.max(source.width, source.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) continue;
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "attemptBoth",
    });
    if (code?.data) return code.data;
  }
  return null;
}

function QrScannerPage() {
  useToolOpen("qr-code-scanner");
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [decoding, setDecoding] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isScanningRef = useRef(false);

  const stopCamera = useCallback(() => {
    isScanningRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const onDecoded = useCallback(
    (text: string, source: "camera" | "image") => {
      trackToolEvent("qr-code-scanner", "scan");
      setDecodedText(text);
      setScanError(null);
      stopCamera();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(40);
      }
      toast.success(source === "camera" ? "QR code decoded" : "QR code decoded from the image");
    },
    [stopCamera],
  );

  const scanLoop = useCallback(() => {
    if (!isScanningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      // Cap the frame size so decoding stays smooth on phones.
      const scale = Math.min(1, 960 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "attemptBoth",
        });
        if (code?.data) {
          onDecoded(code.data, "camera");
          return;
        }
      }
    }
    if (isScanningRef.current) {
      animFrameRef.current = requestAnimationFrame(scanLoop);
    }
  }, [onDecoded]);

  const startCamera = async () => {
    setScanError(null);
    setDecodedText(null);
    setCameraStarting(true);
    isScanningRef.current = true;

    try {
      if (typeof window !== "undefined" && !window.isSecureContext) {
        throw Object.assign(new Error("insecure"), { name: "InsecureContext" });
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw Object.assign(new Error("unsupported"), { name: "NotSupportedError" });
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name === "OverconstrainedError" || name === "NotFoundError") {
          // No rear camera (typical laptop): fall back to any camera.
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } else {
          throw err;
        }
      }

      if (!isScanningRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview could not start. Reload the page and try again.");
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      setCameraActive(true);
      setCameraStarting(false);
      animFrameRef.current = requestAnimationFrame(scanLoop);
    } catch (err) {
      const name = (err as { name?: string })?.name;
      const message =
        name === "NotAllowedError" || name === "PermissionDeniedError"
          ? "Camera permission was denied. Allow camera access in your browser settings, or upload an image instead."
          : name === "NotFoundError" || name === "DevicesNotFoundError"
            ? "No camera was found on this device. Upload a QR image instead."
            : name === "NotReadableError" || name === "TrackStartError"
              ? "The camera is busy in another app or tab. Close it there, then try again — or upload an image."
              : name === "InsecureContext"
                ? "Camera scanning needs a secure (https) page. Upload a QR image instead."
                : name === "NotSupportedError"
                  ? "This browser does not support camera access here. Upload a QR image instead."
                  : "The camera could not be started. Upload a QR image instead.";
      setScanError(message);
      stopCamera();
    }
  };

  const decodeImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        setScanError("That file is not an image. Choose a PNG, JPG or WEBP picture of a QR code.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setScanError("That image is over 15 MB. Choose a smaller screenshot or photo.");
        return;
      }
      setScanError(null);
      stopCamera();
      setDecoding(true);

      const reader = new FileReader();
      reader.onerror = () => {
        setDecoding(false);
        setScanError("The image file could not be read. Try a different file.");
      };
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => {
          setDecoding(false);
          setScanError("That image could not be opened for decoding. Try a PNG or JPG screenshot.");
        };
        img.onload = () => {
          setDecoding(false);
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            setScanError("Decoding is not available in this browser.");
            return;
          }
          ctx.drawImage(img, 0, 0);
          const text = decodeCanvas(canvas);
          if (text) {
            onDecoded(text, "image");
          } else {
            setDecodedText(null);
            setScanError(
              "No QR code was found in that image. Crop closer to the code, avoid glare and blur, and make sure the whole code including its white border is visible.",
            );
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    },
    [onDecoded, stopCamera],
  );

  // Paste a screenshot straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) =>
        f.type.startsWith("image/"),
      );
      if (file) decodeImageFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [decodeImageFile]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) decodeImageFile(file);
  };

  const copyResult = async () => {
    if (!decodedText) return;
    try {
      await navigator.clipboard.writeText(decodedText);
      setCopied(true);
      trackToolEvent("qr-code-scanner", "copy");
      toast.success("Decoded content copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed in this browser. Select the text and copy it manually.");
    }
  };

  const result = decodedText ? classify(decodedText) : null;
  const safeDecodedUrl = safeUrl(decodedText);
  const isUpi = result?.kind === "upi";
  const looksLikeUnsafeUrl = Boolean(
    decodedText &&
    !safeDecodedUrl &&
    /^(https?|javascript|data|vbscript|file|blob):/i.test(decodedText.trim()),
  );

  return (
    <div className={`min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased ${toolFont}`}>
      <ToolJsonLd toolId="qr-code-scanner" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Online QR Code Scanner"
          subtitle="Scan with your camera or an image. Decoding happens in your browser, and you see the content before opening anything."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) decodeImageFile(file);
              }}
              className={`${cardCls} transition ${isDragging ? "outline outline-4 outline-[#5738F5]/40" : ""}`}
            >
              <div className="mb-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {!cameraActive ? (
                  <Button
                    type="button"
                    onClick={startCamera}
                    disabled={cameraStarting}
                    className="min-h-14 gap-2 rounded-xl bg-[#5738F5] px-7 py-3.5 text-base font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Camera className="h-5 w-5" />
                    {cameraStarting ? "Starting camera…" : "Scan with camera"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-14 gap-2 rounded-xl bg-[#5738F5] px-7 py-3.5 text-base font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
                  >
                    Stop camera
                  </Button>
                )}

                <label
                  htmlFor="qr-upload-input"
                  className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#DDD6FE] bg-white px-6 py-3.5 text-sm font-extrabold text-[#4328D9] shadow-sm transition hover:bg-[#EEEAFE] focus-within:ring-4 focus-within:ring-[#5738F5]/35"
                >
                  <Upload className="h-4 w-4" />
                  {decoding ? "Decoding…" : "Upload QR image"}
                  <input
                    id="qr-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Kept mounted so the video element is ready when the camera starts. */}
              <div
                className={
                  cameraActive
                    ? "relative mx-auto mb-8 max-w-md overflow-hidden rounded-2xl border-4 border-[#5738F5] bg-black shadow-sm"
                    : "hidden"
                }
              >
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  aria-label="Camera preview for QR scanning"
                  className="aspect-[4/3] max-h-80 w-full object-cover sm:aspect-auto sm:h-80"
                />
                <canvas ref={canvasRef} className="hidden" />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-44 w-44 rounded-2xl border-2 border-dashed border-white/90 sm:h-52 sm:w-52" />
                </div>
                <div className="absolute bottom-3 left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded-xl bg-black/70 px-3.5 py-1.5 text-center text-xs font-bold leading-relaxed text-white">
                  Hold steady and fill the frame with the QR
                </div>
              </div>

              {scanError && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-sm font-medium leading-relaxed text-red-800"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>{scanError}</p>
                </div>
              )}

              {decodedText && result ? (
                <div aria-live="polite" className="rounded-2xl bg-[#EEEAFE] p-5 sm:p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-black uppercase tracking-widest text-[#4328D9]">
                      {result.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={copyResult}
                        className="min-h-11 gap-1.5 rounded-xl border-[#DDD6FE] bg-white px-4 font-extrabold text-[#4328D9] outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copied ? "Copied" : "Copy"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setDecodedText(null);
                          setScanError(null);
                        }}
                        className="min-h-11 gap-1.5 rounded-xl px-4 font-extrabold text-[#4B4566] outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Scan another
                      </Button>
                    </div>
                  </div>

                  {result.detail && (
                    <p className="mb-3 text-sm font-bold text-[#17142B]">{result.detail}</p>
                  )}

                  <div className="max-h-48 overflow-y-auto break-all rounded-2xl bg-white p-4 font-mono text-sm leading-relaxed text-[#17142B]">
                    {decodedText}
                  </div>

                  {safeDecodedUrl && !isUpi && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="flex items-center gap-2 text-xs font-medium text-[#4B4566]">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        Check the address above before opening it.
                      </p>
                      <Button
                        asChild
                        className="min-h-12 w-full justify-center gap-1.5 rounded-xl bg-[#5738F5] px-5 py-3 text-center font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 sm:w-auto"
                      >
                        <a href={safeDecodedUrl} target="_blank" rel="noopener noreferrer">
                          Open link in new tab
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  )}

                  {isUpi && safeDecodedUrl && (
                    <div className="mt-4 rounded-2xl bg-amber-50 p-4">
                      <p className="flex items-start gap-2 text-sm font-medium leading-relaxed text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        This QR asks for a UPI payment. Confirm the payee name and amount in your
                        payment app before entering your PIN. Never pay to “receive” money.
                      </p>
                      <Button
                        asChild
                        variant="outline"
                        className="mt-3 min-h-12 w-full justify-center rounded-xl border-amber-300 bg-white px-5 py-3 text-center font-extrabold text-amber-900 outline-none hover:bg-amber-100 focus-visible:ring-4 focus-visible:ring-amber-500/30 sm:w-auto"
                      >
                        <a href={safeDecodedUrl}>Open in payment app</a>
                      </Button>
                    </div>
                  )}

                  {looksLikeUnsafeUrl && (
                    <div className="mt-4 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        This content uses an unsafe or non-public link scheme, so it is shown as
                        text only and cannot be opened from here.
                      </span>
                    </div>
                  )}
                </div>
              ) : !cameraActive ? (
                <div
                  className={`rounded-2xl border-2 border-dashed px-4 py-12 text-center transition sm:py-14 ${
                    isDragging
                      ? "border-[#5738F5] bg-[#EEEAFE]"
                      : "border-[#DDD6FE] bg-[#EEEAFE]/50"
                  }`}
                >
                  <Scan className="mx-auto mb-3 h-11 w-11 text-[#5738F5]" />
                  <p className="text-base font-extrabold text-[#17142B]">
                    {isDragging ? "Drop the QR image to decode it" : "Ready when you are"}
                  </p>
                  <p className="mx-auto mt-1.5 flex max-w-md flex-wrap items-center justify-center gap-1.5 text-sm font-medium text-[#4B4566]">
                    Start the camera, drag an image here, or press
                    <span className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#4328D9] shadow-sm">
                      <ClipboardPaste className="h-3.5 w-3.5" /> Ctrl/Cmd + V
                    </span>
                    to paste a screenshot.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              <InfoCard title="Decoded on your device">
                Camera frames and uploaded images are processed by JavaScript in this tab. They are
                not sent to QRslice servers by this tool.
              </InfoCard>
              <InfoCard title="See it before you open it">
                The full payload is shown first — link, UPI payee and amount, WiFi network — so you
                can spot a swapped or suspicious code before acting on it.
              </InfoCard>
              <InfoCard title="More than links">
                Website URLs, WiFi joins, UPI payments, contact cards, email, phone, SMS and plain
                text are recognised and labelled.
              </InfoCard>
            </div>

            <div className={`mt-12 ${cardCls}`}>
              <h2 className="mb-4 text-xl font-black tracking-tight text-[#17142B]">
                QR scanner questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Are my uploaded pictures stored?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    No. This scanner decodes in your browser and does not upload the image or camera
                    feed. Closing the tab clears the result.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What if the browser blocks camera access?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Use the lock or camera icon in the address bar to allow access for this site,
                    make sure no other app is using the camera, or upload and paste an image
                    instead.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can it read a blurry or damaged QR?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Sometimes. Error correction can recover part of a damaged pattern, and this
                    scanner retries images at several sizes. If it fails, get closer, reduce glare,
                    and include the full white border around the code.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="qr-code-scanner" />
            <RelatedTools currentToolId="qr-code-scanner" />
            <QrSliceConversionCard toolContext="QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
