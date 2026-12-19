import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import jsQR from "jsqr";
import {
  Scan,
  Sparkles,
  Camera,
  Upload,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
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
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { safeUrl } from "@/lib/validation";

export const Route = createFileRoute("/tools/qr-code-scanner")({
  head: () => buildToolHead("qr-code-scanner"),
  component: QrScannerPage,
});

function QrScannerPage() {
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isScanningRef = useRef(false);

  // Stop camera helper
  const stopCamera = () => {
    isScanningRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Frame scanning loop
  const scanLoop = () => {
    if (!isScanningRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      if (video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "attemptBoth",
        });

        if (code && code.data) {
          setDecodedText(code.data);
          stopCamera();
          toast.success("QR code decoded successfully!");
          return;
        }
      }
    }

    if (isScanningRef.current) {
      animFrameRef.current = requestAnimationFrame(scanLoop);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setDecodedText(null);
    isScanningRef.current = true;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API is not supported in this browser environment.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });

      if (!isScanningRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
        setCameraActive(true);
        animFrameRef.current = requestAnimationFrame(scanLoop);
      } else {
        throw new Error("Camera preview element failed to initialize.");
      }
    } catch (err: any) {
      const msg =
        err.name === "NotAllowedError" || err.name === "PermissionDeniedError"
          ? "Camera permission was denied. Please allow camera access in your browser settings, or upload an image."
          : err.message || "Failed to initialize camera.";
      setCameraError(msg);
      stopCamera();
    }
  };

  // Shared image file decoder for both file input and drag-and-drop
  const decodeImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select or drop a valid image file (PNG, JPG, WEBP).");
      return;
    }

    setCameraError(null);
    stopCamera();

    const reader = new FileReader();
    reader.onerror = () => {
      toast.error("Failed to read the selected image file.");
    };
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => {
        toast.error("Could not load this image for QR decoding.");
      };
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "attemptBoth",
        });

        if (code && code.data) {
          setDecodedText(code.data);
          toast.success("QR code decoded from uploaded image!");
        } else {
          setDecodedText(null);
          toast.error(
            "Could not find a valid QR code in this image. Please ensure the QR is well-lit and unobstructed.",
          );
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Upload image scanning
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    decodeImageFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      decodeImageFile(file);
    }
  };

  const handleCopyResult = () => {
    if (!decodedText) return;
    navigator.clipboard.writeText(decodedText);
    setCopied(true);
    toast.success("Decoded result copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const safeDecodedUrl = safeUrl(decodedText);
  const looksLikeUnsafeUrl = Boolean(
    decodedText &&
    !safeDecodedUrl &&
    /^(https?|javascript|data|vbscript|file|blob):/i.test(decodedText.trim()),
  );

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="qr-code-scanner" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Scan className="h-3.5 w-3.5 text-primary" />
              Browser-Native Scanner • Zero Server Upload
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Online QR Code Scanner
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Scan QR codes through your webcam, phone camera, or upload an image file. We decode
              everything locally on your device for total privacy.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-4xl">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`overflow-hidden rounded-3xl border bg-card p-5 sm:p-6 md:p-8 shadow-sm transition-colors ${
                isDragging ? "border-primary bg-lavender/20" : "border-border"
              }`}
            >
              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
                {!cameraActive ? (
                  <Button
                    type="button"
                    onClick={startCamera}
                    className="gap-2 rounded-2xl py-6 px-6 font-bold shadow-md shadow-primary/20"
                  >
                    <Camera className="h-5 w-5" />
                    Scan with Camera
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={stopCamera}
                    className="gap-2 rounded-2xl py-6 px-6 font-bold"
                  >
                    Stop Camera
                  </Button>
                )}

                <label
                  htmlFor="qr-upload-input"
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border bg-pale px-6 py-3.5 text-sm font-bold text-foreground hover:bg-lavender/60 transition shadow-xs"
                >
                  <Upload className="h-4 w-4 text-primary" />
                  Upload QR Image
                  <input
                    id="qr-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Camera Viewport / Scanner Frame (kept mounted so videoRef is always ready) */}
              <div
                className={
                  cameraActive
                    ? "relative mx-auto mb-8 max-w-md overflow-hidden rounded-3xl border-2 border-primary bg-black shadow-xl"
                    : "hidden"
                }
              >
                <video ref={videoRef} muted playsInline className="h-72 w-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                {/* Aiming Reticle */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-48 w-48 rounded-2xl border-2 border-dashed border-white/80 shadow-2xl" />
                </div>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs text-white backdrop-blur-md whitespace-nowrap">
                  Point camera steadily at QR code
                </div>
              </div>

              {/* Error Message */}
              {cameraError && (
                <div className="mb-6 flex items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Camera Access Issue</p>
                    <p className="mt-0.5">{cameraError}</p>
                  </div>
                </div>
              )}

              {/* Decoded Result Presentation */}
              {decodedText ? (
                <div className="rounded-2xl border border-primary/30 bg-lavender/30 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Decoded QR Content
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleCopyResult}
                        className="gap-1.5 text-xs font-semibold"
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
                        onClick={() => setDecodedText(null)}
                        className="text-xs text-muted-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Clear
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4 font-mono text-sm break-all">
                    {decodedText}
                  </div>

                  {safeDecodedUrl && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>External URL detected. Inspect before opening:</span>
                      </div>
                      <Button asChild size="sm" className="gap-1.5 rounded-xl text-xs font-bold">
                        <a href={safeDecodedUrl} target="_blank" rel="noopener noreferrer">
                          Open Link in New Tab
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  )}

                  {looksLikeUnsafeUrl && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Unsafe or non-public URL scheme blocked from direct link opening for your
                        protection.
                      </span>
                    </div>
                  )}
                </div>
              ) : !cameraActive ? (
                <div
                  className={`rounded-2xl border border-dashed py-12 px-4 text-center transition-colors ${
                    isDragging ? "border-primary bg-lavender/30" : "border-border"
                  }`}
                >
                  <Scan className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-foreground">
                    {isDragging ? "Drop QR image to decode" : "Ready to scan"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Start your camera or drag and drop a QR image here to decode.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">100% Client-Side Privacy</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Images and camera feeds are decoded entirely on your device with JavaScript. Zero
                  images or video frames are sent to external servers.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Safe URL Inspection</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Unlike mobile camera apps that automatically navigate to untrusted sites, QRslice
                  reveals the full destination string first.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Multi-Format Decoding</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Instantly decodes website links, WiFi configurations, UPI payment addresses, vCard
                  contact cards, and plain text.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">QR Scanner Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Does this online scanner store the pictures I upload?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Never. Everything runs client-side in your local browser sandbox. Your images
                    and camera streams are never saved, stored, or uploaded.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    What if my browser blocks camera access?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Click the lock icon in your browser's address bar to grant camera permission, or
                    drag and drop any saved image into the "Upload QR Image" tab.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can this scanner read blurry or damaged QR codes?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes. As long as the three corner positioning markers are visible, standard error
                    correction algorithms can reconstruct and decode the payload.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="qr-code-scanner" />

            <QrSliceConversionCard toolContext="QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
