import { useId } from "react";
import type { ToolCategoryId } from "@/lib/tools-catalog";

/**
 * CategoryArt - original glossy-orb icon tiles for the tool categories.
 *
 * Every tile is hand-drawn inline SVG (no image assets, no third-party
 * artwork): a violet squircle, a radial-gradient orb with a soft top-left
 * highlight, a crisp white glyph for the category, one small accent dot
 * and a ground shadow. The violet family stays constant so the set reads
 * as one QRslice identity; only the orb's second stop and the accent
 * shift per category.
 *
 * Decorative by default (aria-hidden) because the category label always
 * sits next to it. Pass `title` when the tile stands alone and it becomes
 * role="img" with that accessible name instead.
 */

type ArtId =
  | "all"
  | "link-content"
  | "social-messaging"
  | "music-streaming"
  | "google-suite"
  | "business-productivity"
  | "ecommerce-payments"
  | "hospitality"
  | "apps-code"
  | "fun-creator";

/** Legacy category ids resolve onto the current tile that fits them best. */
const LEGACY_ART: Record<string, ArtId> = {
  social: "social-messaging",
  creator: "fun-creator",
  audience: "social-messaging",
  marketing: "business-productivity",
  calculators: "business-productivity",
  monetization: "ecommerce-payments",
  "business-qr": "business-productivity",
  "qr-suite": "link-content",
  scanner: "apps-code",
};

interface Palette {
  /** Squircle background, top-left to bottom-right. */
  tileFrom: string;
  tileTo: string;
  /** Orb highlight, mid tone and rim. */
  orbLight: string;
  orbMid: string;
  orbDeep: string;
  /** Small orbiting dot and glyph detail colour. */
  accent: string;
}

const PALETTES: Record<ArtId, Palette> = {
  all: {
    tileFrom: "#EEEAFE",
    tileTo: "#DDD6FE",
    orbLight: "#C4B5FD",
    orbMid: "#7C5CFC",
    orbDeep: "#4328D9",
    accent: "#F59E0B",
  },
  "link-content": {
    tileFrom: "#EEEAFE",
    tileTo: "#E0E7FF",
    orbLight: "#A5B4FC",
    orbMid: "#6366F1",
    orbDeep: "#3730A3",
    accent: "#22D3EE",
  },
  "social-messaging": {
    tileFrom: "#F5E8FF",
    tileTo: "#FCE7F3",
    orbLight: "#E9B8FF",
    orbMid: "#A855F7",
    orbDeep: "#7E22CE",
    accent: "#F472B6",
  },
  "music-streaming": {
    tileFrom: "#EDE9FE",
    tileTo: "#FCE7F3",
    orbLight: "#D8B4FE",
    orbMid: "#9333EA",
    orbDeep: "#581C87",
    accent: "#FB7185",
  },
  "google-suite": {
    tileFrom: "#E0EAFF",
    tileTo: "#EEEAFE",
    orbLight: "#93C5FD",
    orbMid: "#5738F5",
    orbDeep: "#312E81",
    accent: "#FACC15",
  },
  "business-productivity": {
    tileFrom: "#EEEAFE",
    tileTo: "#E0E7FF",
    orbLight: "#C4B5FD",
    orbMid: "#6D28D9",
    orbDeep: "#3B1470",
    accent: "#34D399",
  },
  "ecommerce-payments": {
    tileFrom: "#EDE9FE",
    tileTo: "#D1FAE5",
    orbLight: "#A7F3D0",
    orbMid: "#5738F5",
    orbDeep: "#2E1065",
    accent: "#FBBF24",
  },
  hospitality: {
    tileFrom: "#F5E8FF",
    tileTo: "#FFEDD5",
    orbLight: "#FDBA74",
    orbMid: "#9333EA",
    orbDeep: "#581C87",
    accent: "#FB923C",
  },
  "apps-code": {
    tileFrom: "#E0E7FF",
    tileTo: "#EEEAFE",
    orbLight: "#A5B4FC",
    orbMid: "#4328D9",
    orbDeep: "#1E1B4B",
    accent: "#22D3EE",
  },
  "fun-creator": {
    tileFrom: "#FAE8FF",
    tileTo: "#FCE7F3",
    orbLight: "#F0ABFC",
    orbMid: "#C026D3",
    orbDeep: "#701A75",
    accent: "#FDE047",
  },
};

const GLYPH_STROKE = {
  fill: "none",
  stroke: "#FFFFFF",
  strokeWidth: 5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** White category glyph, centred on the orb at (48, 46). */
function Glyph({ id, accent }: { id: ArtId; accent: string }) {
  switch (id) {
    case "all":
      // Four rounded squares: the whole toolbox at a glance.
      return (
        <g fill="#FFFFFF">
          <rect x="34" y="32" width="12" height="12" rx="3.5" />
          <rect x="51" y="32" width="12" height="12" rx="3.5" opacity="0.65" />
          <rect x="34" y="49" width="12" height="12" rx="3.5" opacity="0.65" />
          <rect x="51" y="49" width="12" height="12" rx="3.5" fill={accent} />
        </g>
      );
    case "link-content":
      // Two interlocking chain links, drawn on the diagonal.
      return (
        <g {...GLYPH_STROKE}>
          <path d="M42 54a8.5 8.5 0 0 1 0-12l6-6a8.5 8.5 0 1 1 12 12l-3.5 3.5" />
          <path d="M54 38a8.5 8.5 0 0 1 0 12l-6 6a8.5 8.5 0 1 1-12-12l3.5-3.5" />
        </g>
      );
    case "social-messaging":
      // Chat bubble with three message dots.
      return (
        <g>
          <path
            d="M32 34h32a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H46l-9 8v-8h-5a4 4 0 0 1-4-4V38a4 4 0 0 1 4-4Z"
            fill="#FFFFFF"
          />
          <circle cx="39" cy="46" r="3" fill={accent} />
          <circle cx="48" cy="46" r="3" fill="#7E22CE" />
          <circle cx="57" cy="46" r="3" fill={accent} />
        </g>
      );
    case "music-streaming":
      // Eighth note with a play triangle tucked into the stem.
      return (
        <g>
          <path d="M54 30v24.5" {...GLYPH_STROKE} />
          <path d="M54 30c4 1 8 3.5 9.5 8-3-2.5-6-3.5-9.5-3.5Z" fill="#FFFFFF" />
          <ellipse cx="45" cy="57" rx="9" ry="7" fill="#FFFFFF" transform="rotate(-18 45 57)" />
          <path d="M42.5 53.5 50 57l-7.5 3.5Z" fill={accent} />
        </g>
      );
    case "google-suite":
      // Map pin with a star for reviews, places and forms.
      return (
        <g>
          <path d="M48 66S33 53.5 33 42a15 15 0 1 1 30 0c0 11.5-15 24-15 24Z" fill="#FFFFFF" />
          <path
            d="m48 34 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"
            fill={accent}
          />
        </g>
      );
    case "business-productivity":
      // Briefcase with handle and clasp.
      return (
        <g>
          <path d="M40 38v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" {...GLYPH_STROKE} />
          <rect x="30" y="38" width="36" height="24" rx="5" fill="#FFFFFF" />
          <path d="M30 47h36" stroke="#6D28D9" strokeWidth="3.5" />
          <rect x="43" y="44" width="10" height="7" rx="2" fill={accent} />
        </g>
      );
    case "ecommerce-payments":
      // Rupee coin with a smaller coin behind it.
      return (
        <g>
          <circle cx="60" cy="58" r="9" fill={accent} opacity="0.85" />
          <circle cx="45" cy="45" r="17" fill="#FFFFFF" />
          <circle cx="45" cy="45" r="13" fill="none" stroke="#DDD6FE" strokeWidth="2.5" />
          <text
            x="45"
            y="53"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif"
            fontSize="21"
            fontWeight="800"
            fill="#4328D9"
          >
            ₹
          </text>
        </g>
      );
    case "hospitality":
      // Serving cloche on a tray, for menus, WiFi and guest stays.
      return (
        <g>
          <circle cx="48" cy="33" r="3.5" fill={accent} />
          <path d="M31 54a17 17 0 0 1 34 0Z" fill="#FFFFFF" />
          <path d="M38 45a11 11 0 0 1 6-5" {...GLYPH_STROKE} stroke="#DDD6FE" strokeWidth={3.5} />
          <rect x="27" y="57" width="42" height="5" rx="2.5" fill="#FFFFFF" />
        </g>
      );
    case "apps-code":
      // Phone outline with code brackets on its screen.
      return (
        <g>
          <rect x="36" y="28" width="24" height="38" rx="6" fill="#FFFFFF" />
          <path
            d="m44 41-5 5 5 5M52 41l5 5-5 5"
            {...GLYPH_STROKE}
            stroke="#4328D9"
            strokeWidth={4}
          />
          <circle cx="48" cy="60.5" r="2" fill={accent} />
        </g>
      );
    case "fun-creator":
      // Hashtag over a smile, for bios and creator tools.
      return (
        <g>
          <path d="M42 31 39 55M55 31l-3 24M33 40h27M32 49h27" {...GLYPH_STROKE} />
          <circle cx="66" cy="58" r="8" fill={accent} />
          <circle cx="63.5" cy="56" r="1.4" fill="#701A75" />
          <circle cx="68.5" cy="56" r="1.4" fill="#701A75" />
          <path
            d="M62.5 60a4.5 4.5 0 0 0 7 0"
            fill="none"
            stroke="#701A75"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

export interface CategoryArtProps {
  /** Current category id from TOOL_CATEGORIES; legacy ids also resolve. */
  category: ToolCategoryId | string;
  /** Rendered width and height in px. Defaults to 64. */
  size?: number;
  className?: string;
  /** Accessible name. Omit when a visible label sits beside the tile. */
  title?: string;
}

export function CategoryArt({ category, size = 64, className, title }: CategoryArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id: ArtId = category in PALETTES ? (category as ArtId) : (LEGACY_ART[category] ?? "all");
  const palette = PALETTES[id];
  const tileId = `category-art-tile-${uid}`;
  const orbId = `category-art-orb-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={tileId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.tileFrom} />
          <stop offset="100%" stopColor={palette.tileTo} />
        </linearGradient>
        <radialGradient id={orbId} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0%" stopColor={palette.orbLight} />
          <stop offset="52%" stopColor={palette.orbMid} />
          <stop offset="100%" stopColor={palette.orbDeep} />
        </radialGradient>
      </defs>

      {/* Squircle tile with a hairline violet edge. */}
      <rect x="5" y="5" width="86" height="86" rx="25" fill={`url(#${tileId})`} />
      <rect
        x="5.75"
        y="5.75"
        width="84.5"
        height="84.5"
        rx="24.25"
        fill="none"
        stroke="#5738F5"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Ground shadow, then the glossy orb. */}
      <ellipse cx="48" cy="81" rx="23" ry="4.5" fill="#2E1065" opacity="0.16" />
      <circle cx="48" cy="46" r="30" fill={`url(#${orbId})`} />
      <circle
        cx="48"
        cy="46"
        r="29.25"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />

      <Glyph id={id} accent={palette.accent} />

      {/* Gloss highlight and one orbiting accent dot. */}
      <ellipse
        cx="36"
        cy="30"
        rx="13"
        ry="7"
        fill="#FFFFFF"
        opacity="0.5"
        transform="rotate(-24 36 30)"
      />
      <circle cx="76" cy="24" r="5" fill={palette.accent} />
      <circle cx="74.4" cy="22.4" r="1.6" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
}

export default CategoryArt;
