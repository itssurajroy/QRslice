import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Crown, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import {
  ToolHero,
  copyText,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
} from "@/components/tools/QrToolKit";
import {
  downloadFile,
  qrPresetById,
  renderCompositeQrPng,
  QR_DESIGN_PRESETS,
  type QrDesignPreset,
} from "@/lib/qr-engine";
import { validateQrUrlInput } from "@/lib/validation";

export const Route = createFileRoute("/tools/qr-poster-maker")({
  head: () => buildToolHead("qr-poster-maker"),
  component: QrPosterMakerPage,
});

const TOOL_SLUG = "qr-poster-maker" as const;

// A5 portrait ratio (148 x 210 mm). Free exports at 1240px wide, Pro at
// 1748px wide (about 300 dpi at A5) with the premium frames unlocked.
const FREE_POSTER_WIDTH = 1240;
const PRO_POSTER_WIDTH = 1748;
const POSTER_RATIO = 210 / 148;

interface PosterFrame {
  id: string;
  name: string;
  pro: boolean;
  swatch: string;
  background: string;
  backgroundEnd?: string;
  headline: string;
  subtext: string;
  accent: string;
  ctaBackground: string;
  ctaText: string;
  border?: string;
  dark: boolean;
}

const FRAMES: PosterFrame[] = [
  {
    id: "clean-violet",
    name: "Clean Violet",
    pro: false,
    swatch: "linear-gradient(135deg,#FFFFFF 55%,#5738F5 55%)",
    background: "#FFFFFF",
    headline: "#17142B",
    subtext: "#4B4566",
    accent: "#5738F5",
    ctaBackground: "#5738F5",
    ctaText: "#FFFFFF",
    dark: false,
  },
  {
    id: "lavender-soft",
    name: "Lavender Soft",
    pro: false,
    swatch: "linear-gradient(135deg,#EEEAFE 55%,#4328D9 55%)",
    background: "#EEEAFE",
    headline: "#17142B",
    subtext: "#4B4566",
    accent: "#4328D9",
    ctaBackground: "#4328D9",
    ctaText: "#FFFFFF",
    dark: false,
  },
  {
    id: "ink-minimal",
    name: "Ink Minimal",
    pro: false,
    swatch: "linear-gradient(135deg,#FFFFFF 55%,#17142B 55%)",
    background: "#FFFFFF",
    headline: "#17142B",
    subtext: "#4B4566",
    accent: "#17142B",
    ctaBackground: "#17142B",
    ctaText: "#FFFFFF",
    border: "#17142B",
    dark: false,
  },
  {
    id: "gradient-hero",
    name: "Gradient Hero",
    pro: true,
    swatch: "linear-gradient(135deg,#4328D9,#7C5CFC)",
    background: "#4328D9",
    backgroundEnd: "#7C5CFC",
    headline: "#FFFFFF",
    subtext: "#EEEAFE",
    accent: "#FFFFFF",
    ctaBackground: "#FFFFFF",
    ctaText: "#4328D9",
    dark: true,
  },
  {
    id: "dark-stage",
    name: "Dark Stage",
    pro: true,
    swatch: "linear-gradient(135deg,#17142B 60%,#5738F5 60%)",
    background: "#17142B",
    headline: "#FFFFFF",
    subtext: "#C9BFFB",
    accent: "#5738F5",
    ctaBackground: "#5738F5",
    ctaText: "#FFFFFF",
    dark: true,
  },
  {
    id: "bold-border",
    name: "Bold Border",
    pro: true,
    swatch: "linear-gradient(135deg,#FFFFFF 45%,#4328D9 45%,#4328D9 60%,#FFFFFF 60%)",
    background: "#FFFFFF",
    headline: "#4328D9",
    subtext: "#4B4566",
    accent: "#4328D9",
    ctaBackground: "#17142B",
    ctaText: "#FFFFFF",
    border: "#4328D9",
    dark: false,
  },
];

/** Strip control characters; canvas fillText itself never interprets markup. */
function cleanText(value: string): string {
  return (
    value
      // eslint-disable-next-line no-control-regex -- intentional: strip control characters from poster text
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines) {
    // Mark truncation honestly with an ellipsis on the last visible line.
    const joined = lines.join(" ");
    if (joined.length < text.length) {
      let last = lines[maxLines - 1]!;
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface PosterContent {
  headline: string;
  subtext: string;
  cta: string;
  url: string;
}

async function drawPoster(
  frame: PosterFrame,
  content: PosterContent,
  width: number,
  watermark: boolean,
  preset: QrDesignPreset,
): Promise<HTMLCanvasElement> {
  const height = Math.round(width * POSTER_RATIO);
  const s = width / FREE_POSTER_WIDTH;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  // Background (solid or diagonal gradient for the hero frame).
  if (frame.backgroundEnd) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, frame.background);
    gradient.addColorStop(1, frame.backgroundEnd);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = frame.background;
  }
  ctx.fillRect(0, 0, width, height);

  // Decorative corner circles, kept clear of the QR quiet zone.
  ctx.fillStyle = frame.dark ? "rgba(255,255,255,0.10)" : "rgba(87,56,245,0.08)";
  ctx.beginPath();
  ctx.arc(width - 40 * s, 60 * s, 240 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30 * s, height - 90 * s, 200 * s, 0, Math.PI * 2);
  ctx.fill();

  if (frame.border) {
    ctx.strokeStyle = frame.border;
    ctx.lineWidth = (frame.id === "bold-border" ? 26 : 8) * s;
    const inset = (frame.id === "bold-border" ? 42 : 36) * s;
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  }

  const margin = 120 * s;
  const textWidth = width - margin * 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Accent rule above the headline.
  ctx.fillStyle = frame.accent;
  const ruleW = 120 * s;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect((width - ruleW) / 2, 150 * s, ruleW, 14 * s, 7 * s);
  } else {
    ctx.rect((width - ruleW) / 2, 150 * s, ruleW, 14 * s);
  }
  ctx.fill();

  // Headline: shrink until it fits three lines.
  const headline = cleanText(content.headline);
  let headlineSize = 96 * s;
  let headlineLines: string[] = [];
  for (const size of [96, 84, 72, 62]) {
    headlineSize = size * s;
    ctx.font = `900 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
    headlineLines = wrapText(ctx, headline, textWidth, 3);
    if (headlineLines.join(" ").length >= headline.length) break;
  }
  ctx.fillStyle = frame.headline;
  ctx.font = `900 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
  const headlineTop = 300 * s;
  const lineHeight = headlineSize * 1.14;
  headlineLines.forEach((line, i) => {
    ctx.fillText(line, width / 2, headlineTop + i * lineHeight, textWidth);
  });
  const afterHeadline = headlineTop + headlineLines.length * lineHeight;

  // Subtext, up to three lines.
  const subtext = cleanText(content.subtext);
  let afterSubtext = afterHeadline + 30 * s;
  if (subtext) {
    ctx.fillStyle = frame.subtext;
    ctx.font = `600 ${44 * s}px "Plus Jakarta Sans", sans-serif`;
    const subLines = wrapText(ctx, subtext, textWidth, 3);
    subLines.forEach((line, i) => {
      ctx.fillText(line, width / 2, afterHeadline + 56 * s + i * 58 * s, textWidth);
    });
    afterSubtext = afterHeadline + 56 * s + subLines.length * 58 * s;
  }

  // QR card: white rounded square so the code keeps its quiet zone on
  // every frame, including the dark ones.
  const cardSize = 660 * s;
  const cardX = (width - cardSize) / 2;
  const cardY = Math.max(afterSubtext + 50 * s, 820 * s);
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(23,20,43,0.22)";
  ctx.shadowBlur = 48 * s;
  ctx.shadowOffsetY = 18 * s;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(cardX, cardY, cardSize, cardSize, 56 * s);
  else ctx.rect(cardX, cardY, cardSize, cardSize);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const qrUrl = await renderCompositeQrPng({
    payload: content.url,
    width: 900,
    margin: 4,
    darkColor: preset.darkColor,
    lightColor: preset.lightColor,
    gradientTo: preset.gradientTo,
    moduleStyle: preset.moduleStyle,
    eyeStyle: preset.eyeStyle,
    backgroundShape: preset.backgroundShape,
    shapeTint: preset.shapeTint,
    frameStyle: "none",
    frameLabel: null,
    errorCorrectionLevel: "M",
  });
  const qrImg = await loadImage(qrUrl);
  if (!qrImg) throw new Error("Could not render the QR code for this poster.");
  const qrSize = cardSize - 90 * s;
  ctx.drawImage(qrImg, cardX + 45 * s, cardY + 45 * s, qrSize, qrSize);

  // Call-to-action pill below the QR card.
  const cta = cleanText(content.cta) || "Scan to open";
  ctx.font = `800 ${42 * s}px "Plus Jakarta Sans", sans-serif`;
  const ctaTextWidth = Math.min(ctx.measureText(cta).width, textWidth - 120 * s);
  const pillW = ctaTextWidth + 110 * s;
  const pillH = 96 * s;
  const pillX = (width - pillW) / 2;
  const pillY = cardY + cardSize + 64 * s;
  ctx.fillStyle = frame.ctaBackground;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
  else ctx.rect(pillX, pillY, pillW, pillH);
  ctx.fill();
  ctx.fillStyle = frame.ctaText;
  ctx.fillText(cta, width / 2, pillY + pillH / 2 + 2 * s, pillW - 70 * s);

  if (watermark) {
    ctx.fillStyle = frame.dark ? "rgba(255,255,255,0.75)" : "#6B6584";
    ctx.font = `700 ${34 * s}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("Made with QRslice", width / 2, height - 84 * s);
  }

  return canvas;
}

function QrPosterMakerPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [headline, setHeadline] = useState("Scan for today's menu");
  const [subtext, setSubtext] = useState(
    "Fresh specials, prices, and opening hours — no app needed.",
  );
  const [cta, setCta] = useState("Scan to open");
  const [urlInput, setUrlInput] = useState("");
  const [frameId, setFrameId] = useState(FRAMES[0]!.id);
  const [presetId, setPresetId] = useState("violet-soft");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validation = validateQrUrlInput(urlInput);
  const verifiedUrl = validation.ok ? validation.url : null;
  const headlineError = headline.trim() ? null : "Add a headline for your poster.";
  const urlError = urlInput.trim() && !validation.ok ? validation.error : null;
  const valid = Boolean(verifiedUrl) && !headlineError;

  // Default-deny: a premium frame selected before sign-out (or while the
  // plan is still loading) falls back to the first free frame.
  const selectedFrame = FRAMES.find((f) => f.id === frameId) ?? FRAMES[0]!;
  const frame = selectedFrame.pro && !isPro ? FRAMES[0]! : selectedFrame;
  const selectedPreset = qrPresetById(presetId);
  // Default-deny: a Pro preset selected before sign-out falls back to Free.
  const preset = selectedPreset.pro && !isPro ? qrPresetById("violet-soft") : selectedPreset;
  const exportWidth = isPro ? PRO_POSTER_WIDTH : FREE_POSTER_WIDTH;

  const content: PosterContent = {
    headline,
    subtext,
    cta,
    url: verifiedUrl ?? "",
  };
  const contentKey = JSON.stringify([content, frame.id, preset.id, isPro]);

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, verifiedUrl]);

  useEffect(() => {
    let alive = true;
    if (!valid) {
      setPreviewUrl(null);
      return;
    }
    const timer = setTimeout(() => {
      drawPoster(frame, content, 620, !isPro, preset)
        .then((canvas) => {
          if (alive) setPreviewUrl(canvas.toDataURL("image/png"));
        })
        .catch(() => {
          if (alive) setPreviewUrl(null);
        });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // contentKey captures every input that changes the poster.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentKey, valid]);

  const handleDownload = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const canvas = await drawPoster(frame, content, exportWidth, !isPro, preset);
      downloadFile("qrslice-qr-poster.png", canvas.toDataURL("image/png"), "image/png");
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success(
        `Poster downloaded (${exportWidth}×${Math.round(exportWidth * POSTER_RATIO)}px, A5 ratio).`,
      );
    } catch {
      toast.error("Poster download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyImage = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const canvas = await drawPoster(frame, content, exportWidth, !isPro, preset);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob || typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        toast.error("Copying images is not supported in this browser. Download the PNG instead.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      trackToolEvent(TOOL_SLUG, "copy");
      toast.success("Poster image copied to clipboard.");
    } catch {
      toast.error("Copy failed. Download the PNG instead.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!verifiedUrl) return;
    if (await copyText(verifiedUrl, "Poster link copied.")) {
      trackToolEvent(TOOL_SLUG, "copy");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId={TOOL_SLUG} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="QR Poster Maker"
          subtitle="Design a print-ready A5 poster around your QR code and download it as a PNG."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="poster-headline" className={labelCls}>
                    Headline
                  </label>
                  <Input
                    id="poster-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Scan for today's menu"
                    maxLength={60}
                    aria-invalid={Boolean(headlineError)}
                    aria-describedby={headlineError ? "poster-headline-error" : undefined}
                    className={`${pillInputCls} mt-2`}
                  />
                  {headlineError && (
                    <p id="poster-headline-error" role="alert" className={errorCls}>
                      {headlineError}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="poster-subtext" className={labelCls}>
                    Subtext <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Textarea
                    id="poster-subtext"
                    value={subtext}
                    onChange={(e) => setSubtext(e.target.value)}
                    placeholder="One or two short lines under the headline"
                    rows={2}
                    maxLength={140}
                    className="mt-2 min-h-20 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="poster-url" className={labelCls}>
                      Link the QR opens
                    </label>
                    <Input
                      id="poster-url"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://yourwebsite.com/menu"
                      maxLength={2048}
                      aria-invalid={Boolean(urlError)}
                      aria-describedby={urlError ? "poster-url-error" : "poster-url-hint"}
                      className={`${pillInputCls} mt-2`}
                    />
                    {urlError ? (
                      <p id="poster-url-error" role="alert" className={errorCls}>
                        {urlError}
                      </p>
                    ) : (
                      <p id="poster-url-hint" className={hintCls}>
                        The QR encodes this exact link, with no redirect.
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="poster-cta" className={labelCls}>
                      Button text on poster
                    </label>
                    <Input
                      id="poster-cta"
                      type="text"
                      value={cta}
                      onChange={(e) => setCta(e.target.value)}
                      placeholder="Scan to open"
                      maxLength={32}
                      className={`${pillInputCls} mt-2`}
                    />
                  </div>
                </div>

                <fieldset>
                  <legend className={labelCls}>Poster frame</legend>
                  <p className={hintCls}>
                    Three frames are free. Gradient Hero, Dark Stage, and Bold Border come with Pro,
                    along with a higher-resolution export and no caption.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {FRAMES.map((option) => {
                      const locked = option.pro && !isPro;
                      const active = frame.id === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          aria-disabled={locked}
                          aria-label={
                            locked ? `${option.name} frame, Pro only` : `${option.name} frame`
                          }
                          onClick={() => {
                            if (locked) {
                              toast.error(
                                `${option.name} is a Pro frame. Upgrade to unlock it and remove the caption.`,
                              );
                              return;
                            }
                            setFrameId(option.id);
                          }}
                          className={`flex min-h-11 flex-col items-start gap-2 rounded-2xl border p-3 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            active
                              ? "border-[#5738F5] bg-[#EEEAFE] ring-2 ring-[#5738F5]/25"
                              : "border-[#DDD6FE] bg-white hover:bg-[#EEEAFE]/60"
                          } ${locked ? "opacity-70" : ""}`}
                        >
                          <span
                            aria-hidden
                            className="h-10 w-full rounded-2xl border border-black/5"
                            style={{ background: option.swatch }}
                          />
                          <span className="flex w-full items-center justify-between gap-1 text-xs font-extrabold text-[#17142B]">
                            {option.name}
                            {option.pro &&
                              (locked ? (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-[#5738F5]" aria-hidden />
                              ) : (
                                <Crown
                                  className="h-3.5 w-3.5 shrink-0 text-[#5738F5]"
                                  aria-hidden
                                />
                              ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!isPro && (
                    <p className="mt-3 text-xs font-medium leading-relaxed text-[#4B4566]">
                      Free posters export at {FREE_POSTER_WIDTH}px wide with a small &ldquo;Made
                      with QRslice&rdquo; caption.{" "}
                      <a
                        href="/pricing"
                        className="rounded-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      >
                        See Pro pricing
                      </a>
                    </p>
                  )}
                </fieldset>

                <fieldset>
                  <legend className={labelCls}>QR design</legend>
                  <p className={hintCls}>
                    Four designs are Free. Pro unlocks every preset, including gradient and heart
                    backdrop designs.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {QR_DESIGN_PRESETS.map((option) => {
                      const locked = option.pro && !isPro;
                      const active = preset.id === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${option.name} QR design${locked ? ", Pro only" : ""}`}
                          onClick={() => {
                            if (locked) {
                              toast.info(`${option.name} is a Pro design.`);
                              return;
                            }
                            setPresetId(option.id);
                          }}
                          className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            active
                              ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] ring-2 ring-[#5738F5]/25"
                              : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                          } ${locked ? "opacity-70" : ""}`}
                        >
                          <span
                            aria-hidden
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{
                              background: option.gradientTo
                                ? `linear-gradient(135deg, ${option.darkColor}, ${option.gradientTo})`
                                : option.darkColor,
                            }}
                          />
                          {option.name}
                          {locked && <Lock className="h-3 w-3 text-[#5738F5]" aria-hidden />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 shadow-sm sm:p-7">
                  <div className="mb-4 text-center">
                    <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#5738F5]">
                      Live preview
                    </span>
                    <h2 className="text-lg font-black text-[#17142B]">Your poster</h2>
                  </div>
                  <div
                    aria-live="polite"
                    className="mx-auto flex aspect-[148/210] w-full max-w-72 items-center justify-center overflow-hidden rounded-2xl bg-[#EEEAFE]/50"
                  >
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={`Poster preview: ${cleanText(headline)}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <p className="px-6 text-center text-sm font-semibold text-[#6B6584]">
                        Add a headline and a valid link and your poster will appear here.
                      </p>
                    )}
                  </div>
                  <p className="mt-3 text-center text-xs font-semibold text-[#6B6584]">
                    {isPro
                      ? `Pro export: ${PRO_POSTER_WIDTH}px wide, A5 ratio, no QRslice caption.`
                      : `Free export: ${FREE_POSTER_WIDTH}px wide, A5 ratio, with a small caption.`}
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <Button
                      type="button"
                      onClick={() => void handleDownload()}
                      disabled={!valid || busy || !previewUrl}
                      aria-busy={busy}
                      className="h-14 w-full gap-2 rounded-xl bg-[#5738F5] text-base font-extrabold text-white shadow-sm hover:bg-[#4328D9] disabled:opacity-50"
                    >
                      <Download className="h-5 w-5" />
                      {busy ? "Preparing…" : "Download poster PNG"}
                    </Button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleCopyImage()}
                        disabled={!valid || busy || !previewUrl}
                        aria-busy={busy}
                        className="h-12 gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                      >
                        <Copy className="h-4 w-4" /> Copy image
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleCopyLink()}
                        disabled={!verifiedUrl}
                        className="h-12 gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                      >
                        <Copy className="h-4 w-4" /> Copy link
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Counter and window ready",
                  body: "A5 ratio prints cleanly on standard paper and scales up for A4. Keep the white margin around the QR when you trim.",
                },
                {
                  title: "Menus, reviews, and Wi-Fi pages",
                  body: "Point the poster at a menu, a review page, or your link-in-bio page and update that page without reprinting.",
                },
                {
                  title: "Scannable by design",
                  body: "The code always sits on a white card with its quiet zone intact, even on the dark Pro frames.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-black text-[#17142B]">{card.title}</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What size is the poster download?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Posters use the A5 portrait ratio (148 × 210 mm). Free exports are 1240px wide
                    with a small caption; Pro exports are 1748px wide — about 300 dpi at A5 — with
                    premium frames and no caption.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Which frames are free?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Clean Violet, Lavender Soft, and Ink Minimal are free. Gradient Hero, Dark
                    Stage, and Bold Border are Pro frames.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change the link after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The printed QR encodes the link directly, so it cannot be edited. Point it at a
                    page you control — such as your QRslice link-in-bio page — and you can update
                    where visitors land without reprinting.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free poster say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free posters carry a small caption at the bottom. Pro and Business plans remove
                    it and unlock the premium frames and higher-resolution export.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="qr-poster-maker" />
            <RelatedTools currentToolId={TOOL_SLUG} />
            <QrSliceConversionCard toolContext="QR poster" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
