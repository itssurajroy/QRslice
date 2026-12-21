import { Link } from "@tanstack/react-router";
import React, { useId } from "react";
import { useSiteSettings } from "@/components/site/useSiteSettings";

export interface LogoProps {
  className?: string;
  variant?: "full" | "icon" | "wordmark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  link?: boolean;
  inverted?: boolean;
}

/**
 * Official QRslice brand logo, drawn as a crisp inline SVG so it stays
 * sharp and rich at every size instead of turning to mush like a scaled
 * raster at header size.
 *
 * Identity (locked): glossy violet-to-magenta gradient Q ring, a complete
 * intact QR code inside the white centre (never sliced or cut), and the
 * cursor pointer at the lower right completing the Q tail. Wordmark is
 * always exactly "QRslice" with no tagline.
 *
 * The QR modules are deliberately bold and simplified so the mark still
 * reads clearly at 24-32px.
 */
function LogoMark({ px, inverted }: { px: number; inverted: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ringId = `qs-ring-${uid}`;
  const cursorId = `qs-cursor-${uid}`;
  const discId = `qs-disc-${uid}`;
  const shadowId = `qs-shadow-${uid}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className="block h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.05] group-hover:-rotate-2"
      style={{
        filter: inverted
          ? "drop-shadow(0 8px 20px rgba(217,70,239,0.45))"
          : "drop-shadow(0 8px 18px rgba(87,56,245,0.38))",
      }}
    >
      <defs>
        <linearGradient id={ringId} x1="6" y1="4" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="38%" stopColor="#5738F5" />
          <stop offset="72%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#D946EF" />
        </linearGradient>
        <linearGradient
          id={cursorId}
          x1="38"
          y1="36"
          x2="58"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="55%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#D946EF" />
        </linearGradient>
        <radialGradient id={discId} cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FBFAFF" />
          <stop offset="100%" stopColor="#EEEAFE" />
        </radialGradient>
        <filter id={shadowId} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx="0"
            dy="2.5"
            stdDeviation="2.2"
            floodColor="#2E1065"
            floodOpacity="0.35"
          />
        </filter>
      </defs>

      {/* Glossy Q ring */}
      <circle cx="29" cy="29" r="21.5" fill="none" stroke={`url(#${ringId})`} strokeWidth="11" />
      {/* Inner depth line so the ring reads as a polished torus, not a flat stroke */}
      <circle
        cx="29"
        cy="29"
        r="16.4"
        fill="none"
        stroke="#2E1065"
        strokeOpacity="0.18"
        strokeWidth="1.6"
      />
      {/* Specular highlight sweeping the top of the ring */}
      <path
        d="M12.5 19.5 A19.5 19.5 0 0 1 34 9.8"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.75"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M10.8 26 A19.5 19.5 0 0 1 14.5 15.5"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* White centre disc holding the intact QR code */}
      <circle cx="29" cy="29" r="15.6" fill={`url(#${discId})`} />

      {/* Intact QR modules: bold finder square plus chunky data modules */}
      <g fill="#3B0764">
        <rect x="18.2" y="18.2" width="9.6" height="9.6" rx="2" />
        <rect x="32.4" y="18.2" width="4.4" height="4.4" rx="1" />
        <rect x="38.6" y="18.2" width="4.4" height="4.4" rx="1" />
        <rect x="32.4" y="24.4" width="4.4" height="4.4" rx="1" />
        <rect x="18.2" y="32.4" width="4.4" height="4.4" rx="1" />
        <rect x="24.4" y="32.4" width="4.4" height="4.4" rx="1" />
        <rect x="30.6" y="30.6" width="4.4" height="4.4" rx="1" />
        <rect x="18.2" y="38.6" width="4.4" height="4.4" rx="1" />
        <rect x="30.6" y="38.6" width="4.4" height="4.4" rx="1" />
        <rect x="36.8" y="36.8" width="4.4" height="4.4" rx="1" />
      </g>
      <rect x="21" y="21" width="4" height="4" rx="1" fill="#FFFFFF" />

      {/* Cursor pointer completing the Q tail at the lower right */}
      <path
        d="M38.5 36.5 L57 49.5 L48.8 51.2 L52.6 59.2 L47.4 61.6 L43.6 53.8 L37.8 58.4 Z"
        fill={`url(#${cursorId})`}
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
        filter={`url(#${shadowId})`}
      />
      {/* Cursor gloss */}
      <path d="M41.5 41 L52 48.4 L47.6 49.4 Z" fill="#FFFFFF" fillOpacity="0.35" />
    </svg>
  );
}

export function Logo({
  className = "",
  variant = "full",
  size = "md",
  link = true,
  inverted = false,
}: LogoProps) {
  const iconSizes = {
    xs: 28,
    sm: 34,
    md: 42,
    lg: 50,
    xl: 60,
  };

  const textSizes = {
    xs: "text-[17px]",
    sm: "text-[19px]",
    md: "text-[23px] sm:text-[25px]",
    lg: "text-[27px] sm:text-[29px]",
    xl: "text-[33px] sm:text-[37px]",
  };

  const iconPx = iconSizes[size];
  // Admin-managed logo (Admin > Integrations & Site > Site). Empty URL
  // keeps the built-in QRslice mark below, unchanged.
  const { site } = useSiteSettings();
  const customLogo = site.logoUrl ? (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={site.logoUrl}
        alt={site.siteName}
        style={{ height: iconPx, width: "auto" }}
        className="block max-w-[180px] object-contain"
      />
      {variant === "full" ? (
        <span
          className={`font-extrabold leading-none tracking-[-0.035em] ${textSizes[size]} ${inverted ? "text-white" : "text-[#17142B]"}`}
        >
          {site.siteName}
        </span>
      ) : null}
    </span>
  ) : null;

  const content = customLogo ?? (
    <span
      className={`inline-flex items-center gap-2.5 select-none normal-case [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif] ${className}`}
    >
      {variant === "icon" && <span className="sr-only">QRslice</span>}
      {variant !== "wordmark" && (
        <span
          className="relative inline-flex flex-none items-center justify-center"
          style={{ width: iconPx, height: iconPx }}
        >
          {/* Soft violet halo behind the mark for a premium glow */}
          <span
            aria-hidden="true"
            className={`absolute inset-1 rounded-full blur-md ${
              inverted ? "bg-fuchsia-500/40" : "bg-[#5738F5]/25"
            }`}
          />
          <span className="relative block h-full w-full">
            <LogoMark px={iconPx} inverted={inverted} />
          </span>
        </span>
      )}

      {/* Wordmark: QR in ink or white, slice in a violet-to-magenta gradient */}
      {variant !== "icon" && (
        <span
          className={`inline-flex items-baseline font-extrabold normal-case leading-none tracking-[-0.035em] ${textSizes[size]}`}
        >
          <span className={inverted ? "text-white" : "text-[#17142B]"}>QR</span>
          <span
            className={
              inverted
                ? "bg-gradient-to-r from-[#C4B5FD] via-[#E9D5FF] to-[#F0ABFC] bg-clip-text text-transparent"
                : "bg-gradient-to-r from-[#5738F5] via-[#7C3AED] to-[#D946EF] bg-clip-text text-transparent"
            }
          >
            slice
          </span>
        </span>
      )}
    </span>
  );

  if (!link) {
    return content;
  }

  return (
    <Link
      to="/"
      aria-label="QRslice — home"
      className="group inline-flex items-center rounded-full transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60"
    >
      {content}
    </Link>
  );
}

export default Logo;
