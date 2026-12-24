/**
 * Phase 4: Geo, device (mobile/desktop), and A/B split redirect resolver.
 * Falls back safely to defaultDestination if no rule matches or URL is invalid.
 */
import { isSafeHttpUrl } from "./qr-bulk-csv";

export interface QrAbVariant {
  url: string;
  weight: number;
}

export interface QrRedirectRules {
  mobileUrl?: string;
  desktopUrl?: string;
  geoUrls?: Record<string, string>; // ISO-3166 alpha-2 uppercase, e.g. "IN", "US"
  abVariants?: QrAbVariant[];
}

export function resolveTargetedDestination(
  defaultDestination: string,
  rules: QrRedirectRules | null | undefined,
  ctx: { country?: string | null; isMobile?: boolean; random?: number } = {},
): string {
  if (!rules) return defaultDestination;

  if (ctx.country && rules.geoUrls) {
    const geoTarget = rules.geoUrls[ctx.country.toUpperCase()];
    if (geoTarget && isSafeHttpUrl(geoTarget)) return geoTarget;
  }

  if (ctx.isMobile === true && rules.mobileUrl && isSafeHttpUrl(rules.mobileUrl)) {
    return rules.mobileUrl;
  }
  if (ctx.isMobile === false && rules.desktopUrl && isSafeHttpUrl(rules.desktopUrl)) {
    return rules.desktopUrl;
  }

  if (rules.abVariants && rules.abVariants.length > 0) {
    const valid = rules.abVariants.filter((v) => v.weight > 0 && isSafeHttpUrl(v.url));
    const total = valid.reduce((sum, v) => sum + v.weight, 0);
    if (total > 0) {
      const r = Math.max(0, Math.min(0.999999, ctx.random ?? Math.random())) * total;
      let acc = 0;
      for (const v of valid) {
        acc += v.weight;
        if (r < acc) return v.url;
      }
    }
  }

  return defaultDestination;
}
