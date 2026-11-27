export const RESERVED_USERNAMES = [
  "admin",
  "support",
  "help",
  "api",
  "dashboard",
  "sign-in",
  "sign-up",
  "qrslice",
  "linktree",
  "pricing",
  "blog",
  "settings",
  "static",
  "public",
  "www",
  "features",
  "about",
  "tools",
];
const EXTRA_RESERVED = ["signin", "signup", "forgot-password", "reset-password"];

export type UsernameCheck = { ok: true } | { ok: false; message: string };

export function validateUsername(raw: string): UsernameCheck {
  const u = raw.trim();
  if (u.length < 3) return { ok: false, message: "Use at least 3 characters." };
  if (u.length > 30) return { ok: false, message: "Use 30 characters or fewer." };
  if (!/^[a-z0-9_]+$/.test(u))
    return { ok: false, message: "Only lowercase letters, numbers and underscore." };
  if (RESERVED_USERNAMES.includes(u) || EXTRA_RESERVED.includes(u))
    return { ok: false, message: "This username is reserved" };
  return { ok: true };
}

/** Allow https only (http on localhost), plus upi://pay and https://wa.me. Strictly blocks javascript:, data:, and vbscript:. */
export function isSafeUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const s = raw.trim();

  // Strip ASCII control characters and whitespace to detect obfuscated schemes
  // eslint-disable-next-line no-control-regex
  const stripped = s.replace(/[\u0000-\u001F\u007F-\u009F\s]/g, "").toLowerCase();
  if (
    /^(javascript|data|vbscript|file|blob):/i.test(stripped) ||
    /^(javascript|data|vbscript|file|blob):/i.test(s)
  ) {
    return false;
  }

  if (/^upi:\/\/pay\?/i.test(s)) return true;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return false;
  }
  if (u.protocol === "https:") return !!u.hostname;
  if (u.protocol === "http:") return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  return false;
}

/** Returns the URL if safe, else null. Used on render. */
export function safeUrl(raw: string | null | undefined): string | null {
  return isSafeUrl(raw) ? raw!.trim() : null;
}

export function isValidEmail(e: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e.trim());
}

export function isValidUpiId(v: string): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(v.trim());
}

export const MIN_RUPEES = 10;

export function validateRupees(
  v: number | string,
): { ok: true; value: number } | { ok: false; message: string } {
  const n = typeof v === "number" ? v : Number(String(v).trim());
  if (!Number.isFinite(n) || !Number.isInteger(n))
    return { ok: false, message: "Use whole rupees only." };
  if (n < MIN_RUPEES) return { ok: false, message: `Minimum is Rs.${MIN_RUPEES}.` };
  return { ok: true, value: n };
}

export function clickThroughRate(clicks: number, views: number): string {
  if (!views) return "0.0%";
  return `${((clicks / views) * 100).toFixed(1)}%`;
}

export function youtubeId(url: string | null | undefined): string | null {
  if (!url || !isSafeUrl(url)) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{6,})/);
      if (m) return m[2] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function upiPayLink(upiId: string, name: string, amount: number): string {
  const p = new URLSearchParams({ pa: upiId, pn: name || upiId, am: String(amount), cu: "INR" });
  return `upi://pay?${p.toString()}`;
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function validateImageFile(f: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(f.type)) return "Only JPG, PNG or WEBP images are allowed.";
  if (f.size > MAX_IMAGE_BYTES) return "Image must be 2 MB or smaller.";
  return null;
}

export const PUBLIC_HOST = "qrslice.com";
export function publicUrl(username: string) {
  return `https://${PUBLIC_HOST}/${username}`;
}

export {
  parseVideoUrl,
  parseAudioUrl,
  calculateCountdown,
  sanitizeHtml,
  generateProfileSchema,
} from "./media";
export type { ParsedVideo, ParsedAudio, CountdownResult } from "./media";
