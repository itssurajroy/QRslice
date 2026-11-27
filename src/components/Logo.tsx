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
 * Official QrSlice Brand Logo
 * Features the signature gradient ring 'Q' with interior QR matrix and cursor pointer slice,
 * paired with 'Qr' (midnight violet) and 'Slice' (electric violet) typography.
 */
export function Logo({
  className = "",
  variant = "full",
  size = "md",
  link = true,
  inverted = false,
}: LogoProps) {
  const iconSizes = {
    xs: 20,
    sm: 26,
    md: 32,
    lg: 40,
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
      {/* 1. Official QrSlice Q-Ring + Cursor Emblem */}
      {variant !== "wordmark" && (
        <img
          src="/logo-icon.png"
          alt="QrSlice Icon"
          width={iconPx}
          height={iconPx}
          className="flex-none object-contain drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
        />
      )}

      {/* 2. Official Wordmark: Qr (dark/white) + Slice (vibrant violet) */}
      {variant !== "icon" && (
        <span
          className={`inline-flex items-baseline font-black tracking-tight ${textSizes[size]} leading-none`}
        >
          <span className={inverted ? "text-white" : "text-slate-900"}>Qr</span>
          <span className={inverted ? "text-purple-300" : "text-violet-600"}>Slice</span>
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
