export const RESERVED_USERNAMES = [
  "admin",
  "moderator",
  "support",
  "help",
  "api",
  "auth",
  "dashboard",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "login",
  "logout",
  "forgot-password",
  "reset-password",
  "qrslice",
  "linktree",
  "pricing",
  "features",
  "about",
  "contact",
  "blog",
  "tools",
  "terms",
  "privacy",
  "refund-policy",
  "cookie-policy",
  "settings",
  "static",
  "public",
  "www",
  "media-kit",
  "store",
  "r",
  "s",
  "d",
];

const RESERVED_SET = new Set(RESERVED_USERNAMES);

export type UsernameCheck = { ok: true } | { ok: false; message: string };

export function validateUsername(raw: string): UsernameCheck {
  const u = raw.trim();
  if (u.length < 3) return { ok: false, message: "Use at least 3 characters." };
  if (u.length > 30) return { ok: false, message: "Use 30 characters or fewer." };
  if (!/^[a-z0-9_]+$/.test(u))
    return { ok: false, message: "Only lowercase letters, numbers and underscore." };
  if (RESERVED_SET.has(u)) return { ok: false, message: "This username is reserved" };
  return { ok: true };
}

function parseIpv6Segments(ip: string): number[] | null {
  if (!ip.includes(":") || ip.includes("%")) return null;
  const parts = ip.split("::");
  if (parts.length > 2) return null;

  const parseSide = (side: string, allowIpv4: boolean): number[] | null => {
    if (!side) return [];
    const tokens = side.split(":");
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]!;
      if (i === tokens.length - 1 && allowIpv4 && token.includes(".")) {
        const m = token.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (!m) return null;
        const a = Number(m[1]);
        const b = Number(m[2]);
        const c = Number(m[3]);
        const d = Number(m[4]);
        if (a > 255 || b > 255 || c > 255 || d > 255) return null;
        out.push((a << 8) | b, (c << 8) | d);
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(token)) return null;
        out.push(parseInt(token, 16));
      }
    }
    return out;
  };

  if (parts.length === 1) {
    const segs = parseSide(parts[0]!, true);
    return segs && segs.length === 8 ? segs : null;
  }

  const left = parseSide(parts[0]!, false);
  const right = parseSide(parts[1]!, true);
  if (!left || !right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isBlockedPrivateOrMetadataHost(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/\.+$/, "")
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (!host) return true;

  if (
    host === "localhost" ||
    host === "metadata.google.internal" ||
    host.endsWith(".internal") ||
    host.endsWith(".local")
  ) {
    return true;
  }

  // IPv6 checks using expanded 16-bit segments
  if (host.includes(":")) {
    const segs = parseIpv6Segments(host);
    if (!segs) return true;

    // ::/96 (unspecified ::, loopback ::1, and IPv4-compatible IPv6 addresses)
    if (
      segs[0] === 0 &&
      segs[1] === 0 &&
      segs[2] === 0 &&
      segs[3] === 0 &&
      segs[4] === 0 &&
      segs[5] === 0
    ) {
      return true;
    }

    // ::ffff:0:0/96 (IPv4-mapped IPv6)
    if (
      segs[0] === 0 &&
      segs[1] === 0 &&
      segs[2] === 0 &&
      segs[3] === 0 &&
      segs[4] === 0 &&
      segs[5] === 0xffff
    ) {
      return true;
    }

    // ::ffff:0:0:0/96 (IPv4-translated)
    if (
      segs[0] === 0 &&
      segs[1] === 0 &&
      segs[2] === 0 &&
      segs[3] === 0 &&
      segs[4] === 0xffff &&
      segs[5] === 0
    ) {
      return true;
    }

    // 64:ff9b::/96 (NAT64 well-known prefix)
    if (
      segs[0] === 0x0064 &&
      segs[1] === 0xff9b &&
      segs[2] === 0 &&
      segs[3] === 0 &&
      segs[4] === 0 &&
      segs[5] === 0
    ) {
      return true;
    }

    // 64:ff9b:1::/48 (NAT64 local-use prefix)
    if (segs[0] === 0x0064 && segs[1] === 0xff9b && segs[2] === 0x0001) {
      return true;
    }

    // 2002::/16 (6to4 tunneling)
    if (segs[0] === 0x2002) {
      return true;
    }

    // 100::/64 (discard-only)
    if (segs[0] === 0x0100 && segs[1] === 0 && segs[2] === 0 && segs[3] === 0) {
      return true;
    }

    // fc00::/7 (ULA), fe80::/10 (link-local), ff00::/8 (multicast)
    const first = segs[0]!;
    if ((first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00) {
      return true;
    }

    return false;
  }

  // IPv4 dotted quad (WHATWG URL normalizes decimal/octal/hex IPv4 into dotted quad)
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    const d = Number(ipv4[4]);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
    if (a === 127) return true; // 127.0.0.0/8 (loopback)
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a >= 224) return true; // Multicast & reserved
  }

  return false;
}

/**
 * Allow https:// public URLs (blocking private/RFC1918/link-local/metadata/loopback IPs),
 * http://localhost and http://127.0.0.1 for local dev, and upi://pay?... links.
 * Strictly blocks javascript:, data:, vbscript:, file:, blob:, and URLs with userinfo.
 */
export function isSafeUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const s = raw.trim();
  if (!s) return false;

  // Reject any embedded ASCII control characters before URL parsing
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F-\u009F]/.test(s)) return false;

  // Strip whitespace to detect obfuscated schemes
  const compact = s.replace(/\s/g, "").toLowerCase();
  if (/^(javascript|data|vbscript|file|blob):/i.test(compact)) {
    return false;
  }

  if (/^upi:\/\/pay\?/i.test(s)) return true;

  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return false;
  }

  // Reject URLs containing userinfo (username or password) everywhere
  if (u.username || u.password) {
    return false;
  }

  if (u.protocol === "http:") {
    return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  }

  if (u.protocol === "https:") {
    return Boolean(u.hostname) && !isBlockedPrivateOrMetadataHost(u.hostname);
  }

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
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(v.trim());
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
export function publicUrl(username: string): string {
  const clean = username.trim().replace(/^\/+/, "");
  return `https://${PUBLIC_HOST}/${clean}`;
}

export {
  parseVideoUrl,
  parseAudioUrl,
  calculateCountdown,
  sanitizeHtml,
  generateProfileSchema,
} from "./media";
export type { ParsedVideo, ParsedAudio, CountdownResult } from "./media";
