// Public page themes. A theme id is stored on profiles.theme (plain text,
// no schema change) and rendered as the CSS class `theme-<id>` whose tokens
// live in src/styles.css. The dashboard gallery, the profile settings picker
// and PublicPageView all read this single registry, so a theme always looks
// identical in preview and on the live page.
//
// Free is deliberately generous: every classic theme is free. Pro adds
// animated gradients, richer gradient buttons and display typography.

export type ThemeMood = "light" | "dark" | "gradient" | "pastel" | "bold";

export interface ThemeDef {
  id: string;
  name: string;
  pro: boolean;
  mood: ThemeMood;
  tagline: string;
  /** Representative colours for gallery chips: [background, button, card]. */
  swatches: [string, string, string];
}

export const THEME_DEFS: ThemeDef[] = [
  // ---- Free (12) -------------------------------------------------------
  {
    id: "violet",
    name: "Violet",
    pro: false,
    mood: "light",
    tagline: "The QRslice signature. Soft lavender wash, electric violet buttons.",
    swatches: ["#f6f3ff", "#7c3aed", "#ffffff"],
  },
  {
    id: "violet-ink",
    name: "Violet Ink",
    pro: false,
    mood: "light",
    tagline: "Clean contrast with deep indigo buttons. Sharp and professional.",
    swatches: ["#f6f3ff", "#2e1065", "#ffffff"],
  },
  {
    id: "lavender",
    name: "Lavender",
    pro: false,
    mood: "pastel",
    tagline: "Calm pastel purple from edge to edge. Gentle and friendly.",
    swatches: ["#ede9fe", "#7c3aed", "#ffffff"],
  },
  {
    id: "porcelain",
    name: "Porcelain",
    pro: false,
    mood: "light",
    tagline: "Minimal gallery white with ink-black buttons. Lets your work speak.",
    swatches: ["#fafafa", "#17142b", "#ffffff"],
  },
  {
    id: "blush",
    name: "Blush",
    pro: false,
    mood: "pastel",
    tagline: "Soft rose pastel with deep plum text. Warm, not sugary.",
    swatches: ["#fdf2f8", "#be185d", "#ffffff"],
  },
  {
    id: "ocean",
    name: "Ocean",
    pro: false,
    mood: "gradient",
    tagline: "Fresh sky-to-sea gradient with deep teal buttons.",
    swatches: ["#e0f2fe", "#0369a1", "#ffffff"],
  },
  {
    id: "mint",
    name: "Mint",
    pro: false,
    mood: "pastel",
    tagline: "Clean trust-green wash. Great for coaches, clinics and cafes.",
    swatches: ["#dcfce7", "#059669", "#ffffff"],
  },
  {
    id: "sunset",
    name: "Sunset",
    pro: false,
    mood: "gradient",
    tagline: "Warm apricot gradient with burnt-orange buttons. Cozy and bold.",
    swatches: ["#ffedd5", "#ea580c", "#ffffff"],
  },
  {
    id: "sand",
    name: "Sand",
    pro: false,
    mood: "light",
    tagline: "Warm neutral paper with espresso buttons. Editorial and calm.",
    swatches: ["#faf6ef", "#44403c", "#fffdf8"],
  },
  {
    id: "midnight",
    name: "Midnight",
    pro: false,
    mood: "dark",
    tagline: "Deep navy night sky with sky-blue accents. A creator favourite.",
    swatches: ["#020617", "#38bdf8", "#1e293b"],
  },
  {
    id: "mono",
    name: "Mono",
    pro: false,
    mood: "dark",
    tagline: "Pure black, white buttons, zero noise. Maximum contrast.",
    swatches: ["#0a0a0a", "#ffffff", "#171717"],
  },
  {
    id: "forest",
    name: "Forest",
    pro: false,
    mood: "dark",
    tagline: "Deep pine green with soft sage cards. Grounded and premium.",
    swatches: ["#052e22", "#34d399", "#0b3d2e"],
  },
  // ---- Pro (6) ---------------------------------------------------------
  {
    id: "aurora",
    name: "Aurora",
    pro: true,
    mood: "gradient",
    tagline: "Animated violet aurora that slowly drifts behind your page.",
    swatches: ["#2e1065", "#a78bfa", "#241457"],
  },
  {
    id: "nebula",
    name: "Nebula",
    pro: true,
    mood: "dark",
    tagline: "Animated deep-space indigo and magenta. Made for streamers.",
    swatches: ["#0b0620", "#e879f9", "#1b1035"],
  },
  {
    id: "prism",
    name: "Prism",
    pro: true,
    mood: "gradient",
    tagline: "Animated pastel spectrum wash with violet gradient buttons.",
    swatches: ["#fae8ff", "#7c3aed", "#ffffff"],
  },
  {
    id: "ultraviolet",
    name: "Ultraviolet",
    pro: true,
    mood: "bold",
    tagline: "Saturated violet gradient canvas, white glass cards. Unmissable.",
    swatches: ["#5738f5", "#ffffff", "#ffffff"],
  },
  {
    id: "noir-gold",
    name: "Noir Gold",
    pro: true,
    mood: "dark",
    tagline: "Black tie: near-black canvas, gold buttons, serif headlines.",
    swatches: ["#111008", "#d4af37", "#1c1a12"],
  },
  {
    id: "retro-pop",
    name: "Retro Pop",
    pro: true,
    mood: "bold",
    tagline: "Chunky borders, hard shadows and poster type. Pure personality.",
    swatches: ["#fef3c7", "#dc2626", "#ffffff"],
  },
];

export const FREE_THEMES = THEME_DEFS.filter((t) => !t.pro);
export const PRO_THEMES = THEME_DEFS.filter((t) => t.pro);

export function themeById(id: string | null | undefined): ThemeDef | undefined {
  return THEME_DEFS.find((t) => t.id === id);
}
