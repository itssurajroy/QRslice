import { isSafeUrl, safeUrl } from "./validation";
import type { Profile } from "./types";
import { PUBLIC_HOST } from "./validation";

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
    .replace(/&amp;/gi, "&")
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return "";
      }
    })
    .replace(/&#([0-9]+);?/gi, (_, dec) => {
      try {
        return String.fromCharCode(parseInt(dec, 10));
      } catch {
        return "";
      }
    });
}

/**
 * Strips script tags, style hijacking, unsafe iframes/objects, malformed tags, and event listeners.
 * Employs fixed-point iterative tag neutralization and entity-aware URI scheme auditing.
 */
export function sanitizeHtml(raw: string | null | undefined): string {
  if (!raw) return "";
  let clean = raw;

  // Repeatedly strip dangerous tags and content until fixed-point to defeat nested bypasses (e.g., <scr<script>ipt>)
  let prev = "";
  while (clean !== prev) {
    prev = clean;
    // Strip <script>...</script> and unclosed <script> tags
    clean = clean.replace(/<script\b[\s\S]*?(?:<\/script>|$)/gi, "");

    // Strip <style>...</style> and unclosed <style> tags to prevent host page style breakage
    clean = clean.replace(/<style\b[\s\S]*?(?:<\/style>|$)/gi, "");

    // Strip forbidden tags: iframe, embed, object, applet, base, meta, form, link, frame, frameset, noscript
    clean = clean.replace(
      /<\/?(iframe|embed|object|applet|base|meta|form|link|frame|frameset|noscript)\b[^>]*>/gi,
      "",
    );

    // Strip inline javascript/event listeners: onclick, onload, onerror, onmouseover, ontoggle, etc.
    // Handles space, slash separators, or direct tag-boundary placements
    clean = clean.replace(/(?:[\s/])on[a-zA-Z0-9_-]+(?:\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+))?/gi, "");
  }

  // Strip javascript:, vbscript:, file:, and non-image data: URI schemes in attributes (href, src, srcset, action, formaction, poster, data, xlink:href)
  // Handles HTML entity encoding, control character splitting, and prevents attribute corruption
  clean = clean.replace(
    /(href|src|srcset|action|formaction|poster|data|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr, qDouble, qSingle, unquoted) => {
      const val =
        qDouble !== undefined ? qDouble : qSingle !== undefined ? qSingle : unquoted || "";
      const decoded = decodeHtmlEntities(val);
      // eslint-disable-next-line no-control-regex
      const normalized = decoded.replace(/[\u0000-\u001F\u007F-\u009F\s]/g, "").toLowerCase();

      const isDangerous =
        normalized.startsWith("javascript:") ||
        normalized.startsWith("vbscript:") ||
        normalized.startsWith("file:") ||
        (normalized.startsWith("data:") && !normalized.startsWith("data:image/"));

      if (isDangerous) {
        return `${attr}="#"`;
      }
      return match;
    },
  );

  return clean.trim();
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
