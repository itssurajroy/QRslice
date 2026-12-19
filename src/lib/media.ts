import { isSafeUrl, safeUrl, PUBLIC_HOST } from "./validation";
import type { Profile } from "./types";

export interface ParsedVideo {
  provider: "youtube" | "vimeo" | "tiktok";
  id: string;
  embedUrl: string;
  aspectRatio: "16:9" | "9:16";
  isShort?: boolean;
}

export interface ParsedAudio {
  provider: "spotify" | "soundcloud" | "apple_music";
  embedUrl: string;
  height: number;
  title?: string;
}

export interface CountdownResult {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  totalMs: number;
}

/**
 * Parses and normalizes video URLs from YouTube, YouTube Shorts, Vimeo, and TikTok.
 */
export function parseVideoUrl(url: string | null | undefined): ParsedVideo | null {
  if (!url || !isSafeUrl(url)) return null;
  const trimmed = url.trim();

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^(www\.|m\.)/, "").toLowerCase();

    // YouTube Shorts: https://youtube.com/shorts/{id} or https://www.youtube.com/shorts/{id}
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const shortsMatch = u.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (shortsMatch && shortsMatch[1]) {
        return {
          provider: "youtube",
          id: shortsMatch[1],
          embedUrl: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}`,
          aspectRatio: "9:16",
          isShort: true,
        };
      }

      // Standard watch?v=
      const v = u.searchParams.get("v");
      if (v) {
        return {
          provider: "youtube",
          id: v,
          embedUrl: `https://www.youtube-nocookie.com/embed/${v}`,
          aspectRatio: "16:9",
          isShort: false,
        };
      }

      // /embed/{id} or /live/{id}
      const embedMatch = u.pathname.match(/^\/(embed|live)\/([a-zA-Z0-9_-]+)/);
      if (embedMatch && embedMatch[2]) {
        return {
          provider: "youtube",
          id: embedMatch[2],
          embedUrl: `https://www.youtube-nocookie.com/embed/${embedMatch[2]}`,
          aspectRatio: "16:9",
          isShort: false,
        };
      }
    }

    // youtu.be/{id}
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0]?.split("?")[0];
      if (id && id.length >= 6) {
        return {
          provider: "youtube",
          id,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
          aspectRatio: "16:9",
          isShort: false,
        };
      }
    }

    // Vimeo: vimeo.com/{id} or player.vimeo.com/video/{id}
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vimeoMatch = u.pathname.match(/(?:video\/|^|\/)(\d+)/);
      if (vimeoMatch && vimeoMatch[1]) {
        return {
          provider: "vimeo",
          id: vimeoMatch[1],
          embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
          aspectRatio: "16:9",
          isShort: false,
        };
      }
    }

    // TikTok: tiktok.com/@user/video/{id} or tiktok.com/embed/v2/{id} or m.tiktok.com/v/{id}
    if (host.includes("tiktok.com")) {
      const tiktokMatch = u.pathname.match(/(?:video\/|embed\/v2\/|\/v\/)(\d+)/);
      if (tiktokMatch && tiktokMatch[1]) {
        return {
          provider: "tiktok",
          id: tiktokMatch[1],
          embedUrl: `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`,
          aspectRatio: "9:16",
          isShort: true,
        };
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Parses and creates embed URLs for Spotify, SoundCloud, and Apple Music.
 */
export function parseAudioUrl(url: string | null | undefined): ParsedAudio | null {
  if (!url || !isSafeUrl(url)) return null;
  const trimmed = url.trim();

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^(www\.|m\.)/, "").toLowerCase();

    // Spotify: open.spotify.com/(track|album|playlist|artist|episode|show)/{id}
    if (host === "open.spotify.com") {
      const m = u.pathname.match(
        /^\/(?:intl-[a-z]+\/)?(track|album|playlist|artist|episode|show)\/([a-zA-Z0-9]+)/,
      );
      if (m && m[1] && m[2]) {
        const type = m[1];
        const id = m[2];
        const isCompact = type === "track" || type === "episode";
        return {
          provider: "spotify",
          embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
          height: isCompact ? 152 : 352,
        };
      }
    }

    // SoundCloud: soundcloud.com/{artist}/{track}
    if (host.includes("soundcloud.com")) {
      if (u.pathname && u.pathname.length > 3) {
        const cleanUrl = `${u.origin}${u.pathname}`;
        const embedUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(cleanUrl)}&color=%237c3aed&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
        return {
          provider: "soundcloud",
          embedUrl,
          height: 166,
        };
      }
    }

    // Apple Music: music.apple.com/...
    if (host.includes("music.apple.com")) {
      const embedUrl = trimmed.replace(
        /^https?:\/\/(?:www\.)?music\.apple\.com/,
        "https://embed.music.apple.com",
      );
      const isTrackInAlbum = u.searchParams.has("i");
      const isAlbumOrPlaylist =
        !isTrackInAlbum && (u.pathname.includes("/album/") || u.pathname.includes("/playlist/"));
      return {
        provider: "apple_music",
        embedUrl,
        height: isAlbumOrPlaylist ? 380 : 175,
      };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Live countdown calculation.
 */
export function calculateCountdown(
  target: string | Date | number,
  now: number = Date.now(),
): CountdownResult {
  let targetMs: number;
  if (typeof target === "number") {
    targetMs = target;
  } else if (target instanceof Date) {
    targetMs = target.getTime();
  } else {
    targetMs = new Date(target).getTime();
  }

  if (isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, totalMs: 0 };
  }

  const diff = targetMs - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, totalMs: 0 };
  }

  const seconds = Math.floor((diff / 1000) % 60);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, isExpired: false, totalMs: diff };
}

/**
 * Decodes HTML entities (named, decimal, and hex) within attribute values.
 */
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "\t")
    .replace(/&newline;/gi, "\n")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return "";
      try {
        return String.fromCodePoint(code);
      } catch {
        return "";
      }
    })
    .replace(/&#([0-9]+);?/gi, (_, dec) => {
      const code = parseInt(dec, 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return "";
      try {
        return String.fromCodePoint(code);
      } catch {
        return "";
      }
    });
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "code",
  "pre",
  "a",
  "div",
  "span",
  "img",
]);

const VOID_TAGS = new Set(["br", "img"]);

const SKIP_CONTENT_TAGS = new Set([
  "script",
  "style",
  "svg",
  "math",
  "noscript",
  "template",
  "textarea",
  "title",
  "xmp",
  "iframe",
  "object",
  "embed",
  "applet",
]);

interface ParsedTagResult {
  tagName: string;
  isClosing: boolean;
  selfClosing: boolean;
  attrs: Map<string, string>;
  endIndex: number;
  malformedLt: boolean;
}

function isTagNameChar(ch: string): boolean {
  return /[a-zA-Z0-9:-]/.test(ch);
}

function isSpaceOrSlash(ch: string): boolean {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "/";
}

function parseTagAt(input: string, startLt: number): ParsedTagResult | null {
  const len = input.length;
  let idx = startLt + 1;
  if (idx >= len) return null;

  let isClosing = false;
  if (input[idx] === "/") {
    isClosing = true;
    idx++;
  }

  if (idx >= len || !/[a-zA-Z]/.test(input[idx]!)) {
    return null;
  }

  const nameStart = idx;
  while (idx < len && isTagNameChar(input[idx]!)) {
    idx++;
  }
  const tagName = input.slice(nameStart, idx).toLowerCase();
  const attrs = new Map<string, string>();
  let selfClosing = false;

  while (idx < len) {
    const ch = input[idx]!;
    if (ch === "<") {
      // Nested '<' inside unquoted tag header indicates malformed tag smuggling
      return {
        tagName,
        isClosing,
        selfClosing: false,
        attrs,
        endIndex: idx,
        malformedLt: true,
      };
    }
    if (ch === ">") {
      return {
        tagName,
        isClosing,
        selfClosing,
        attrs,
        endIndex: idx + 1,
        malformedLt: false,
      };
    }
    if (ch === "/") {
      selfClosing = true;
      idx++;
      continue;
    }
    if (/\s/.test(ch)) {
      idx++;
      continue;
    }
    // Control chars in attribute separator position
    if (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127) {
      idx++;
      continue;
    }

    // Parse attribute name
    selfClosing = false;
    const attrStart = idx;
    while (
      idx < len &&
      input[idx] !== "=" &&
      input[idx] !== ">" &&
      input[idx] !== "<" &&
      !isSpaceOrSlash(input[idx]!)
    ) {
      idx++;
    }
    const rawAttrName = input.slice(attrStart, idx);

    // Skip whitespace before '='
    while (idx < len && (/\s/.test(input[idx]!) || input.charCodeAt(idx) < 32)) {
      idx++;
    }

    let attrVal = "";
    if (idx < len && input[idx] === "=") {
      idx++;
      while (idx < len && (/\s/.test(input[idx]!) || input.charCodeAt(idx) < 32)) {
        idx++;
      }
      if (idx < len) {
        const quote = input[idx];
        if (quote === '"' || quote === "'") {
          idx++;
          const valStart = idx;
          while (idx < len && input[idx] !== quote) {
            idx++;
          }
          attrVal = input.slice(valStart, idx);
          if (idx < len && input[idx] === quote) idx++;
        } else {
          const valStart = idx;
          while (idx < len && !/\s/.test(input[idx]!) && input[idx] !== ">" && input[idx] !== "<") {
            idx++;
          }
          attrVal = input.slice(valStart, idx);
        }
      }
    }

    // Normalize attribute name (strip entities/control chars) before checking
    const normAttrName = decodeHtmlEntities(rawAttrName)
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0020\u007F-\u009F]/g, "")
      .toLowerCase();

    if (normAttrName && !attrs.has(normAttrName)) {
      attrs.set(normAttrName, attrVal);
    }
  }

  return null;
}

function findClosingTagEnd(input: string, fromIndex: number, tagName: string): number {
  const len = input.length;
  let depth = 1;
  let cursor = fromIndex;

  while (cursor < len) {
    const nextLt = input.indexOf("<", cursor);
    if (nextLt === -1) return len;

    if (input.startsWith("<!--", nextLt)) {
      const commentEnd = input.indexOf("-->", nextLt + 4);
      cursor = commentEnd === -1 ? len : commentEnd + 3;
      continue;
    }

    const parsed = parseTagAt(input, nextLt);
    if (!parsed || parsed.malformedLt) {
      cursor = nextLt + 1;
      continue;
    }

    if (parsed.tagName === tagName) {
      if (parsed.isClosing) {
        depth--;
        if (depth <= 0) return parsed.endIndex;
      } else if (!parsed.selfClosing) {
        depth++;
      }
    }
    cursor = parsed.endIndex;
  }

  return len;
}

/**
 * Strict allowlist HTML tokenizer/sanitizer.
 * Strips <script>, <svg>, <iframe>, <object>, <embed>, <style>, style="...",
 * on* event handlers (including whitespace/control-char/entity obfuscations),
 * and javascript:/vbscript:/data:/file:/blob: URIs while preserving safe rich text.
 */
export function sanitizeHtml(raw: string | null | undefined): string {
  if (!raw) return "";

  // Remove null bytes upfront to neutralize split-tag / split-scheme tricks
  const input = raw.split("\0").join("");
  const len = input.length;
  const out: string[] = [];
  let i = 0;

  while (i < len) {
    const lt = input.indexOf("<", i);
    if (lt === -1) {
      out.push(input.slice(i));
      break;
    }

    if (lt > i) {
      out.push(input.slice(i, lt));
    }

    // Strip HTML comments
    if (input.startsWith("<!--", lt)) {
      const commentEnd = input.indexOf("-->", lt + 4);
      i = commentEnd === -1 ? len : commentEnd + 3;
      continue;
    }

    // Strip declarations / processing instructions (<!DOCTYPE ...>, <?xml ...>)
    if (input[lt + 1] === "!" || input[lt + 1] === "?") {
      const gt = input.indexOf(">", lt + 2);
      i = gt === -1 ? len : gt + 1;
      continue;
    }

    const parsed = parseTagAt(input, lt);
    if (!parsed) {
      // Unclosed or non-tag '<': escape as '&lt;' so text cannot reform tags
      if (lt + 1 < len && (input[lt + 1] === "/" || /[a-zA-Z]/.test(input[lt + 1]!))) {
        // Incomplete tag extending to EOF: drop
        break;
      }
      out.push("&lt;");
      i = lt + 1;
      continue;
    }

    if (parsed.malformedLt) {
      out.push("&lt;");
      i = lt + 1;
      continue;
    }

    const { tagName, isClosing, selfClosing, attrs, endIndex } = parsed;

    if (!isClosing && SKIP_CONTENT_TAGS.has(tagName)) {
      i = selfClosing ? endIndex : findClosingTagEnd(input, endIndex, tagName);
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) {
      // Drop non-allowlisted tag wrapper while keeping safe inner text
      i = endIndex;
      continue;
    }

    if (isClosing) {
      if (!VOID_TAGS.has(tagName)) {
        out.push(`</${tagName}>`);
      }
      i = endIndex;
      continue;
    }

    if (tagName === "img") {
      const rawSrc = attrs.get("src");
      let safeSrc: string | null = null;

      if (rawSrc !== undefined) {
        // Decode entities and strip ASCII control chars before validating URL
        const decodedSrc = decodeHtmlEntities(rawSrc)
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
          .trim();
        safeSrc = safeUrl(decodedSrc);
      }

      if (!safeSrc) {
        i = endIndex;
        continue;
      }

      const attrParts: string[] = [`src="${escapeAttr(safeSrc)}"`];
      const rawAlt = attrs.get("alt");
      if (rawAlt !== undefined) {
        const alt = decodeHtmlEntities(rawAlt)
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
          .trim();
        if (alt) {
          attrParts.push(`alt="${escapeAttr(alt)}"`);
        }
      }

      out.push(`<img ${attrParts.join(" ")}>`);
      i = endIndex;
      continue;
    }

    if (VOID_TAGS.has(tagName)) {
      out.push(`<${tagName}>`);
      i = endIndex;
      continue;
    }

    if (tagName === "div" || tagName === "span") {
      const attrParts: string[] = [];
      for (const [attrName, attrVal] of attrs) {
        if (attrName === "class") {
          const cleanClass = decodeHtmlEntities(attrVal)
            // eslint-disable-next-line no-control-regex
            .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
            .trim();
          if (cleanClass) {
            attrParts.push(`class="${escapeAttr(cleanClass)}"`);
          }
        } else if (/^data-[a-z0-9-]+$/.test(attrName)) {
          const cleanVal = decodeHtmlEntities(attrVal)
            // eslint-disable-next-line no-control-regex
            .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
            .trim();
          attrParts.push(`${attrName}="${escapeAttr(cleanVal)}"`);
        }
      }

      out.push(attrParts.length > 0 ? `<${tagName} ${attrParts.join(" ")}>` : `<${tagName}>`);
      i = endIndex;
      continue;
    }

    if (tagName === "a") {
      const rawHref = attrs.get("href");
      let safeHref: string | null = null;

      if (rawHref !== undefined) {
        // Decode entities and strip ASCII control chars before validating URL
        const decodedHref = decodeHtmlEntities(rawHref)
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
          .trim();
        safeHref = safeUrl(decodedHref);
      }

      const attrParts: string[] = [];
      if (safeHref) {
        attrParts.push(`href="${escapeAttr(safeHref)}"`);
        attrParts.push('rel="noopener noreferrer"');
        const target = attrs.get("target")?.trim().toLowerCase();
        if (target === "_blank" || target === "_self") {
          attrParts.push(`target="${target}"`);
        }
      }

      const title = attrs.get("title")?.trim();
      if (title) {
        attrParts.push(`title="${escapeAttr(decodeHtmlEntities(title))}"`);
      }

      out.push(attrParts.length > 0 ? `<a ${attrParts.join(" ")}>` : "<a>");
      i = endIndex;
      continue;
    }

    // All other allowlisted rich-text tags emit with zero attributes (blocks style, on*, etc.)
    out.push(`<${tagName}>`);
    i = endIndex;
  }

  return out.join("").trim();
}

/**
 * Generates Schema.org JSON-LD ProfilePage + Person structured data for public creator pages.
 */
export function generateProfileSchema(
  profile: Omit<Profile, "user_id">,
  baseUrl: string = PUBLIC_HOST,
) {
  const host =
    baseUrl.startsWith("http://") || baseUrl.startsWith("https://")
      ? baseUrl
      : `https://${baseUrl}`;
  const profileUrl = `${host}/${profile.username}`;
  const sameAs = [profile.instagram, profile.youtube, profile.x_url, profile.linkedin]
    .map(safeUrl)
    .filter(Boolean) as string[];
  const avatar = safeUrl(profile.avatar_url);

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateCreated: profile.created_at,
    dateModified: profile.updated_at,
    mainEntity: {
      "@type": "Person",
      name: profile.display_name || profile.username,
      alternateName: `@${profile.username}`,
      identifier: profile.username,
      ...(profile.bio ? { description: profile.bio } : {}),
      ...(avatar ? { image: avatar } : {}),
      url: profileUrl,
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  };
}
