/**
 * Six original framed QR design presets for QRslice.
 * Every preset preserves high contrast dark modules on a white background,
 * keeps the quiet zone intact, and places frame chrome outside the QR matrix.
 * Error correction should stay "H" whenever a center mark is enabled.
 */

export interface QrFramedPreset {
  id: string;
  label: string;
  description: string;
  frameStyle: "banner-bottom" | "card" | "banner-top";
  frameLabel: string;
  fg: string;
  bg: string;
  accent: string;
  secondaryAccent?: string;
  errorCorrection: "H";
  tier: "pro";
}

export const QR_FRAMED_PRESETS: readonly QrFramedPreset[] = [
  {
    id: "blue-rounded-scan-me",
    label: "Blue Rounded",
    description: "Blue rounded border with SCAN ME footer banner",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN ME",
    fg: "#0F172A",
    bg: "#FFFFFF",
    accent: "#1D4ED8",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "red-blue-classic",
    label: "Red & Blue",
    description: "Dual-tone red and blue accent frame",
    frameStyle: "card",
    frameLabel: "SCAN ME",
    fg: "#0F172A",
    bg: "#FFFFFF",
    accent: "#1E3A8A",
    secondaryAccent: "#DC2626",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "gold-circular-rings",
    label: "Gold Rings",
    description: "Warm gold concentric ring aesthetic with SCAN ME footer",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN ME",
    fg: "#17142B",
    bg: "#FFFFFF",
    accent: "#B45309",
    secondaryAccent: "#F59E0B",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "maroon-frame",
    label: "Maroon Card",
    description: "Deep maroon frame with crisp white quiet zone",
    frameStyle: "card",
    frameLabel: "SCAN ME",
    fg: "#2A0810",
    bg: "#FFFFFF",
    accent: "#7F1D1D",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "teal-shield-banner",
    label: "Teal Banner",
    description: "Teal shield-inspired top banner frame",
    frameStyle: "banner-top",
    frameLabel: "SCAN ME",
    fg: "#042F2E",
    bg: "#FFFFFF",
    accent: "#0F766E",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "orange-scan-here-pill",
    label: "Orange Pill",
    description: "Vibrant orange frame with SCAN HERE pill footer",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN HERE",
    fg: "#17142B",
    bg: "#FFFFFF",
    accent: "#C2410C",
    errorCorrection: "H",
    tier: "pro",
  },
] as const;
