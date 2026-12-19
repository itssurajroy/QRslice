import { Link } from "@tanstack/react-router";
import React from "react";

export interface LogoProps {
  className?: string;
  variant?: "full" | "icon" | "wordmark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  link?: boolean;
  inverted?: boolean;
}

/**
 * Official QRslice Brand Logo
 * Features the signature purple-gradient ring 'Q' with interior QR matrix and cursor pointer slice,
 * paired with 'QR' (dark indigo / white) and 'slice' (electric purple) wordmark typography.
 */
export function Logo({
  className = "",
  variant = "full",
  size = "md",
  link = true,
  inverted = false,
}: LogoProps) {
  const iconSizes = {
    xs: 24,
    sm: 30,
    md: 36,
    lg: 42,
    xl: 52,
  };

  const textSizes = {
    xs: "text-base",
    sm: "text-lg",
    md: "text-xl sm:text-[22px]",
    lg: "text-2xl sm:text-[26px]",
    xl: "text-3xl sm:text-[34px]",
  };

  const iconPx = iconSizes[size];

  const content = (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* 1. Official QRslice Icon Emblem (transparent) */}
      {variant !== "wordmark" && (
        <span
          className="inline-flex flex-none items-center justify-center rounded-lg"
          style={{ width: iconPx, height: iconPx }}
        >
          <img
            src="/logo-icon-only-transparent.png"
            alt="QRslice"
            width={iconPx}
            height={iconPx}
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
          />
        </span>
      )}

      {/* 2. Official Wordmark: QR (dark indigo / white) + slice (primary purple) */}
      {variant !== "icon" && (
        <span
          className={`inline-flex items-baseline font-extrabold tracking-tight ${textSizes[size]} leading-none`}
        >
          <span className={inverted ? "text-white" : "text-[#17142B]"}>QR</span>
          <span className={inverted ? "text-purple-300" : "text-[#5738F5]"}>slice</span>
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
      aria-label="QRslice Homepage"
      className="group inline-flex items-center transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
    >
      {content}
    </Link>
  );
}

export default Logo;
