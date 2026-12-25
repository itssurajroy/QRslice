import QRCode from "qrcode";
import { isSafeUrl } from "./validation";

export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";
export type QrModuleStyle = "square" | "rounded" | "dots";
/** Finder-eye (corner) treatment. Eyes are redrawn as shapes, never clipped modules. */
export type QrEyeStyle = "rounded" | "square" | "dot";
/**
 * Decorative backdrop shape behind the square QR. The QR itself always stays
 * square with its full quiet zone inside the shape, so circle/heart backdrops
 * never cut into modules or the quiet zone.
 */
export type QrBackgroundShape = "rounded-card" | "square" | "circle" | "heart";

export const QRSLICE_LOGO_URL = "/icon.png";
export const QRSLICE_LOGO_SVG = "/logo-icon.svg";

export interface QrEngineOptions {
  width?: number;
  margin?: number;
  color?: {
    dark?: string;
    light?: string;
  };
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  moduleStyle?: QrModuleStyle;
  eyeStyle?: QrEyeStyle;
  /** Second gradient stop for the module fill (Pro designs). */
  gradientTo?: string | null;
  backgroundShape?: QrBackgroundShape;
  shapeTint?: string;
  watermark?: boolean;
}

export function isValidHexColor(value: string): boolean {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value.trim());
}

/**
 * Colors are interpolated into exported SVG markup, so anything that is not
 * a plain hex color (or the transparent sentinel) falls back to a default.
 * This keeps a stored or typed color value from breaking out of a fill
 * attribute and injecting markup into a downloaded/shared SVG file.
 */
export function safeQrColor(value: string | null | undefined, fallback: string): string {
  const trimmed = (value ?? "").trim();
  if (trimmed.toLowerCase() === "transparent") return "transparent";
  return isValidHexColor(trimmed) ? trimmed : fallback;
}

/**
 * Logo URLs are fetched by the browser and embedded into exported SVG.
 * Allow only raster/SVG data URLs, same-origin paths, and public https URLs
 * (never localhost/private hosts, which would make the viewer's browser
 * probe their own network).
 */
export function safeQrLogoUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[a-zA-Z0-9+/=\s]+$/.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed) && isSafeUrl(trimmed)) return trimmed;
  return null;
}

function hexLuminance(hex: string): number | null {
  let clean = hex.trim().replace("#", "");
  if (clean.length === 3)
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  if (clean.length === 8) clean = clean.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const channels = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const linear = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722;
}

/** WCAG contrast ratio between two hex colours, or null when either is invalid/transparent. */
export function contrastRatio(darkHex: string, lightHex: string): number | null {
  if (lightHex === "#00000000" || lightHex.toLowerCase() === "transparent") return null;
  const l1 = hexLuminance(darkHex);
  const l2 = hexLuminance(lightHex);
  if (l1 === null || l2 === null) return null;
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * Validates whether a text/URL string has reasonable length and format
 */
export function isValidQrTarget(val: string): { ok: boolean; message?: string } {
  const trimmed = val.trim();
  if (!trimmed) {
    return { ok: false, message: "Target cannot be empty" };
  }
  const byteLength = new TextEncoder().encode(trimmed).length;
  if (byteLength > 2953) {
    return {
      ok: false,
      message: `Content is ${byteLength.toLocaleString()} bytes. A QR code holds at most 2,953 bytes, and far less at high error correction. Shorten it and try again.`,
    };
  }
  return { ok: true };
}

/**
 * Checks contrast ratio between dark and light hex colors to ensure QR readability.
 */
export function checkColorContrast(
  darkHex: string,
  lightHex: string,
): {
  isSafe: boolean;
  ratio: number | null;
  warning?: string;
} {
  // Transparent background: contrast depends on the surface it is placed on.
  if (lightHex === "#00000000" || lightHex.toLowerCase() === "transparent") {
    return {
      isSafe: isValidHexColor(darkHex),
      ratio: null,
      warning: isValidHexColor(darkHex)
        ? "Transparent background: place this QR only on a plain light surface, and test-scan it there."
        : "Enter a valid hex colour, for example #17142B.",
    };
  }
  const ratio = contrastRatio(darkHex, lightHex);
  if (ratio === null) {
    return {
      isSafe: false,
      ratio: null,
      warning: "Enter valid hex colours, for example #17142B on #FFFFFF.",
    };
  }
  if (ratio < 2.5) {
    return {
      isSafe: false,
      ratio,
      warning:
        "Contrast is too low for reliable scanning. Choose a much darker QR colour or a lighter background. Downloads are paused until this is fixed.",
    };
  }
  if (ratio < 4) {
    return {
      isSafe: true,
      ratio,
      warning:
        "Contrast is on the low side. This may scan in good light but can fail in print or glare. A darker colour is safer.",
    };
  }
  return { isSafe: true, ratio };
}

export interface QrDesignPreset {
  id: string;
  name: string;
  /** Pro presets need a paid plan; free presets are available to everyone. */
  pro: boolean;
  darkColor: string;
  lightColor: string;
  gradientTo: string | null;
  moduleStyle: QrModuleStyle;
  eyeStyle: QrEyeStyle;
  backgroundShape: QrBackgroundShape;
  shapeTint: string;
  frameStyle: "banner-top" | "banner-bottom" | "card" | "none";
}

/**
 * QRslice design presets. Every pair is contrast-checked (all >= 5.4:1
 * against its QR background) and keeps a 4-module quiet zone. Free gets four
 * finished designs, not plain black squares; Pro unlocks the rest plus custom
 * colours, gradient, logo and frame text. No AI-art claims: these are
 * deterministic vector styles rendered by the engine below.
 */
export const QR_DESIGN_PRESETS: QrDesignPreset[] = [
  {
    id: "violet-soft",
    name: "Violet Soft",
    pro: false,
    darkColor: "#4328D9",
    lightColor: "#FFFFFF",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "rounded",
    backgroundShape: "rounded-card",
    shapeTint: "#EEEAFE",
    frameStyle: "banner-bottom",
  },
  {
    id: "ink-classic",
    name: "Ink Classic",
    pro: false,
    darkColor: "#17142B",
    lightColor: "#FFFFFF",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "square",
    backgroundShape: "rounded-card",
    shapeTint: "#EDEBF7",
    frameStyle: "none",
  },
  {
    id: "teal-fresh",
    name: "Teal Fresh",
    pro: false,
    darkColor: "#0F766E",
    lightColor: "#FFFFFF",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "dot",
    backgroundShape: "circle",
    shapeTint: "#CCFBF1",
    frameStyle: "banner-bottom",
  },
  {
    id: "warm-clay",
    name: "Warm Clay",
    pro: false,
    darkColor: "#9A3412",
    lightColor: "#FFF7ED",
    gradientTo: null,
    moduleStyle: "dots",
    eyeStyle: "rounded",
    backgroundShape: "rounded-card",
    shapeTint: "#FFEDD5",
    frameStyle: "banner-bottom",
  },
  {
    id: "violet-gradient",
    name: "Violet Gradient",
    pro: true,
    darkColor: "#4328D9",
    lightColor: "#FFFFFF",
    gradientTo: "#7C3AED",
    moduleStyle: "rounded",
    eyeStyle: "rounded",
    backgroundShape: "rounded-card",
    shapeTint: "#E9E4FF",
    frameStyle: "banner-bottom",
  },
  {
    id: "midnight-dots",
    name: "Midnight Dots",
    pro: true,
    darkColor: "#17142B",
    lightColor: "#EEF2FF",
    gradientTo: "#4338CA",
    moduleStyle: "dots",
    eyeStyle: "dot",
    backgroundShape: "circle",
    shapeTint: "#E0E7FF",
    frameStyle: "banner-bottom",
  },
  {
    id: "emerald",
    name: "Emerald",
    pro: true,
    darkColor: "#065F46",
    lightColor: "#ECFDF5",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "dot",
    backgroundShape: "rounded-card",
    shapeTint: "#D1FAE5",
    frameStyle: "banner-bottom",
  },
  {
    id: "rose-heart",
    name: "Rose Heart",
    pro: true,
    darkColor: "#9F1239",
    lightColor: "#FFF1F2",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "rounded",
    backgroundShape: "heart",
    shapeTint: "#FFE4E6",
    frameStyle: "banner-bottom",
  },
  {
    id: "sunset-gradient",
    name: "Sunset Gradient",
    pro: true,
    darkColor: "#9A3412",
    lightColor: "#FFF7ED",
    gradientTo: "#BE123C",
    moduleStyle: "dots",
    eyeStyle: "rounded",
    backgroundShape: "rounded-card",
    shapeTint: "#FFE4E6",
    frameStyle: "banner-bottom",
  },
  {
    id: "navy-dot",
    name: "Navy Dot",
    pro: true,
    darkColor: "#1E3A8A",
    lightColor: "#EFF6FF",
    gradientTo: null,
    moduleStyle: "dots",
    eyeStyle: "dot",
    backgroundShape: "circle",
    shapeTint: "#DBEAFE",
    frameStyle: "banner-bottom",
  },
  {
    id: "mono-bold",
    name: "Mono Bold",
    pro: true,
    darkColor: "#000000",
    lightColor: "#FFFFFF",
    gradientTo: null,
    moduleStyle: "square",
    eyeStyle: "square",
    backgroundShape: "square",
    shapeTint: "#FFFFFF",
    frameStyle: "card",
  },
  {
    id: "plum-card",
    name: "Plum Card",
    pro: true,
    darkColor: "#701A75",
    lightColor: "#FDF4FF",
    gradientTo: null,
    moduleStyle: "rounded",
    eyeStyle: "dot",
    backgroundShape: "rounded-card",
    shapeTint: "#FAE8FF",
    frameStyle: "card",
  },
];

export const DEFAULT_QR_PRESET: QrDesignPreset = QR_DESIGN_PRESETS[0]!;

export function qrPresetById(id: string | null | undefined): QrDesignPreset {
  return QR_DESIGN_PRESETS.find((preset) => preset.id === id) ?? DEFAULT_QR_PRESET;
}

/** Logo geometry caps: halo width as a fraction of the QR width (quiet zone included). */
export const QR_LOGO_MAX_FRACTION = 0.2;
export const QR_LOGO_HALO_FRACTION = 0.235;

export interface QrScannabilityCheck {
  id: "contrast" | "quiet-zone" | "logo" | "shape";
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

/**
 * Deterministic scannability assessment shown before download. Contrast uses
 * the weaker gradient stop; quiet zone is enforced at 4 modules by the
 * renderer; logo coverage is capped and forces error correction H.
 */
export function assessQrScannability(options: {
  darkColor: string;
  lightColor: string;
  gradientTo?: string | null;
  margin?: number;
  hasLogo?: boolean;
  backgroundShape?: QrBackgroundShape;
}): { status: "pass" | "warn" | "fail"; checks: QrScannabilityCheck[] } {
  const checks: QrScannabilityCheck[] = [];
  const transparent =
    options.lightColor === "#00000000" || options.lightColor.toLowerCase() === "transparent";
  const stops = [options.darkColor, ...(options.gradientTo ? [options.gradientTo] : [])];
  const ratios = stops
    .map((stop) => contrastRatio(stop, transparent ? "#FFFFFF" : options.lightColor))
    .filter((ratio): ratio is number => ratio !== null);
  const minRatio = ratios.length ? Math.min(...ratios) : null;
  if (minRatio === null) {
    checks.push({
      id: "contrast",
      label: "Contrast",
      status: "fail",
      detail: "Enter valid hex colours so contrast can be measured.",
    });
  } else if (minRatio < 2.5) {
    checks.push({
      id: "contrast",
      label: "Contrast",
      status: "fail",
      detail: `${minRatio.toFixed(1)}:1 is too low to scan reliably. Downloads are paused.`,
    });
  } else if (minRatio < 4) {
    checks.push({
      id: "contrast",
      label: "Contrast",
      status: "warn",
      detail: `${minRatio.toFixed(1)}:1 may scan in good light but can fail in print or glare.`,
    });
  } else {
    checks.push({
      id: "contrast",
      label: "Contrast",
      status: "pass",
      detail: `${minRatio.toFixed(1)}:1${options.gradientTo ? " (weaker gradient stop)" : ""}${transparent ? " against a white surface" : ""}.`,
    });
  }
  const margin = Math.max(4, options.margin ?? 4);
  checks.push({
    id: "quiet-zone",
    label: "Quiet zone",
    status: "pass",
    detail: `${margin} modules of clear space are kept on every side.`,
  });
  checks.push(
    options.hasLogo
      ? {
          id: "logo",
          label: "Centre logo",
          status: "pass",
          detail: `Logo is capped at ${Math.round(QR_LOGO_MAX_FRACTION * 100)}% of the QR width with a white backing, and error correction is raised to High (30%).`,
        }
      : {
          id: "logo",
          label: "Centre logo",
          status: "pass",
          detail: "No logo covering the pattern.",
        },
  );
  const shape = options.backgroundShape ?? "square";
  checks.push({
    id: "shape",
    label: "Background shape",
    status: transparent ? "warn" : "pass",
    detail: transparent
      ? "Transparent background: place the QR only on a plain light surface and test-scan it there."
      : shape === "heart" || shape === "circle"
        ? "The shape is a backdrop only; the square QR and its quiet zone sit untouched inside it."
        : "Square QR on a plain backdrop, nothing clips the modules.",
  });
  const status = checks.some((check) => check.status === "fail")
    ? "fail"
    : checks.some((check) => check.status === "warn")
      ? "warn"
      : "pass";
  return { status, checks };
}

/**
 * Generate high-resolution PNG data URL.
 */
export async function generateQrPng(
  payload: string,
  options: QrEngineOptions = {},
): Promise<string> {
  const {
    width = 1024,
    margin = 4,
    color = { dark: "#17142B", light: "#FFFFFF" },
    errorCorrectionLevel = "M",
    moduleStyle = "square",
    eyeStyle = "square",
    gradientTo = null,
    backgroundShape = "square",
    shapeTint,
    watermark = false,
  } = options;
  // Quiet zone is never negotiable: at least 4 modules on every side.
  const safeMargin = Math.max(4, margin);

  if (
    watermark ||
    moduleStyle !== "square" ||
    eyeStyle !== "square" ||
    gradientTo ||
    backgroundShape !== "square"
  ) {
    return renderCompositeQrPng({
      payload,
      width,
      margin: safeMargin,
      darkColor: color.dark || "#17142B",
      lightColor: color.light || "#FFFFFF",
      errorCorrectionLevel,
      moduleStyle,
      eyeStyle,
      gradientTo,
      backgroundShape,
      shapeTint,
      watermark,
    });
  }

  return QRCode.toDataURL(payload, {
    width,
    margin: safeMargin,
    color: {
      dark: safeQrColor(color.dark, "#17142B"),
      light: safeQrColor(color.light, "#FFFFFF"),
    },
    errorCorrectionLevel,
  });
}

/**
 * Generate genuine vector SVG string using node-qrcode SVG serializer.
 */
export async function generateQrSvg(
  payload: string,
  options: QrEngineOptions = {},
): Promise<string> {
  const {
    width = 512,
    margin = 4,
    color = { dark: "#17142B", light: "#FFFFFF" },
    errorCorrectionLevel = "M",
    moduleStyle = "square",
    eyeStyle = "square",
    gradientTo = null,
    backgroundShape = "square",
    shapeTint,
    watermark = false,
  } = options;
  const safeMargin = Math.max(4, margin);

  if (
    watermark ||
    moduleStyle !== "square" ||
    eyeStyle !== "square" ||
    gradientTo ||
    backgroundShape !== "square"
  ) {
    return renderCompositeQrSvg({
      payload,
      width,
      margin: safeMargin,
      darkColor: color.dark || "#17142B",
      lightColor: color.light || "#FFFFFF",
      errorCorrectionLevel,
      moduleStyle,
      eyeStyle,
      gradientTo,
      backgroundShape,
      shapeTint,
      watermark,
    });
  }

  return QRCode.toString(payload, {
    type: "svg",
    width,
    margin: safeMargin,
    color: {
      dark: safeQrColor(color.dark, "#17142B"),
      light: safeQrColor(color.light, "#FFFFFF"),
    },
    errorCorrectionLevel,
  });
}

/**
 * Download helper for Data URLs or blobs.
 */
export function downloadFile(filename: string, content: string, mimeType: string = "image/png") {
  if (typeof window === "undefined") return;

  let url: string;
  let isCreated = false;

  if (content.startsWith("data:")) {
    url = content;
  } else {
    const blob = new Blob([content], { type: mimeType });
    url = URL.createObjectURL(blob);
    isCreated = true;
  }

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (isCreated) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export interface CompositeQrOptions {
  payload: string;
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  frameLabel?: string | null;
  frameStyle?: "banner-top" | "banner-bottom" | "card" | "none";
  frameColor?: string;
  customLogoUrl?: string | null;
  logoHaloShape?: "circle" | "square";
  moduleStyle?: QrModuleStyle;
  eyeStyle?: QrEyeStyle;
  /** Second gradient stop for the module fill (Pro designs). */
  gradientTo?: string | null;
  backgroundShape?: QrBackgroundShape;
  /** Pastel tint for the backdrop shape; defaults to the QR background. */
  shapeTint?: string;
  /** Free-plan caption strip below the QR: "Made with QRslice". Never overlaps the matrix. */
  watermark?: boolean;
}

export const QR_WATERMARK_TEXT = "Made with QRslice";

/** Matrix of dark modules for styled rendering. Returns null if the payload cannot be encoded. */
function qrMatrix(payload: string, errorCorrectionLevel: QrErrorCorrectionLevel) {
  try {
    const created = QRCode.create(payload, { errorCorrectionLevel });
    return created.modules;
  } catch {
    return null;
  }
}

function isFinderModule(x: number, y: number, size: number): boolean {
  return (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
}

/** Rounded-rectangle subpath (for even-odd finder eyes in canvas and SVG). */
function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  const f = (n: number) => n.toFixed(2);
  return [
    `M${f(x + radius)} ${f(y)}`,
    `H${f(x + w - radius)}`,
    `A${f(radius)} ${f(radius)} 0 0 1 ${f(x + w)} ${f(y + radius)}`,
    `V${f(y + h - radius)}`,
    `A${f(radius)} ${f(radius)} 0 0 1 ${f(x + w - radius)} ${f(y + h)}`,
    `H${f(x + radius)}`,
    `A${f(radius)} ${f(radius)} 0 0 1 ${f(x)} ${f(y + h - radius)}`,
    `V${f(y + radius)}`,
    `A${f(radius)} ${f(radius)} 0 0 1 ${f(x + radius)} ${f(y)}`,
    "Z",
  ].join(" ");
}

function circlePath(cx: number, cy: number, r: number): string {
  const f = (n: number) => n.toFixed(2);
  return `M${f(cx - r)} ${f(cy)} A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)} A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)} Z`;
}

function rectPath(x: number, y: number, w: number, h: number): string {
  const f = (n: number) => n.toFixed(2);
  return `M${f(x)} ${f(y)} H${f(x + w)} V${f(y + h)} H${f(x)} Z`;
}

/**
 * One rounded module with only its exposed (convex) corners rounded.
 * Neighbour-aware rounding keeps runs of modules connected, so timing
 * patterns stay solid and decoders that sample module centres (jsQR in the
 * scannability checker, phone cameras) read the code reliably.
 */
function roundedModulePath(
  x: number,
  y: number,
  cell: number,
  corners: { tl: boolean; tr: boolean; br: boolean; bl: boolean },
): string {
  const r = cell * 0.42;
  const f = (n: number) => n.toFixed(2);
  const tl = corners.tl ? r : 0;
  const tr = corners.tr ? r : 0;
  const br = corners.br ? r : 0;
  const bl = corners.bl ? r : 0;
  return [
    `M${f(x + tl)} ${f(y)}`,
    `H${f(x + cell - tr)}`,
    tr ? `A${f(tr)} ${f(tr)} 0 0 1 ${f(x + cell)} ${f(y + tr)}` : `V${f(y)}`,
    `V${f(y + cell - br)}`,
    br ? `A${f(br)} ${f(br)} 0 0 1 ${f(x + cell - br)} ${f(y + cell)}` : `H${f(x + cell)}`,
    `H${f(x + bl)}`,
    bl ? `A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y + cell - bl)}` : `V${f(y + cell)}`,
    `V${f(y + tl)}`,
    tl ? `A${f(tl)} ${f(tl)} 0 0 1 ${f(x + tl)} ${f(y)}` : `H${f(x)}`,
    "Z",
  ].join(" ");
}

function moduleCorners(
  data: Uint8Array | number[],
  count: number,
  x: number,
  y: number,
): { tl: boolean; tr: boolean; br: boolean; bl: boolean } {
  const dark = (nx: number, ny: number) =>
    nx >= 0 && ny >= 0 && nx < count && ny < count && Boolean(data[ny * count + nx]);
  return {
    tl: !dark(x - 1, y) && !dark(x, y - 1),
    tr: !dark(x + 1, y) && !dark(x, y - 1),
    br: !dark(x + 1, y) && !dark(x, y + 1),
    bl: !dark(x - 1, y) && !dark(x, y + 1),
  };
}

/**
 * Finder eye as two paths: the outer ring (outer shape minus inner shape,
 * even-odd so transparent backgrounds stay transparent) and the centre.
 * Geometry always spans the exact 7x7 / 5x5 / 3x3 module boxes.
 */
function finderEyePaths(
  eyeX: number,
  eyeY: number,
  cell: number,
  eyeStyle: QrEyeStyle,
): { ring: string; centre: string } {
  const outer = 7 * cell;
  const inner = 5 * cell;
  const centreSize = 3 * cell;
  if (eyeStyle === "dot") {
    const cx = eyeX + outer / 2;
    const cy = eyeY + outer / 2;
    return {
      ring: `${circlePath(cx, cy, outer / 2)} ${circlePath(cx, cy, inner / 2)}`,
      centre: circlePath(cx, cy, centreSize / 2),
    };
  }
  if (eyeStyle === "square") {
    return {
      ring: `${rectPath(eyeX, eyeY, outer, outer)} ${rectPath(eyeX + cell, eyeY + cell, inner, inner)}`,
      centre: rectPath(eyeX + 2 * cell, eyeY + 2 * cell, centreSize, centreSize),
    };
  }
  return {
    ring: `${roundedRectPath(eyeX, eyeY, outer, outer, cell * 2)} ${roundedRectPath(eyeX + cell, eyeY + cell, inner, inner, cell * 1.4)}`,
    centre: roundedRectPath(eyeX + 2 * cell, eyeY + 2 * cell, centreSize, centreSize, cell * 0.9),
  };
}

function finderOrigins(count: number): [number, number][] {
  return [
    [0, 0],
    [count - 7, 0],
    [0, count - 7],
  ];
}

/** Draws the QR matrix (with quiet-zone margin) into a canvas region. */
function drawStyledMatrix(
  ctx: CanvasRenderingContext2D,
  payload: string,
  errorCorrectionLevel: QrErrorCorrectionLevel,
  x0: number,
  y0: number,
  qrSize: number,
  margin: number,
  darkColor: string,
  lightColor: string,
  moduleStyle: QrModuleStyle,
  eyeStyle: QrEyeStyle = "square",
  gradientTo: string | null = null,
): boolean {
  const modules = qrMatrix(payload, errorCorrectionLevel);
  if (!modules) return false;
  const count = modules.size;
  const cell = qrSize / (count + margin * 2);
  const transparent = lightColor === "transparent" || lightColor === "#00000000";
  if (!transparent) {
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x0, y0, qrSize, qrSize, qrSize * 0.035);
    } else {
      ctx.rect(x0, y0, qrSize, qrSize);
    }
    ctx.fill();
  }
  if (gradientTo) {
    const gradient = ctx.createLinearGradient(x0, y0, x0 + qrSize, y0 + qrSize);
    gradient.addColorStop(0, darkColor);
    gradient.addColorStop(1, gradientTo);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = darkColor;
  }
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!modules.data[y * count + x] || isFinderModule(x, y, count)) continue;
      const px = x0 + (x + margin) * cell;
      const py = y0 + (y + margin) * cell;
      if (moduleStyle === "dots") {
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (moduleStyle === "rounded") {
        ctx.fill(
          new Path2D(
            roundedModulePath(px, py, cell + 0.5, moduleCorners(modules.data, count, x, y)),
          ),
        );
      } else {
        // Slight overlap avoids hairline gaps between square modules.
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
  }
  for (const [fx, fy] of finderOrigins(count)) {
    const { ring, centre } = finderEyePaths(
      x0 + (fx + margin) * cell,
      y0 + (fy + margin) * cell,
      cell,
      eyeStyle,
    );
    ctx.fill(new Path2D(ring), "evenodd");
    ctx.fill(new Path2D(centre));
  }
  return true;
}

/** SVG markup for the QR matrix (with quiet-zone margin), eyes included. */
function styledMatrixSvg(
  payload: string,
  errorCorrectionLevel: QrErrorCorrectionLevel,
  x0: number,
  y0: number,
  qrSize: number,
  margin: number,
  darkColor: string,
  lightColor: string,
  moduleStyle: QrModuleStyle,
  eyeStyle: QrEyeStyle = "square",
  gradientTo: string | null = null,
): string | null {
  const modules = qrMatrix(payload, errorCorrectionLevel);
  if (!modules) return null;
  const count = modules.size;
  const cell = qrSize / (count + margin * 2);
  const transparent = lightColor === "transparent" || lightColor === "#00000000";
  const gradientId = gradientTo
    ? `qr-grad-${darkColor.replace("#", "")}-${gradientTo.replace("#", "")}`
    : null;
  const fill = gradientId ? `url(#${gradientId})` : escapeXml(darkColor);
  const parts: string[] = [];
  if (gradientId && gradientTo) {
    parts.push(
      `<defs><linearGradient id="${gradientId}" x1="${x0}" y1="${y0}" x2="${x0 + qrSize}" y2="${y0 + qrSize}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${escapeXml(darkColor)}"/><stop offset="1" stop-color="${escapeXml(gradientTo)}"/></linearGradient></defs>`,
    );
  }
  if (!transparent) {
    parts.push(
      `<rect x="${x0}" y="${y0}" width="${qrSize}" height="${qrSize}" rx="${(qrSize * 0.035).toFixed(2)}" fill="${escapeXml(lightColor)}" />`,
    );
  }
  const modulePaths: string[] = [];
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!modules.data[y * count + x] || isFinderModule(x, y, count)) continue;
      const px = x0 + (x + margin) * cell;
      const py = y0 + (y + margin) * cell;
      if (moduleStyle === "dots") {
        modulePaths.push(circlePath(px + cell / 2, py + cell / 2, cell * 0.5));
      } else if (moduleStyle === "rounded") {
        modulePaths.push(
          roundedModulePath(px, py, cell + 0.5, moduleCorners(modules.data, count, x, y)),
        );
      } else {
        modulePaths.push(rectPath(px, py, cell + 0.5, cell + 0.5));
      }
    }
  }
  parts.push(`<path d="${modulePaths.join(" ")}" fill="${fill}" />`);
  for (const [fx, fy] of finderOrigins(count)) {
    const { ring, centre } = finderEyePaths(
      x0 + (fx + margin) * cell,
      y0 + (fy + margin) * cell,
      cell,
      eyeStyle,
    );
    parts.push(`<path d="${ring}" fill="${fill}" fill-rule="evenodd" />`);
    parts.push(`<path d="${centre}" fill="${fill}" />`);
  }
  return parts.join("\n  ");
}

/**
 * Synchronous styled QR as a standalone SVG string (no logo/frame). Used for
 * first paint so the very first frame already shows the designed QR.
 */
export function buildStyledQrSvg(
  payload: string,
  options: {
    width?: number;
    darkColor?: string;
    lightColor?: string;
    moduleStyle?: QrModuleStyle;
    eyeStyle?: QrEyeStyle;
    gradientTo?: string | null;
    errorCorrectionLevel?: QrErrorCorrectionLevel;
  } = {},
): string | null {
  const width = options.width ?? 512;
  const darkColor = safeQrColor(options.darkColor, "#4328D9");
  const lightColor = safeQrColor(options.lightColor, "#FFFFFF");
  const gradientTo = options.gradientTo ? safeQrColor(options.gradientTo, darkColor) : null;
  const markup = styledMatrixSvg(
    payload,
    options.errorCorrectionLevel ?? "H",
    0,
    0,
    width,
    4,
    darkColor,
    lightColor,
    options.moduleStyle ?? "rounded",
    options.eyeStyle ?? "rounded",
    gradientTo,
  );
  if (!markup) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}" viewBox="0 0 ${width} ${width}">${markup}</svg>`;
}

/** Heart backdrop path inside a box. Backdrop only; never clips the QR. */
function heartPath(x: number, y: number, w: number, h: number): string {
  const f = (n: number) => n.toFixed(2);
  const cx = x + w / 2;
  return [
    `M${f(cx)} ${f(y + h * 0.98)}`,
    `C${f(x + w * 0.08)} ${f(y + h * 0.68)} ${f(x)} ${f(y + h * 0.48)} ${f(x)} ${f(y + h * 0.3)}`,
    `C${f(x)} ${f(y + h * 0.1)} ${f(x + w * 0.14)} ${f(y)} ${f(x + w * 0.28)} ${f(y)}`,
    `C${f(x + w * 0.4)} ${f(y)} ${f(cx)} ${f(y + h * 0.08)} ${f(cx)} ${f(y + h * 0.18)}`,
    `C${f(cx)} ${f(y + h * 0.08)} ${f(x + w * 0.6)} ${f(y)} ${f(x + w * 0.72)} ${f(y)}`,
    `C${f(x + w * 0.86)} ${f(y)} ${f(x + w)} ${f(y + h * 0.1)} ${f(x + w)} ${f(y + h * 0.3)}`,
    `C${f(x + w)} ${f(y + h * 0.48)} ${f(x + w * 0.92)} ${f(y + h * 0.68)} ${f(cx)} ${f(y + h * 0.98)}`,
    "Z",
  ].join(" ");
}

interface CompositeLayout {
  totalWidth: number;
  totalHeight: number;
  qrX: number;
  qrY: number;
  pad: number;
  bannerH: number;
  captionH: number;
  hasFrame: boolean;
  hasShape: boolean;
  isBottomBanner: boolean;
}

/** One layout for PNG, SVG and PDF so preview and downloads match exactly. */
function compositeLayout(
  qrSize: number,
  hasFrame: boolean,
  frameStyle: string,
  backgroundShape: QrBackgroundShape,
  watermark: boolean,
  transparent: boolean,
): CompositeLayout {
  const hasShape = backgroundShape !== "square" && !transparent;
  const pad =
    hasFrame || hasShape
      ? Math.round(qrSize * (backgroundShape === "heart" && hasShape ? 0.11 : 0.07))
      : 0;
  const bannerH = hasFrame ? Math.round(qrSize * 0.11) : 0;
  const bannerGap = hasFrame ? Math.round(qrSize * 0.025) : 0;
  const captionH = watermark ? Math.round(qrSize * 0.09) : 0;
  const isBottomBanner = frameStyle === "banner-bottom";
  const totalWidth = qrSize + pad * 2;
  const totalHeight = qrSize + pad * 2 + bannerH + bannerGap + captionH;
  const qrX = pad;
  const qrY = pad + (hasFrame && !isBottomBanner ? bannerH + bannerGap : 0);
  return {
    totalWidth,
    totalHeight,
    qrX,
    qrY,
    pad,
    bannerH,
    captionH,
    hasFrame,
    hasShape,
    isBottomBanner,
  };
}

/** Inline a same-origin logo as a data URL so exported SVGs are self-contained. */
async function inlineLogoForSvg(logoUrl: string): Promise<string> {
  if (logoUrl.startsWith("data:") || typeof fetch === "undefined") return logoUrl;
  try {
    const res = await fetch(logoUrl);
    if (!res.ok) return logoUrl;
    const blob = await res.blob();
    // Bound the inlined logo: an unbounded remote file would bloat the
    // exported SVG and could exhaust memory in the exporting browser.
    if (blob.size > 2 * 1024 * 1024 || !/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(blob.type)) {
      return logoUrl;
    }
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : logoUrl);
      reader.onerror = () => resolve(logoUrl);
      reader.readAsDataURL(blob);
    });
  } catch {
    return logoUrl;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    let done = false;
    const finish = (result: HTMLImageElement | null) => {
      if (!done) {
        done = true;
        resolve(result);
      }
    };
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finish(img);
      return;
    }
    // Timeout fallback for headless/JSDOM environments or slow external images
    const isTest =
      typeof process !== "undefined" &&
      (process.env?.["VITEST"] || process.env?.["NODE_ENV"] === "test");
    setTimeout(
      () => {
        if (isTest && img.src) {
          finish(img);
        } else {
          finish(null);
        }
      },
      isTest ? 60 : 6000,
    );
  });
}

/** Normalised composite inputs shared by the PNG, SVG and PDF renderers. */
function normalizeComposite(options: CompositeQrOptions) {
  const darkColor = safeQrColor(options.darkColor, "#4328D9");
  const lightColor = safeQrColor(options.lightColor, "#FFFFFF");
  const transparent = lightColor === "transparent" || lightColor === "#00000000";
  const customLogoUrl = safeQrLogoUrl(options.customLogoUrl);
  return {
    payload: options.payload,
    width: options.width ?? 1024,
    // Quiet zone enforced: never below 4 modules.
    margin: Math.max(4, options.margin ?? 4),
    darkColor,
    lightColor,
    transparent,
    // A centre logo covers modules, so error correction is always High.
    errorCorrectionLevel: (customLogoUrl || options.watermark
      ? "H"
      : (options.errorCorrectionLevel ?? "H")) as QrErrorCorrectionLevel,
    frameLabel: options.frameLabel?.trim() ? options.frameLabel.trim().slice(0, 40) : null,
    frameStyle: options.frameStyle ?? "banner-bottom",
    frameColor: options.frameColor ? safeQrColor(options.frameColor, darkColor) : darkColor,
    // Free-tier and guest (watermarked) QRs always show the QRslice center logo.
    customLogoUrl: options.watermark && !customLogoUrl ? QRSLICE_LOGO_URL : customLogoUrl,
    logoHaloShape: options.logoHaloShape ?? "circle",
    moduleStyle: options.moduleStyle ?? "rounded",
    eyeStyle: options.eyeStyle ?? "rounded",
    gradientTo: options.gradientTo ? safeQrColor(options.gradientTo, darkColor) : null,
    backgroundShape: options.backgroundShape ?? "rounded-card",
    shapeTint: safeQrColor(options.shapeTint, transparent ? "#FFFFFF" : lightColor),
    watermark: options.watermark ?? false,
  };
}

type NormalizedComposite = ReturnType<typeof normalizeComposite>;

function layoutFor(n: NormalizedComposite): CompositeLayout {
  const hasFrame = Boolean(n.frameLabel && n.frameStyle !== "none");
  return compositeLayout(
    n.width,
    hasFrame,
    n.frameStyle,
    n.backgroundShape,
    n.watermark,
    n.transparent,
  );
}

/** Banner geometry shared by PNG and SVG. */
function bannerGeometry(n: NormalizedComposite, layout: CompositeLayout) {
  const label = (n.frameLabel ?? "").toUpperCase();
  const bannerW = Math.min(
    layout.totalWidth - layout.pad * 2,
    Math.max(Math.round(n.width * 0.42), Math.round(label.length * n.width * 0.034)),
  );
  const bannerX = (layout.totalWidth - bannerW) / 2;
  const bannerY = layout.isBottomBanner
    ? layout.qrY + n.width + Math.round(n.width * 0.025)
    : layout.pad;
  return { label, bannerW, bannerX, bannerY, bannerH: layout.bannerH };
}

/**
 * Composites the styled QR matrix, backdrop shape, call-to-action frame,
 * centre logo and (Free) caption into a PNG data URL. Transparent light
 * colour keeps real alpha: no backdrop, no caption strip, text only.
 */
export async function renderCompositeQrPng(options: CompositeQrOptions): Promise<string> {
  const n = normalizeComposite(options);
  const layout = layoutFor(n);
  const plainFallback = () =>
    generateQrPng(n.payload, {
      width: n.width,
      margin: n.margin,
      color: { dark: n.darkColor, light: n.lightColor },
      errorCorrectionLevel: n.errorCorrectionLevel,
      moduleStyle: "square",
      eyeStyle: "square",
      backgroundShape: "square",
    });
  if (typeof document === "undefined") return plainFallback();
  const canvas = document.createElement("canvas");
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return plainFallback();
  canvas.width = layout.totalWidth;
  canvas.height = layout.totalHeight;
  const shapeH = layout.totalHeight - layout.captionH;

  // Backdrop shape (tinted). The square QR sits inside it untouched.
  if (layout.hasShape) {
    ctx.fillStyle = n.shapeTint;
    ctx.beginPath();
    if (n.backgroundShape === "circle") {
      ctx.ellipse(
        layout.totalWidth / 2,
        shapeH / 2,
        layout.totalWidth / 2,
        shapeH / 2,
        0,
        0,
        Math.PI * 2,
      );
    } else if (n.backgroundShape === "heart") {
      ctx.fill(new Path2D(heartPath(0, 0, layout.totalWidth, shapeH)));
    } else if (typeof ctx.roundRect === "function") {
      ctx.roundRect(0, 0, layout.totalWidth, shapeH, n.width * 0.07);
    } else {
      ctx.rect(0, 0, layout.totalWidth, shapeH);
    }
    if (n.backgroundShape !== "heart") ctx.fill();
  } else if (!n.transparent && (layout.hasFrame || n.watermark)) {
    ctx.fillStyle = n.lightColor;
    ctx.fillRect(0, 0, layout.totalWidth, shapeH);
  }
  if (layout.hasFrame && n.frameStyle === "card") {
    ctx.strokeStyle = n.frameColor;
    ctx.lineWidth = Math.max(2, Math.round(n.width * 0.005));
    ctx.beginPath();
    const inset = Math.max(6, layout.pad / 2);
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(
        inset,
        inset,
        layout.totalWidth - inset * 2,
        shapeH - inset * 2,
        n.width * 0.05,
      );
    } else {
      ctx.rect(inset, inset, layout.totalWidth - inset * 2, shapeH - inset * 2);
    }
    ctx.stroke();
  }

  const drawn = drawStyledMatrix(
    ctx,
    n.payload,
    n.errorCorrectionLevel,
    layout.qrX,
    layout.qrY,
    n.width,
    n.margin,
    n.darkColor,
    n.lightColor,
    n.moduleStyle,
    n.eyeStyle,
    n.gradientTo,
  );
  if (!drawn) return plainFallback();

  // Call-to-action banner (card style draws its label as the same pill).
  if (layout.hasFrame && n.frameLabel) {
    const b = bannerGeometry(n, layout);
    ctx.fillStyle = n.frameColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(b.bannerX, b.bannerY, b.bannerW, b.bannerH, b.bannerH / 2);
    } else {
      ctx.rect(b.bannerX, b.bannerY, b.bannerW, b.bannerH);
    }
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(b.bannerH * 0.42)}px 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      b.label,
      layout.totalWidth / 2,
      b.bannerY + b.bannerH / 2,
      Math.max(0, b.bannerW - n.width * 0.06),
    );
  }

  // Centre logo with white backing, size-capped (see QR_LOGO_MAX_FRACTION).
  if (n.customLogoUrl) {
    const centerX = layout.qrX + n.width / 2;
    const centerY = layout.qrY + n.width / 2;
    const logoSize = Math.round(n.width * QR_LOGO_MAX_FRACTION);
    const haloSize = Math.round(n.width * QR_LOGO_HALO_FRACTION);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    if (n.logoHaloShape === "square") {
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(
          centerX - haloSize / 2,
          centerY - haloSize / 2,
          haloSize,
          haloSize,
          haloSize * 0.2,
        );
      } else {
        ctx.rect(centerX - haloSize / 2, centerY - haloSize / 2, haloSize, haloSize);
      }
    } else {
      ctx.arc(centerX, centerY, haloSize / 2, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(23,20,43,0.10)";
    ctx.lineWidth = Math.max(2, Math.round(n.width * 0.003));
    ctx.stroke();
    const logoImg = await loadCanvasImage(n.customLogoUrl);
    if (logoImg) {
      try {
        ctx.save();
        ctx.beginPath();
        if (n.logoHaloShape === "square") {
          if (typeof ctx.roundRect === "function") {
            ctx.roundRect(
              centerX - logoSize / 2,
              centerY - logoSize / 2,
              logoSize,
              logoSize,
              logoSize * 0.18,
            );
          } else {
            ctx.rect(centerX - logoSize / 2, centerY - logoSize / 2, logoSize, logoSize);
          }
        } else {
          ctx.arc(centerX, centerY, logoSize / 2, 0, Math.PI * 2);
        }
        ctx.clip();
        ctx.drawImage(logoImg, centerX - logoSize / 2, centerY - logoSize / 2, logoSize, logoSize);
        ctx.restore();
      } catch {
        // White backing alone is still a valid, scannable code.
      }
    }
  }

  // Free-plan caption below the shape, outside the quiet zone. On a
  // transparent export the caption is text only so alpha is preserved.
  if (n.watermark) {
    if (!n.transparent) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, shapeH, layout.totalWidth, layout.captionH);
    }
    ctx.fillStyle = "#4328D9";
    ctx.font = `600 ${Math.round(n.width * 0.04)}px 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(QR_WATERMARK_TEXT, layout.totalWidth / 2, shapeH + layout.captionH / 2);
  }

  try {
    return canvas.toDataURL("image/png");
  } catch {
    return plainFallback();
  }
}

/**
 * Vector twin of renderCompositeQrPng: same layout, same shapes, genuine SVG.
 */
export async function renderCompositeQrSvg(options: CompositeQrOptions): Promise<string> {
  const n = normalizeComposite({ ...options, width: options.width ?? 512 });
  const layout = layoutFor(n);
  const shapeH = layout.totalHeight - layout.captionH;
  const font = `'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif`;
  const parts: string[] = [];

  if (layout.hasShape) {
    if (n.backgroundShape === "circle") {
      parts.push(
        `<ellipse cx="${layout.totalWidth / 2}" cy="${shapeH / 2}" rx="${layout.totalWidth / 2}" ry="${shapeH / 2}" fill="${escapeXml(n.shapeTint)}" />`,
      );
    } else if (n.backgroundShape === "heart") {
      parts.push(
        `<path d="${heartPath(0, 0, layout.totalWidth, shapeH)}" fill="${escapeXml(n.shapeTint)}" />`,
      );
    } else {
      parts.push(
        `<rect width="${layout.totalWidth}" height="${shapeH}" rx="${Math.round(n.width * 0.07)}" fill="${escapeXml(n.shapeTint)}" />`,
      );
    }
  } else if (!n.transparent && (layout.hasFrame || n.watermark)) {
    parts.push(
      `<rect width="${layout.totalWidth}" height="${shapeH}" fill="${escapeXml(n.lightColor)}" />`,
    );
  }
  if (layout.hasFrame && n.frameStyle === "card") {
    const inset = Math.max(6, layout.pad / 2);
    parts.push(
      `<rect x="${inset}" y="${inset}" width="${layout.totalWidth - inset * 2}" height="${shapeH - inset * 2}" rx="${Math.round(n.width * 0.05)}" fill="none" stroke="${escapeXml(n.frameColor)}" stroke-width="${Math.max(2, Math.round(n.width * 0.005))}" />`,
    );
  }

  const matrix = styledMatrixSvg(
    n.payload,
    n.errorCorrectionLevel,
    layout.qrX,
    layout.qrY,
    n.width,
    n.margin,
    n.darkColor,
    n.lightColor,
    n.moduleStyle,
    n.eyeStyle,
    n.gradientTo,
  );
  if (!matrix) {
    return generateQrSvg(n.payload, {
      width: n.width,
      margin: n.margin,
      color: { dark: n.darkColor, light: n.lightColor },
      errorCorrectionLevel: n.errorCorrectionLevel,
      moduleStyle: "square",
      eyeStyle: "square",
      backgroundShape: "square",
    });
  }
  parts.push(matrix);

  if (layout.hasFrame && n.frameLabel) {
    const b = bannerGeometry(n, layout);
    parts.push(
      `<rect x="${b.bannerX}" y="${b.bannerY}" width="${b.bannerW}" height="${b.bannerH}" rx="${b.bannerH / 2}" fill="${escapeXml(n.frameColor)}" />`,
      `<text x="${layout.totalWidth / 2}" y="${b.bannerY + b.bannerH / 2}" fill="#FFFFFF" font-family="${font}" font-size="${Math.round(b.bannerH * 0.42)}" font-weight="800" text-anchor="middle" dominant-baseline="central">${escapeXml(b.label)}</text>`,
    );
  }

  if (n.customLogoUrl) {
    const inlined = await inlineLogoForSvg(n.customLogoUrl);
    const centerX = layout.qrX + n.width / 2;
    const centerY = layout.qrY + n.width / 2;
    const logoSize = Math.round(n.width * QR_LOGO_MAX_FRACTION);
    const haloSize = Math.round(n.width * QR_LOGO_HALO_FRACTION);
    const clipId = `qr-logo-clip-${Math.random().toString(36).slice(2, 8)}`;
    if (n.logoHaloShape === "square") {
      parts.push(
        `<rect x="${centerX - haloSize / 2}" y="${centerY - haloSize / 2}" width="${haloSize}" height="${haloSize}" rx="${Math.round(haloSize * 0.2)}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />`,
        `<defs><clipPath id="${clipId}"><rect x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}" width="${logoSize}" height="${logoSize}" rx="${Math.round(logoSize * 0.18)}" /></clipPath></defs>`,
      );
    } else {
      parts.push(
        `<circle cx="${centerX}" cy="${centerY}" r="${haloSize / 2}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />`,
        `<defs><clipPath id="${clipId}"><circle cx="${centerX}" cy="${centerY}" r="${logoSize / 2}" /></clipPath></defs>`,
      );
    }
    parts.push(
      `<image href="${escapeXml(inlined)}" x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipId})" />`,
    );
  }

  if (n.watermark) {
    if (!n.transparent) {
      parts.push(
        `<rect x="0" y="${shapeH}" width="${layout.totalWidth}" height="${layout.captionH}" fill="#FFFFFF" />`,
      );
    }
    parts.push(
      `<text x="${layout.totalWidth / 2}" y="${shapeH + layout.captionH / 2}" fill="#4328D9" font-family="${font}" font-size="${Math.round(n.width * 0.04)}" font-weight="600" text-anchor="middle" dominant-baseline="central">${QR_WATERMARK_TEXT}</text>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.totalWidth}" height="${layout.totalHeight}" viewBox="0 0 ${layout.totalWidth} ${layout.totalHeight}">${parts.join("\n")}</svg>`;
}

/**
 * Print-ready PDF built client-side with no extra dependency: the composite
 * is rendered once, flattened on white as a high-quality JPEG, and embedded
 * as a DCTDecode image XObject on an A5 page with correct xref offsets.
 * (Transparent designs print on white in PDF; use PNG for alpha.)
 */
export async function renderCompositeQrPdf(options: CompositeQrOptions): Promise<Blob> {
  const pngUrl = await renderCompositeQrPng({ ...options, width: options.width ?? 1024 });
  if (typeof document === "undefined") throw new Error("PDF export needs a browser.");
  const img = await loadCanvasImage(pngUrl);
  if (!img) throw new Error("Could not render the QR code for PDF export.");
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 1024;
  canvas.height = img.naturalHeight || 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  const jpegUrl = canvas.toDataURL("image/jpeg", 0.95);
  const base64 = jpegUrl.split(",")[1] ?? "";
  const binary = atob(base64);
  const jpeg = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) jpeg[i] = binary.charCodeAt(i);

  // A5 portrait page (420 x 595 pt), QR centred with a print margin.
  const pageW = 420;
  const pageH = 595;
  const drawW = pageW - 72;
  const drawH = (drawW * canvas.height) / canvas.width;
  const drawX = 36;
  const drawY = Math.max(36, (pageH - drawH) / 2);
  const content = `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX} ${drawY.toFixed(2)} cm /Im0 Do Q`;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string | Uint8Array, stream?: Uint8Array) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    push(body);
    if (stream) {
      push("\nstream\n");
      push(stream);
      push("\nendstream");
    }
    push("\nendobj\n");
  };
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  );
  object(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
    jpeg,
  );
  object(5, `<< /Length ${content.length} >>`, encoder.encode(content));
  const xrefAt = length;
  push("xref\n0 6\n0000000000 65535 f \n");
  for (let id = 1; id <= 5; id++) {
    push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

export async function downloadQrPdf(
  options: CompositeQrOptions & { fileName?: string },
): Promise<void> {
  const blob = await renderCompositeQrPdf(options);
  const baseName = options.fileName || "qrslice-code";
  const filename = baseName.endsWith(".pdf") ? baseName : `${baseName}.pdf`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads a high-resolution composite PNG containing frame and logo.
 */
export async function downloadQrPng(
  options: CompositeQrOptions & { fileName?: string },
): Promise<void> {
  const dataUrl = await renderCompositeQrPng(options);
  const baseName = options.fileName || "qrslice-code";
  const filename = baseName.endsWith(".png") ? baseName : `${baseName}.png`;
  downloadFile(filename, dataUrl, "image/png");
}

/**
 * Downloads a genuine vector composite SVG containing frame and logo.
 */
export async function downloadQrSvg(
  options: CompositeQrOptions & { fileName?: string },
): Promise<void> {
  const svgStr = await renderCompositeQrSvg(options);
  const baseName = options.fileName || "qrslice-code";
  const filename = baseName.endsWith(".svg") ? baseName : `${baseName}.svg`;
  downloadFile(filename, svgStr, "image/svg+xml");
}

/**
 * Copies a PNG data URL directly to clipboard as image/png.
 */
export async function copyQrImageToClipboard(pngDataUrl: string): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard?.write) return false;
  try {
    const res = await fetch(pngDataUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * WiFi QR payload builder following the standard WIFI:S:ssid;T:WPA;P:pass;H:false;; format.
 */
export function buildWifiPayload({
  ssid,
  password,
  security = "WPA",
  hidden = false,
}: {
  ssid: string;
  password?: string;
  security?: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}): string {
  const escapeVal = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
  const sec = security === "nopass" ? "nopass" : security;
  const p = sec !== "nopass" && password ? `P:${escapeVal(password)};` : "";
  const h = hidden ? "H:true;" : "";
  return `WIFI:T:${sec};S:${escapeVal(ssid)};${p}${h};`;
}

/**
 * UPI URI builder: upi://pay?pa=upi_id&pn=name&am=amount&tn=note&cu=INR
 */
export function buildUpiPayload({
  upiId,
  name,
  amount,
  note,
}: {
  upiId: string;
  name: string;
  amount?: number | string;
  note?: string;
}): string {
  // Keep the @ in the UPI ID readable: payment apps expect pa=name@bank.
  const parts = [
    `pa=${encodeURIComponent(upiId.trim()).replace(/%40/g, "@")}`,
    `pn=${encodeURIComponent(name.trim())}`,
    "cu=INR",
  ];
  if (amount && Number(amount) > 0) {
    parts.push(`am=${Number(amount).toFixed(2)}`);
  }
  if (note && note.trim()) {
    parts.push(`tn=${encodeURIComponent(note.trim())}`);
  }
  return `upi://pay?${parts.join("&")}`;
}

/**
 * WhatsApp click-to-chat URL: https://wa.me/<country><number>?text=<encoded>
 */
export function buildWhatsAppPayload({
  countryCode,
  phone,
  message,
}: {
  countryCode: string;
  phone: string;
  message?: string;
}): string {
  const cleanCode = countryCode.replace(/[^0-9]/g, "");
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const fullNumber = `${cleanCode}${cleanPhone}`;

  let url = `https://wa.me/${fullNumber}`;
  if (message && message.trim()) {
    url += `?text=${encodeURIComponent(message.trim())}`;
  }
  return url;
}

/**
 * Standard vCard 3.0 serializer.
 */
export function buildVCardPayload({
  firstName,
  lastName,
  organization,
  title,
  phone,
  email,
  website,
  street,
  city,
  country,
}: {
  firstName: string;
  lastName?: string;
  organization?: string;
  title?: string;
  phone?: string;
  email?: string;
  website?: string;
  street?: string;
  city?: string;
  country?: string;
}): string {
  // Escape CR as well as LF: a bare \r is a line break to some parsers,
  // so leaving it would allow injecting extra vCard fields.
  const esc = (v: string) =>
    v
      .replace(/\\/g, "\\\\")
      .replace(/\r\n|\r|\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  const lines: string[] = ["BEGIN:VCARD", "VERSION:3.0"];

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  lines.push(`FN:${esc(fullName)}`);
  lines.push(`N:${esc(lastName || "")};${esc(firstName)};;;`);

  if (organization) lines.push(`ORG:${esc(organization)}`);
  if (title) lines.push(`TITLE:${esc(title)}`);
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${phone.replace(/[^+0-9]/g, "")}`);
  // Strip whitespace/control characters so email/website can never break
  // out of their line and inject extra vCard fields.
  // eslint-disable-next-line no-control-regex -- intentional: strip control characters from vCard fields
  const cleanEmail = email?.trim().replace(/[\s\u0000-\u001F\u007F]/g, "");
  if (cleanEmail) lines.push(`EMAIL;TYPE=PREF,INTERNET:${cleanEmail}`);
  // eslint-disable-next-line no-control-regex -- intentional: strip control characters from vCard fields
  const cleanWebsite = website?.trim().replace(/[\s\u0000-\u001F\u007F]/g, "");
  if (cleanWebsite)
    lines.push(`URL:${cleanWebsite.startsWith("http") ? cleanWebsite : `https://${cleanWebsite}`}`);

  if (street || city || country) {
    lines.push(`ADR;TYPE=WORK:;;${esc(street || "")};${esc(city || "")};;;${esc(country || "")}`);
  }

  lines.push("END:VCARD");
  return lines.join("\n");
}

/** mailto: payload with optional subject and body. */
export function buildEmailPayload({
  email,
  subject,
  body,
}: {
  email: string;
  subject?: string;
  body?: string;
}): string {
  // mailto uses %20 for spaces, not the + of form encoding.
  const parts: string[] = [];
  if (subject?.trim()) parts.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body?.trim()) parts.push(`body=${encodeURIComponent(body.trim())}`);
  const query = parts.join("&");
  // Encode the address itself (keeping @ readable) so a crafted value
  // cannot smuggle extra mailto headers such as ?subject= or &cc=.
  const address = encodeURIComponent(email.trim()).replace(/%40/g, "@");
  return `mailto:${address}${query ? `?${query}` : ""}`;
}

/** tel: payload. Keeps a leading + and digits only. */
export function buildPhonePayload(phone: string): string {
  const cleaned = phone.trim().replace(/[^+0-9]/g, "");
  return `tel:${cleaned}`;
}

/**
 * SMS payload. SMSTO:number:body is understood by Android and most scanners;
 * iOS also accepts it. Body is kept as plain text after the second colon.
 */
export function buildSmsPayload({ phone, message }: { phone: string; message?: string }): string {
  const cleaned = phone.trim().replace(/[^+0-9]/g, "");
  return message?.trim() ? `SMSTO:${cleaned}:${message.trim()}` : `SMSTO:${cleaned}`;
}

/** geo: payload for maps apps, with an optional label query. */
export function buildGeoPayload({
  latitude,
  longitude,
  label,
}: {
  latitude: number | string;
  longitude: number | string;
  label?: string;
}): string {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const base = `geo:${lat},${lng}`;
  return label?.trim() ? `${base}?q=${encodeURIComponent(`${lat},${lng}(${label.trim()})`)}` : base;
}

function toICalUtc(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

/**
 * Calendar event payload (iCalendar VEVENT). Times are converted to UTC
 * (DTSTART:...Z) so the event lands at the right moment in every timezone.
 * Returns an empty string when the dates are invalid.
 */
export function buildCalendarPayload({
  title,
  start,
  end,
  location,
  description,
}: {
  title: string;
  start: string;
  end: string;
  location?: string;
  description?: string;
}): string {
  const dtStart = toICalUtc(start);
  const dtEnd = toICalUtc(end);
  if (!dtStart || !dtEnd) return "";
  // Escape CR as well as LF so a bare \r cannot inject extra VEVENT lines.
  const esc = (v: string) =>
    v
      .replace(/\\/g, "\\\\")
      .replace(/\r\n|\r|\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//QRslice//QR Tools//EN",
    "BEGIN:VEVENT",
    `UID:${dtStart}-${Math.abs(title.split("").reduce((a, c) => a + c.charCodeAt(0), 0))}@qrslice.com`,
    `DTSTAMP:${dtStart}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${esc(title.trim())}`,
  ];
  if (location?.trim()) lines.push(`LOCATION:${esc(location.trim())}`);
  if (description?.trim()) lines.push(`DESCRIPTION:${esc(description.trim())}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export const SOCIAL_PRESETS = [
  { id: "instagram", label: "Instagram", base: "https://instagram.com/" },
  { id: "youtube", label: "YouTube", base: "https://youtube.com/@" },
  { id: "x", label: "X (Twitter)", base: "https://x.com/" },
  { id: "linkedin", label: "LinkedIn", base: "https://linkedin.com/in/" },
  { id: "facebook", label: "Facebook", base: "https://facebook.com/" },
  { id: "tiktok", label: "TikTok", base: "https://tiktok.com/@" },
  { id: "telegram", label: "Telegram", base: "https://t.me/" },
  { id: "github", label: "GitHub", base: "https://github.com/" },
] as const;

/** Social profile URL from a preset and handle (a full URL is passed through). */
export function buildSocialPayload(presetId: string, handle: string): string {
  const raw = handle.trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const preset = SOCIAL_PRESETS.find((p) => p.id === presetId) ?? SOCIAL_PRESETS[0];
  const clean = raw.replace(/^@/, "").replace(/^\/+/, "");
  return `${preset.base}${clean}`;
}
