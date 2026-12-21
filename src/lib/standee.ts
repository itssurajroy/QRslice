// Shared printable standee / sticker engine, generalized from the Google
// Review standee canvas. One renderer serves menu, Google Review, UPI and
// every hosted page: headline band, business name, a large QR on a plain
// white card with an enforced quiet zone, and plan branding.
//
// Scannability rules baked in:
// * QR modules use a shared design preset (theme-mapped by default, or
//   opts.presetId), contrast-checked before rendering; unsafe contrast throws.
// * The QR image is generated with a 4-module quiet zone and placed on a
//   white card with extra padding. No decoration ever overlaps the QR.
// * All text is canvas fillText, so user text cannot inject markup.

import { checkColorContrast, qrPresetById, renderCompositeQrPng } from "./qr-engine";

export type StandeeTemplate =
  "table-tent" | "counter-stand" | "wall-sticker-square" | "wall-sticker-round";
export type StandeeTheme = "violet" | "neutral" | "warm";
export type StandeeSize = "a5" | "a6" | "tent" | "sticker-100" | "sticker-150";

export const STANDEE_TEMPLATES: { id: StandeeTemplate; label: string; sizes: StandeeSize[] }[] = [
  { id: "table-tent", label: "Table tent", sizes: ["tent", "a6"] },
  { id: "counter-stand", label: "Counter stand", sizes: ["a5", "a6"] },
  {
    id: "wall-sticker-square",
    label: "Wall sticker (square)",
    sizes: ["sticker-100", "sticker-150"],
  },
  {
    id: "wall-sticker-round",
    label: "Wall sticker (round)",
    sizes: ["sticker-100", "sticker-150"],
  },
];

export const STANDEE_SIZES: Record<
  StandeeSize,
  { label: string; widthMm: number; heightMm: number }
> = {
  a5: { label: "A5 · 148 × 210 mm", widthMm: 148, heightMm: 210 },
  a6: { label: "A6 · 105 × 148 mm", widthMm: 105, heightMm: 148 },
  tent: { label: "Table tent · 100 × 150 mm", widthMm: 100, heightMm: 150 },
  "sticker-100": { label: "Sticker · 100 × 100 mm", widthMm: 100, heightMm: 100 },
  "sticker-150": { label: "Sticker · 150 × 150 mm", widthMm: 150, heightMm: 150 },
};

interface ThemeTokens {
  bandFrom: string;
  bandTo: string;
  bandEyebrow: string;
  background: string;
  ink: string;
  muted: string;
  accent: string;
}

export const STANDEE_THEMES: Record<StandeeTheme, ThemeTokens> = {
  violet: {
    bandFrom: "#4328D9",
    bandTo: "#5738F5",
    bandEyebrow: "#DDD3FF",
    background: "#F4F1FF",
    ink: "#17142B",
    muted: "#4B4566",
    accent: "#5738F5",
  },
  neutral: {
    bandFrom: "#17142B",
    bandTo: "#2E2A4A",
    bandEyebrow: "#C9C4E4",
    background: "#FAFAF8",
    ink: "#17142B",
    muted: "#52525B",
    accent: "#17142B",
  },
  warm: {
    bandFrom: "#9A3412",
    bandTo: "#C2410C",
    bandEyebrow: "#FED7AA",
    background: "#FFF7ED",
    ink: "#2B1A12",
    muted: "#6B4A3A",
    accent: "#C2410C",
  },
};

export interface StandeeOptions {
  payload: string;
  headline: string;
  eyebrow?: string;
  businessName?: string;
  subline?: string;
  template: StandeeTemplate;
  theme: StandeeTheme;
  size: StandeeSize;
  /** Free exports carry "Made with QRslice"; Pro/Business remove it. */
  showBranding: boolean;
  /** Export resolution. Free 150, Pro/Business 300, preview 96. */
  dpi: number;
  cropMarks?: boolean;
  /** Shared QR design preset id. Defaults to a theme-mapped free preset. */
  presetId?: string;
}

const THEME_PRESETS: Record<StandeeTheme, string> = {
  violet: "violet-soft",
  neutral: "ink-classic",
  warm: "warm-clay",
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  startPx: number,
  maxWidth: number,
): number {
  let px = startPx;
  while (px > 10) {
    ctx.font = `${weight} ${px}px "Plus Jakarta Sans", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= Math.max(1, Math.round(startPx * 0.04));
  }
  return px;
}

export async function renderStandeePng(opts: StandeeOptions): Promise<string> {
  const preset = qrPresetById(opts.presetId ?? THEME_PRESETS[opts.theme]);
  const contrast = checkColorContrast(preset.darkColor, preset.lightColor);
  const gradientContrast = preset.gradientTo
    ? checkColorContrast(preset.gradientTo, preset.lightColor)
    : null;
  if (gradientContrast && !gradientContrast.isSafe) {
    throw new Error(gradientContrast.warning ?? "QR contrast is too low to print.");
  }
  if (!contrast.isSafe) {
    throw new Error(contrast.warning ?? "QR contrast is too low to print safely.");
  }
  const size = STANDEE_SIZES[opts.size];
  const pxPerMm = opts.dpi / 25.4;
  const trimW = Math.round(size.widthMm * pxPerMm);
  const trimH = Math.round(size.heightMm * pxPerMm);
  // Crop marks live in a margin outside the trim area.
  const markMargin = opts.cropMarks ? Math.round(7 * pxPerMm) : 0;
  const width = trimW + markMargin * 2;
  const height = trimH + markMargin * 2;
  const theme = STANDEE_THEMES[opts.theme];
  const round = opts.template === "wall-sticker-round";
  const sticker = opts.template.startsWith("wall-sticker");

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  if (opts.cropMarks) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#17142B";
    ctx.lineWidth = Math.max(1, Math.round(pxPerMm * 0.25));
    const len = Math.round(5 * pxPerMm);
    const gap = Math.round(2 * pxPerMm);
    const corners: [number, number, number, number][] = [
      [markMargin, markMargin, -1, -1],
      [markMargin + trimW, markMargin, 1, -1],
      [markMargin, markMargin + trimH, -1, 1],
      [markMargin + trimW, markMargin + trimH, 1, 1],
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + dx * gap, y);
      ctx.lineTo(x + dx * (gap + len), y);
      ctx.moveTo(x, y + dy * gap);
      ctx.lineTo(x, y + dy * (gap + len));
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(markMargin, markMargin);
  if (round) {
    ctx.beginPath();
    ctx.arc(trimW / 2, trimH / 2, Math.min(trimW, trimH) / 2, 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, trimW, trimH);

  const pad = Math.round(trimW * (sticker ? 0.09 : 0.08));
  const bandH = Math.round(trimH * (sticker ? 0.24 : 0.2));
  const gradient = ctx.createLinearGradient(0, 0, trimW, bandH);
  gradient.addColorStop(0, theme.bandFrom);
  gradient.addColorStop(1, theme.bandTo);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, trimW, bandH);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const eyebrow = (opts.eyebrow ?? "").trim().slice(0, 40);
  const headline = opts.headline.trim().slice(0, 48) || "Scan me";
  if (eyebrow) {
    ctx.fillStyle = theme.bandEyebrow;
    const px = fitFont(ctx, eyebrow.toUpperCase(), 800, trimW * 0.042, trimW - pad * 2);
    ctx.font = `800 ${px}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(eyebrow.toUpperCase(), trimW / 2, bandH * 0.3, trimW - pad * 2);
  }
  ctx.fillStyle = "#FFFFFF";
  const headlinePx = fitFont(ctx, headline, 900, trimW * 0.088, trimW - pad * 1.6);
  ctx.font = `900 ${headlinePx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(headline, trimW / 2, bandH * (eyebrow ? 0.68 : 0.52), trimW - pad * 1.6);

  // QR card: white, padded, nothing drawn over it. The QR image itself
  // carries a 4-module quiet zone (renderer-enforced margin).
  const brandingH = opts.showBranding ? Math.round(trimH * 0.045) : 0;
  const nameH = opts.businessName ? Math.round(trimH * 0.075) : 0;
  const subH = Math.round(trimH * 0.055);
  const cardTop = bandH + Math.round(trimH * 0.035);
  const cardBottom = trimH - pad * 0.7 - brandingH - nameH - subH;
  const cardSize = Math.min(trimW - pad * 2, cardBottom - cardTop);
  const cardX = (trimW - cardSize) / 2;
  const cardY = cardTop + Math.max(0, (cardBottom - cardTop - cardSize) / 2);
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, cardX, cardY, cardSize, cardSize, Math.round(cardSize * 0.045));
  ctx.fill();
  ctx.strokeStyle = "rgba(23,20,43,0.12)";
  ctx.lineWidth = Math.max(1, Math.round(pxPerMm * 0.3));
  ctx.stroke();

  const qrPx = Math.round(cardSize * 0.92);
  const qrUrl = await renderCompositeQrPng({
    payload: opts.payload,
    width: Math.max(512, qrPx),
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
  const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = qrUrl;
  });
  if (!qrImg) throw new Error("QR code could not be generated.");
  const qrX = cardX + (cardSize - qrPx) / 2;
  const qrY = cardY + (cardSize - qrPx) / 2;
  ctx.drawImage(qrImg, qrX, qrY, qrPx, qrPx);

  let cursorY = cardY + cardSize + Math.round(trimH * 0.02);
  if (opts.businessName) {
    const name = opts.businessName.trim().slice(0, 60);
    ctx.fillStyle = theme.ink;
    const px = fitFont(ctx, name, 800, trimW * 0.058, trimW - pad * 2);
    ctx.font = `800 ${px}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(name, trimW / 2, cursorY + nameH / 2, trimW - pad * 2);
    cursorY += nameH;
  }
  const subline = (opts.subline ?? "Point your camera at the code").slice(0, 70);
  ctx.fillStyle = theme.muted;
  const subPx = fitFont(ctx, subline, 600, trimW * 0.04, trimW - pad * 2);
  ctx.font = `600 ${subPx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(subline, trimW / 2, cursorY + subH / 2, trimW - pad * 2);
  cursorY += subH;

  if (opts.showBranding) {
    ctx.fillStyle = theme.muted;
    ctx.font = `700 ${Math.round(trimW * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("Made with QRslice", trimW / 2, trimH - brandingH / 2 - pad * 0.25);
  }

  // Table tent fold guidance: a dashed line near the top edge of the
  // front panel showing where the tent folds over its stand.
  if (opts.template === "table-tent") {
    ctx.strokeStyle = "rgba(23,20,43,0.35)";
    ctx.lineWidth = Math.max(1, Math.round(pxPerMm * 0.25));
    ctx.setLineDash([Math.round(pxPerMm * 2), Math.round(pxPerMm * 1.5)]);
    ctx.beginPath();
    ctx.moveTo(pad * 0.5, Math.round(6 * pxPerMm));
    ctx.lineTo(trimW - pad * 0.5, Math.round(6 * pxPerMm));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  return canvas.toDataURL("image/png");
}

/** Print the rendered PNG at its true physical size via a print iframe. */
export function printStandee(dataUrl: string, size: StandeeSize, cropMarks: boolean) {
  const { widthMm, heightMm } = STANDEE_SIZES[size];
  const extra = cropMarks ? 14 : 0;
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return false;
  }
  doc.open();
  doc.write(
    `<!doctype html><html><head><title>QRslice standee</title><style>` +
      `@page { size: ${widthMm + extra}mm ${heightMm + extra}mm; margin: 0; }` +
      `html,body{margin:0;padding:0}img{display:block;width:${widthMm + extra}mm;height:${heightMm + extra}mm}` +
      `</style></head><body><img src="${dataUrl}" alt="" /></body></html>`,
  );
  doc.close();
  const win = iframe.contentWindow;
  if (!win) {
    iframe.remove();
    return false;
  }
  const cleanup = () => setTimeout(() => iframe.remove(), 1000);
  win.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    win.focus();
    win.print();
    cleanup();
  }, 250);
  return true;
}
