/**
 * Original framed QR design presets for QRslice (18 presets across 6 categories).
 * Every preset preserves high contrast dark modules on a white background,
 * keeps the quiet zone intact, and places frame chrome outside the QR matrix.
 * Error correction should stay "H" whenever a center mark is enabled.
 */

export type QrPresetCategory =
  | "Classic"
  | "Neon & Gradient"
  | "Cafe & Salon"
  | "UPI & Social"
  | "Festival & Wedding"
  | "Minimal";

export const QR_PRESET_CATEGORIES: readonly QrPresetCategory[] = [
  "Classic",
  "Neon & Gradient",
  "Cafe & Salon",
  "UPI & Social",
  "Festival & Wedding",
  "Minimal",
] as const;

export interface QrFramedPreset {
  id: string;
  label: string;
  category: QrPresetCategory;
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
  // Classic (6 original from round 1)
  {
    id: "blue-rounded-scan-me",
    label: "Blue Rounded",
    category: "Classic",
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
    category: "Classic",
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
    category: "Classic",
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
    category: "Classic",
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
    category: "Classic",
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
    category: "Classic",
    description: "Vibrant orange frame with SCAN HERE pill footer",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN HERE",
    fg: "#17142B",
    bg: "#FFFFFF",
    accent: "#C2410C",
    errorCorrection: "H",
    tier: "pro",
  },

  // Neon & Gradient (round 2)
  {
    id: "violet-pulse",
    label: "Violet Pulse",
    category: "Neon & Gradient",
    description: "QRslice violet-to-magenta gradient accent frame",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN ME",
    fg: "#17142B",
    bg: "#FFFFFF",
    accent: "#5738F5",
    secondaryAccent: "#D946EF",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "electric-cyan",
    label: "Electric Cyan",
    category: "Neon & Gradient",
    description: "High-contrast cyan and indigo neon frame",
    frameStyle: "card",
    frameLabel: "SCAN NOW",
    fg: "#0B1120",
    bg: "#FFFFFF",
    accent: "#0284C7",
    secondaryAccent: "#4F46E5",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "sunset-pop",
    label: "Sunset Pop",
    category: "Neon & Gradient",
    description: "Coral-to-amber sunset frame with strong dark modules",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN HERE",
    fg: "#1C1917",
    bg: "#FFFFFF",
    accent: "#E11D48",
    secondaryAccent: "#F59E0B",
    errorCorrection: "H",
    tier: "pro",
  },

  // Cafe & Salon (round 2)
  {
    id: "espresso-menu",
    label: "Espresso Menu",
    category: "Cafe & Salon",
    description: "Warm coffeehouse brown frame for table menus",
    frameStyle: "banner-top",
    frameLabel: "SCAN FOR MENU",
    fg: "#291810",
    bg: "#FFFFFF",
    accent: "#78350F",
    secondaryAccent: "#B45309",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "rose-salon",
    label: "Rose Salon",
    category: "Cafe & Salon",
    description: "Soft rose and berry frame for salon bookings and reviews",
    frameStyle: "banner-bottom",
    frameLabel: "BOOK & REVIEW",
    fg: "#3B0726",
    bg: "#FFFFFF",
    accent: "#BE185D",
    secondaryAccent: "#F472B6",
    errorCorrection: "H",
    tier: "pro",
  },

  // UPI & Social (round 2)
  {
    id: "upi-pay-emerald",
    label: "UPI Pay",
    category: "UPI & Social",
    description: "Clean emerald payment frame for direct UPI standees",
    frameStyle: "banner-bottom",
    frameLabel: "PAY WITH UPI",
    fg: "#052E16",
    bg: "#FFFFFF",
    accent: "#047857",
    secondaryAccent: "#10B981",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "instagram-creator",
    label: "Instagram",
    category: "UPI & Social",
    description: "Creator-friendly magenta and orange accent frame",
    frameStyle: "banner-bottom",
    frameLabel: "FOLLOW ON IG",
    fg: "#17142B",
    bg: "#FFFFFF",
    accent: "#C026D3",
    secondaryAccent: "#F97316",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "whatsapp-chat",
    label: "WhatsApp Chat",
    category: "UPI & Social",
    description: "Green chat-ready frame for customer inquiries",
    frameStyle: "banner-bottom",
    frameLabel: "CHAT WITH US",
    fg: "#052E16",
    bg: "#FFFFFF",
    accent: "#15803D",
    secondaryAccent: "#22C55E",
    errorCorrection: "H",
    tier: "pro",
  },

  // Festival & Wedding (round 2)
  {
    id: "festive-saffron",
    label: "Festive Saffron",
    category: "Festival & Wedding",
    description: "Saffron and gold celebratory frame for Diwali & events",
    frameStyle: "card",
    frameLabel: "SCAN FOR DETAILS",
    fg: "#431407",
    bg: "#FFFFFF",
    accent: "#EA580C",
    secondaryAccent: "#FACC15",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "royal-wedding",
    label: "Royal Wedding",
    category: "Festival & Wedding",
    description: "Deep plum and antique gold frame for invitations",
    frameStyle: "banner-top",
    frameLabel: "RSVP HERE",
    fg: "#2E1065",
    bg: "#FFFFFF",
    accent: "#6B21A8",
    secondaryAccent: "#D97706",
    errorCorrection: "H",
    tier: "pro",
  },

  // Minimal (round 2)
  {
    id: "mono-ink",
    label: "Mono Ink",
    category: "Minimal",
    description: "High-contrast obsidian black frame with clean white border",
    frameStyle: "card",
    frameLabel: "SCAN ME",
    fg: "#000000",
    bg: "#FFFFFF",
    accent: "#17142B",
    errorCorrection: "H",
    tier: "pro",
  },
  {
    id: "pastel-lavender",
    label: "Pastel Lavender",
    category: "Minimal",
    description: "Soft lavender border with deep ink modules for print",
    frameStyle: "banner-bottom",
    frameLabel: "SCAN ME",
    fg: "#1E1B4B",
    bg: "#FFFFFF",
    accent: "#8B5CF6",
    secondaryAccent: "#C4B5FD",
    errorCorrection: "H",
    tier: "pro",
  },
] as const;
