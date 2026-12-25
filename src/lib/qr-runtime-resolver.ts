/**
 * Composable runtime evaluator for /r/$code dynamic QR redirects (Phases 3-5):
 * 1. Access controls (inactive, expired, one_time, max_scans, salted SHA-256 password)
 * 2. Geo, device (mobile/desktop), and A/B split targeting
 * 3. Safe UTM parameter appending
 * 4. Final public http/https URL safety guard (blocks javascript:, data:, localhost)
 */
import { evaluateQrAccess, type QrAccessDecision, type QrAccessPolicy } from "./qr-access-controls";
import { isSafeHttpUrl } from "./qr-bulk-csv";
import { resolveTargetedDestination, type QrRedirectRules } from "./qr-targeting";
import { appendUtmParams } from "./qr-tracking";

export interface QrRuntimeInput extends QrAccessPolicy {
  defaultDestination: string;
  redirectRules?: QrRedirectRules | null;
  utm?: { source?: string; medium?: string; campaign?: string };
}

export interface QrRuntimeContext {
  now?: Date;
  passwordVerified?: boolean;
  country?: string | null;
  isMobile?: boolean;
  random?: number;
}

export type QrRuntimeResult =
  | { allowed: true; destinationUrl: string }
  | {
      allowed: false;
      reason: Extract<QrAccessDecision, { allowed: false }>["reason"] | "unsafe_url";
    };

/**
 * Constant-time-style comparison for salted SHA-256 hashes formatted as `${salt}:${hexHash}`.
 */
export async function verifySaltedSha256Password(
  password: string,
  stored: string | null | undefined,
): Promise<boolean> {
  if (!stored || !password) return false;
  const sep = stored.indexOf(":");
  if (sep <= 0) return false;
  const salt = stored.slice(0, sep);
  const expected = stored.slice(sep + 1);
  if (!expected) return false;

  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (actual.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function evaluateAndResolveQr(
  input: QrRuntimeInput,
  ctx: QrRuntimeContext = {},
): QrRuntimeResult {
  const access = evaluateQrAccess(input, {
    now: ctx.now,
    passwordVerified: ctx.passwordVerified,
  });
  if (!access.allowed) return access;

  const targeted = resolveTargetedDestination(input.defaultDestination, input.redirectRules, {
    country: ctx.country,
    isMobile: ctx.isMobile,
    random: ctx.random,
  });

  const withUtm = input.utm ? appendUtmParams(targeted, input.utm) : targeted;
  if (!isSafeHttpUrl(withUtm)) {
    return { allowed: false, reason: "unsafe_url" };
  }

  return { allowed: true, destinationUrl: withUtm };
}
