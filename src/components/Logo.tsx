import { Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/site/useSiteSettings";

export interface LogoProps {
  className?: string;
  variant?: "full" | "icon" | "wordmark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  link?: boolean;
  inverted?: boolean;
}

/**
 * Official QRslice brand logo backed by static public/ image assets
 * (/logo.png for light surfaces, /logo-light.png for dark surfaces,
 * /icon.png for compact icon usage). Preserves the admin-managed logo
 * override when configured in Admin > Integrations & Site > Site.
 */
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

  const fullSrc = inverted ? "/logo-light.png" : "/logo.png";

  const content = customLogo ?? (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {variant === "icon" ? (
        <img
          src="/icon.png"
          alt="QRslice"
          width={iconPx}
          height={iconPx}
          style={{ height: iconPx, width: iconPx }}
          className="block shrink-0 rounded-lg object-contain"
        />
      ) : variant === "wordmark" ? (
        <span
          className={`inline-flex items-baseline font-extrabold leading-none tracking-[-0.035em] ${textSizes[size]}`}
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
      ) : (
        <img
          src={fullSrc}
          alt="QRslice"
          height={iconPx}
          style={{ height: iconPx, width: "auto" }}
          className="block max-w-[180px] object-contain"
        />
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
