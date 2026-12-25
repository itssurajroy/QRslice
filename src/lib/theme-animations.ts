export type ThemeAnimationId =
  | "neon-glow-drift"
  | "cafe-warm-flow"
  | "wedding-gold-shimmer"
  | "minimal-mesh"
  | "festival-sparkle"
  | "corporate-grid-pan";

export interface ThemeAnimationSpec {
  id: ThemeAnimationId;
  label: string;
  className: string;
  description: string;
}

export const THEME_ANIMATIONS: Record<ThemeAnimationId, ThemeAnimationSpec> = {
  "neon-glow-drift": {
    id: "neon-glow-drift",
    label: "Neon Glow Drift",
    className: "qs-anim-neon-drift",
    description: "Slow GPU-composited violet and cyan ambient drift.",
  },
  "cafe-warm-flow": {
    id: "cafe-warm-flow",
    label: "Cafe Warm Flow",
    className: "qs-anim-cafe-flow",
    description: "Soft warm latte and amber gradient sweep.",
  },
  "wedding-gold-shimmer": {
    id: "wedding-gold-shimmer",
    label: "Wedding Gold Shimmer",
    className: "qs-anim-wedding-shimmer",
    description: "Subtle ivory and gold light sheen.",
  },
  "minimal-mesh": {
    id: "minimal-mesh",
    label: "Minimal Mesh",
    className: "qs-anim-minimal-mesh",
    description: "Calm low-contrast mesh breathing animation.",
  },
  "festival-sparkle": {
    id: "festival-sparkle",
    label: "Festival Sparkle",
    className: "qs-anim-festival-sparkle",
    description: "Gentle festive warm bokeh opacity twinkle.",
  },
  "corporate-grid-pan": {
    id: "corporate-grid-pan",
    label: "Corporate Grid Pan",
    className: "qs-anim-corporate-grid",
    description: "Crisp subtle architectural grid translate.",
  },
};

const KEYWORD_TO_ANIMATION: Array<{ match: RegExp; id: ThemeAnimationId }> = [
  { match: /neon|cyber|glow|dark|night|synth|violet/i, id: "neon-glow-drift" },
  { match: /cafe|coffee|warm|bakery|restaurant|menu|amber|latte/i, id: "cafe-warm-flow" },
  { match: /wedding|gold|ivory|luxury|royal|bridal|elegant/i, id: "wedding-gold-shimmer" },
  { match: /festival|diwali|sparkle|holi|party|christmas|celebrat/i, id: "festival-sparkle" },
  { match: /corp|business|grid|navy|studio|agency|pro|tech/i, id: "corporate-grid-pan" },
];

/**
 * Returns the animated background spec for a given theme or template key.
 * All classes use transform/opacity only and disable under prefers-reduced-motion.
 */
export function getThemeAnimation(themeKey: string | null | undefined): ThemeAnimationSpec {
  const key = (themeKey ?? "").trim();
  for (const entry of KEYWORD_TO_ANIMATION) {
    if (entry.match.test(key)) {
      return THEME_ANIMATIONS[entry.id];
    }
  }
  return THEME_ANIMATIONS["minimal-mesh"];
}
