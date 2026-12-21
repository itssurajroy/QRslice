import { validateQrUrlInput } from "./validation";

/**
 * Parsers for the link-type QR tools (YouTube, Spotify, Google Forms, ...).
 *
 * Every parser accepts what a user realistically pastes — a bare handle, an
 * @handle, or a full profile/content link — validates it against that
 * platform's own rules (canonical host + path shape + handle charset), and
 * returns the one canonical payload the QR should encode. Anything that
 * does not match the platform is rejected with a specific message instead
 * of silently encoding a wrong or look-alike destination.
 *
 * URL payloads are additionally screened through validateQrUrlInput, so a
 * payload is always a clean public https address. The three non-URL
 * payloads (SMS, crypto payment, secret message) are validated by their
 * own format rules and never pass through the URL validator.
 */

export type LinkParseResult =
  { ok: true; payload: string; display: string } | { ok: false; error: string };

const fail = (error: string): LinkParseResult => ({ ok: false, error });

function urlPayload(url: string, display?: string): LinkParseResult {
  const check = validateQrUrlInput(url);
  if (!check.ok) return fail("That link could not be verified as a safe public address.");
  return { ok: true, payload: check.url, display: display ?? check.url.replace(/^https:\/\//, "") };
}

/** Parse a pasted link into a URL, tolerating a missing scheme. Null if not a link. */
function asUrl(raw: string): URL | null {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return null;
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
}

function hostIs(url: URL, ...hosts: string[]): boolean {
  const host = url.hostname
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/^m\./, "");
  return hosts.includes(host);
}

function pathParts(url: URL): string[] {
  return url.pathname
    .split("/")
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));
}

/** Strip a leading @ and surrounding slashes from a bare handle. */
function bareHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, "")
    .replace(/^\/+|\/+$/g, "");
}

// ---------------------------------------------------------------- social

/** Keep a valid start-time (t=90 or t=1m30s); drop every other parameter. */
function youtubeTimestamp(url: URL): string {
  const t = url.searchParams.get("t") ?? "";
  return /^(\d+|(?:\d+h)?(?:\d+m)?\d+s)$/.test(t) ? `&t=${t}` : "";
}

export function parseYouTube(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Enter your channel handle, for example @yourchannel, or paste a video link.");
  const url = asUrl(value);
  if (url && (hostIs(url, "youtube.com", "music.youtube.com") || hostIs(url, "youtu.be"))) {
    const parts = pathParts(url);
    if (hostIs(url, "youtu.be")) {
      const id = parts[0] ?? "";
      if (!/^[\w-]{11}$/.test(id))
        return fail("That youtu.be link does not contain a valid 11-character video ID.");
      const t = youtubeTimestamp(url);
      return urlPayload(
        `https://www.youtube.com/watch?v=${id}${t}`,
        `youtube.com/watch?v=${id}${t}`,
      );
    }
    if (parts[0]?.startsWith("@")) {
      const handle = parts[0].slice(1);
      if (!/^[\w.-]{3,30}$/.test(handle))
        return fail(
          "YouTube handles are 3-30 characters of letters, numbers, dots, dashes and underscores.",
        );
      return urlPayload(`https://www.youtube.com/@${handle}`, `youtube.com/@${handle}`);
    }
    if (parts[0] === "channel" && /^UC[\w-]{22}$/.test(parts[1] ?? "")) {
      return urlPayload(
        `https://www.youtube.com/channel/${parts[1]}`,
        `youtube.com/channel/${parts[1]}`,
      );
    }
    if (parts[0] === "watch") {
      const id = url.searchParams.get("v") ?? "";
      if (!/^[\w-]{11}$/.test(id))
        return fail("That watch link is missing a valid video ID (the v= part).");
      const t = youtubeTimestamp(url);
      return urlPayload(
        `https://www.youtube.com/watch?v=${id}${t}`,
        `youtube.com/watch?v=${id}${t}`,
      );
    }
    if (parts[0] === "live" && /^[\w-]{11}$/.test(parts[1] ?? "")) {
      return urlPayload(`https://www.youtube.com/live/${parts[1]}`, `youtube.com/live/${parts[1]}`);
    }
    if ((parts[0] === "c" || parts[0] === "user") && /^[\w.-]{3,100}$/.test(parts[1] ?? "")) {
      // Legacy custom/username channel addresses still resolve on YouTube.
      return urlPayload(
        `https://www.youtube.com/${parts[0]}/${parts[1]}`,
        `youtube.com/${parts[0]}/${parts[1]}`,
      );
    }
    if (parts[0] === "playlist") {
      const list = url.searchParams.get("list") ?? "";
      if (!/^[\w-]{10,}$/.test(list))
        return fail("That playlist link is missing a valid playlist ID (the list= part).");
      return urlPayload(`https://www.youtube.com/playlist?list=${list}`, "youtube.com/playlist");
    }
    if (parts[0] === "shorts" && /^[\w-]{11}$/.test(parts[1] ?? "")) {
      return urlPayload(
        `https://www.youtube.com/shorts/${parts[1]}`,
        `youtube.com/shorts/${parts[1]}`,
      );
    }
    return fail("Paste a channel (@handle), video, Shorts or playlist link from youtube.com.");
  }
  const handle = bareHandle(value);
  if (!/^[\w.-]{3,30}$/.test(handle) || handle.startsWith(".") || handle.endsWith(".")) {
    return fail(
      "Enter a channel handle of 3-30 letters, numbers, dots, dashes or underscores, or paste a YouTube link.",
    );
  }
  return urlPayload(`https://www.youtube.com/@${handle}`, `youtube.com/@${handle}`);
}

export function parseLinkedIn(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Enter your LinkedIn username or paste your profile, company or school page link.");
  // LinkedIn public URLs: 3-100 letters, numbers and hyphens, never an
  // underscore and never starting or ending with a hyphen.
  const slugOk = (slug: string) =>
    /^[A-Za-z0-9-]{3,100}$/.test(slug) && !slug.startsWith("-") && !slug.endsWith("-");
  const url = asUrl(value);
  if (url && hostIs(url, "linkedin.com")) {
    const parts = pathParts(url);
    const [kind, slug] = parts;
    if ((kind === "in" || kind === "company" || kind === "school") && slug && slugOk(slug)) {
      return urlPayload(`https://www.linkedin.com/${kind}/${slug}`, `linkedin.com/${kind}/${slug}`);
    }
    return fail(
      "Paste a linkedin.com/in/ profile, linkedin.com/company/ page or linkedin.com/school/ page link.",
    );
  }
  const handle = bareHandle(value);
  if (!slugOk(handle)) {
    return fail(
      "LinkedIn usernames are 3-100 letters, numbers and hyphens (no underscores). Paste the full profile link if unsure.",
    );
  }
  return urlPayload(`https://www.linkedin.com/in/${handle}`, `linkedin.com/in/${handle}`);
}

export function parseTelegram(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Telegram username or channel name, for example yourbrand.");
  const url = asUrl(value);
  const parts = url && hostIs(url, "t.me", "telegram.me") ? pathParts(url) : null;
  if (
    parts &&
    ["joinchat", "share", "addstickers", "addemoji", "proxy", "socks"].includes(parts[0] ?? "")
  ) {
    return fail(
      "That is a Telegram invite or share link, which can break when reset. Use your public @username or channel name instead.",
    );
  }
  // t.me/s/name is the web-preview form of a public channel.
  const fromPath = parts ? (parts[0] === "s" ? (parts[1] ?? "") : (parts[0] ?? "")) : null;
  const handle = bareHandle(fromPath ?? value);
  if (handle.startsWith("+")) {
    return fail(
      "Invite links with a + code change when reset. Use your public @username or channel name instead.",
    );
  }
  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(handle)) {
    return fail(
      "Telegram usernames are 5-32 characters, start with a letter, and use letters, numbers and underscores.",
    );
  }
  return urlPayload(`https://t.me/${handle}`, `t.me/${handle}`);
}

function facebookNameOk(name: string): boolean {
  return (
    /^[A-Za-z0-9.]{5,50}$/.test(name) &&
    !name.startsWith(".") &&
    !name.endsWith(".") &&
    !name.includes("..")
  );
}

export function parseFacebook(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Facebook Page username or paste the page link.");
  const url = asUrl(value);
  if (url && hostIs(url, "fb.watch", "fb.com")) {
    return fail(
      "fb.watch and fb.com short links can stop resolving. Open the Page and copy its full facebook.com/yourpage link instead.",
    );
  }
  if (url && hostIs(url, "facebook.com")) {
    const parts = pathParts(url);
    if (parts[0] === "profile.php") {
      const id = url.searchParams.get("id") ?? "";
      if (!/^\d{5,}$/.test(id))
        return fail(
          "That profile link is missing its numeric id. Copy the full link from Facebook.",
        );
      return urlPayload(
        `https://www.facebook.com/profile.php?id=${id}`,
        "facebook.com/profile.php",
      );
    }
    if (parts[0] === "people" && parts[1] && /^\d{5,}$/.test(parts[2] ?? "")) {
      return urlPayload(
        `https://www.facebook.com/people/${parts[1]}/${parts[2]}`,
        `facebook.com/people/${parts[1]}`,
      );
    }
    if (parts[0] === "pages") {
      // Legacy Page address: facebook.com/pages/Name/123456789
      if (parts[1] && /^\d{5,}$/.test(parts[2] ?? "")) {
        return urlPayload(
          `https://www.facebook.com/pages/${parts[1]}/${parts[2]}`,
          `facebook.com/pages/${parts[1]}`,
        );
      }
      return fail("Paste the full facebook.com/yourpage link for your Page, or just its username.");
    }
    // First segments that are Facebook features, not Page usernames:
    // encoding facebook.com/groups would send scanners to the wrong place.
    const reserved = [
      "groups",
      "events",
      "watch",
      "marketplace",
      "gaming",
      "login",
      "help",
      "settings",
      "stories",
      "reel",
      "photo",
      "share",
      "people",
      "profile.php",
    ];
    if (reserved.includes((parts[0] ?? "").toLowerCase())) {
      return fail(
        "That link opens a Facebook feature, not a Page. Paste the facebook.com/yourpage link for your Page or profile.",
      );
    }
    const name = parts[0] ?? "";
    if (!facebookNameOk(name)) {
      return fail("Paste the facebook.com/yourpage link for your Page or profile.");
    }
    return urlPayload(`https://www.facebook.com/${name}`, `facebook.com/${name}`);
  }
  const handle = bareHandle(value);
  if (!facebookNameOk(handle)) {
    return fail(
      "Facebook usernames are 5-50 characters of letters, numbers and dots, and cannot start, end or double up on a dot.",
    );
  }
  return urlPayload(`https://www.facebook.com/${handle}`, `facebook.com/${handle}`);
}

export function parseX(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your X handle, for example @yourbrand.");
  const url = asUrl(value);
  const parts = url && hostIs(url, "x.com", "twitter.com") ? pathParts(url) : null;
  if (parts && parts[1] === "status") {
    return fail(
      "That is a link to one post. Paste your profile link or just your @handle instead.",
    );
  }
  const fromPath = parts ? (parts[0] ?? "") : null;
  const handle = bareHandle(fromPath ?? value);
  // x.com/home, /explore and friends are app screens, not profiles.
  const reserved = [
    "home",
    "explore",
    "search",
    "notifications",
    "messages",
    "settings",
    "i",
    "compose",
    "login",
    "signup",
    "intent",
    "share",
    "hashtag",
    "lists",
    "bookmarks",
    "communities",
    "jobs",
    "premium",
    "tos",
    "privacy",
  ];
  if (reserved.includes(handle.toLowerCase())) {
    return fail(
      "That link opens an X app screen, not a profile. Paste your x.com/yourhandle profile link.",
    );
  }
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
    return fail("X handles are 1-15 characters of letters, numbers and underscores.");
  }
  return urlPayload(`https://x.com/${handle}`, `x.com/${handle}`);
}

export function parseTikTok(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your TikTok username, for example @yourbrand.");
  const url = asUrl(value);
  if (url && hostIs(url, "vm.tiktok.com", "vt.tiktok.com")) {
    return fail(
      "Short vm.tiktok.com links can expire. Open the profile or video and copy the full tiktok.com/@username link instead.",
    );
  }
  if (url && hostIs(url, "tiktok.com")) {
    const parts = pathParts(url);
    if (parts[0] === "t") {
      return fail(
        "Short tiktok.com/t/ links can expire. Open the profile or video and copy the full tiktok.com/@username link instead.",
      );
    }
    if (parts[0]?.startsWith("@")) {
      const handle = parts[0].slice(1);
      if (!/^[A-Za-z0-9._]{2,24}$/.test(handle) || handle.endsWith(".")) {
        return fail("That TikTok link does not contain a valid username.");
      }
      if (parts[1] === "video" && /^\d{10,}$/.test(parts[2] ?? "")) {
        return urlPayload(
          `https://www.tiktok.com/@${handle}/video/${parts[2]}`,
          `tiktok.com/@${handle}/video`,
        );
      }
      return urlPayload(`https://www.tiktok.com/@${handle}`, `tiktok.com/@${handle}`);
    }
    return fail("Paste a tiktok.com/@username profile or video link.");
  }
  const handle = bareHandle(value);
  if (!/^[A-Za-z0-9._]{2,24}$/.test(handle) || handle.endsWith(".")) {
    return fail(
      "TikTok usernames are 2-24 characters of letters, numbers, dots and underscores, and cannot end with a dot.",
    );
  }
  return urlPayload(`https://www.tiktok.com/@${handle}`, `tiktok.com/@${handle}`);
}

export function parseDiscord(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Paste your Discord server invite link, for example discord.gg/yourserver.");
  const url = asUrl(value);
  let code = "";
  if (url && hostIs(url, "discord.gg")) code = pathParts(url)[0] ?? "";
  else if (url && hostIs(url, "discord.com", "discordapp.com")) {
    const parts = pathParts(url);
    if (parts[0] === "invite") code = parts[1] ?? "";
    else {
      return fail(
        "That link opens a Discord channel or profile, not an invite. Create a never-expiring server invite and paste its discord.gg link.",
      );
    }
  } else if (!value.includes("/") && !value.includes(".")) code = value;
  if (!/^[A-Za-z0-9-]{2,32}$/.test(code)) {
    return fail("Enter a discord.gg invite link or just the invite code after discord.gg/.");
  }
  return urlPayload(`https://discord.gg/${code}`, `discord.gg/${code}`);
}

export function parseReddit(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Enter a subreddit as r/name, a user as u/name, or paste the Reddit link.");
  const url = asUrl(value);
  if (url && hostIs(url, "reddit.com", "old.reddit.com")) {
    const parts = pathParts(url);
    if ((parts[0] === "r" || parts[0] === "u" || parts[0] === "user") && parts[1]) {
      const kind = parts[0] === "r" ? "r" : "u";
      const name = parts[1];
      if (kind === "r" && ["all", "popular"].includes(name.toLowerCase())) {
        return fail(
          "r/all and r/popular are feeds, not communities. Enter your own r/community or u/username.",
        );
      }
      if (!/^[A-Za-z0-9_-]{3,21}$/.test(name))
        return fail("That Reddit link does not contain a valid community or user name.");
      return urlPayload(`https://www.reddit.com/${kind}/${name}`, `reddit.com/${kind}/${name}`);
    }
    return fail("Paste a reddit.com/r/community or reddit.com/u/user link.");
  }
  const match = value.match(/^([ru])\/([A-Za-z0-9_-]{3,21})$/i);
  if (!match)
    return fail(
      "Write it as r/community or u/username, using letters, numbers, dashes and underscores.",
    );
  const [, kindChar, name] = match;
  if (!kindChar || !name)
    return fail(
      "Write it as r/community or u/username, using letters, numbers, dashes and underscores.",
    );
  if (kindChar.toLowerCase() === "r" && ["all", "popular"].includes(name.toLowerCase())) {
    return fail(
      "r/all and r/popular are feeds, not communities. Enter your own r/community or u/username.",
    );
  }
  const kind = kindChar.toLowerCase();
  return urlPayload(`https://www.reddit.com/${kind}/${name}`, `reddit.com/${kind}/${name}`);
}

export function parsePinterest(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Pinterest username or paste a profile or board link.");
  const url = asUrl(value);
  if (url && /(^|\.)pinterest\.[a-z.]+$/i.test(url.hostname)) {
    const parts = pathParts(url);
    const [user, board] = parts;
    if (user && ["pin", "search", "ideas", "today"].includes(user.toLowerCase())) {
      return fail(
        "That link opens a Pinterest pin or feed, not a profile. Paste your pinterest.com/username or board link.",
      );
    }
    if (!user || !/^[A-Za-z0-9_]{3,30}$/.test(user))
      return fail("Paste a pinterest.com/username profile or board link.");
    if (board && /^[a-z0-9-]{1,80}$/i.test(board)) {
      return urlPayload(
        `https://www.pinterest.com/${user}/${board}/`,
        `pinterest.com/${user}/${board}`,
      );
    }
    return urlPayload(`https://www.pinterest.com/${user}/`, `pinterest.com/${user}`);
  }
  const handle = bareHandle(value);
  if (!/^[A-Za-z0-9_]{3,30}$/.test(handle)) {
    return fail("Pinterest usernames are 3-30 characters of letters, numbers and underscores.");
  }
  return urlPayload(`https://www.pinterest.com/${handle}/`, `pinterest.com/${handle}`);
}

/** SMS payload: SMSTO:number:message — opens the messaging app pre-filled. */
export function parseSms(raw: string, message = ""): LinkParseResult {
  if (/[A-Za-z]/.test(raw)) {
    return fail("Enter only the mobile number with country code, for example +91 98765 43210.");
  }
  const digits = raw.replace(/[^\d+]/g, "");
  // 0091... is the dialled form of +91...; keep the country code explicit.
  const normalized = digits.startsWith("+")
    ? digits
    : digits.startsWith("00")
      ? `+${digits.slice(2)}`
      : digits.replace(/^0+/, "");
  if (!/^\+?\d{7,15}$/.test(normalized)) {
    return fail("Enter the mobile number with country code, for example +91 98765 43210.");
  }
  const text = message.trim();
  if (text.length > 300)
    return fail("Keep the pre-filled message under 300 characters so the QR stays easy to scan.");
  const payload = text ? `SMSTO:${normalized}:${text}` : `SMSTO:${normalized}`;
  return {
    ok: true,
    payload,
    display: `SMS to ${normalized}${text ? ` — "${text.slice(0, 40)}${text.length > 40 ? "..." : ""}"` : ""}`,
  };
}

// ---------------------------------------------------------------- music

export function parseSpotify(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste a Spotify track, album, playlist, artist or show link.");
  const uri = value.match(/^spotify:(track|album|playlist|artist|show|episode):([A-Za-z0-9]{22})$/);
  if (uri)
    return urlPayload(`https://open.spotify.com/${uri[1]}/${uri[2]}`, `open.spotify.com/${uri[1]}`);
  const url = asUrl(value);
  if (url && hostIs(url, "open.spotify.com")) {
    const parts = pathParts(url).filter((p) => !/^intl-[a-z]{2}$/i.test(p));
    const [kind, id] = parts;
    if (
      kind &&
      id &&
      ["track", "album", "playlist", "artist", "show", "episode"].includes(kind) &&
      /^[A-Za-z0-9]{22}$/.test(id)
    ) {
      return urlPayload(
        `https://open.spotify.com/${kind}/${id}`,
        `open.spotify.com/${kind}/${id.slice(0, 8)}...`,
      );
    }
    return fail(
      "That Spotify link is missing its 22-character ID. Copy the link from Spotify's Share menu.",
    );
  }
  return fail("Paste an open.spotify.com link or a spotify: URI from the Share menu.");
}

export function parseAppleMusic(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste an Apple Music song, album, playlist or artist link.");
  const url = asUrl(value);
  if (url && hostIs(url, "music.apple.com")) {
    const parts = pathParts(url);
    const kind = parts.find((p) =>
      ["album", "playlist", "artist", "song", "music-video"].includes(p),
    );
    const idPart = parts[parts.length - 1] ?? "";
    if (
      !kind ||
      (!/^(id)?\d{6,}$/.test(idPart.replace(/^pl\./, "")) && !/^pl\.[\w-]+$/.test(idPart))
    ) {
      return fail(
        "Copy the full music.apple.com link from Apple Music's Share menu, including the ID at the end.",
      );
    }
    // Keep the storefront + slug: Apple Music resolves the canonical page from them.
    return urlPayload(`https://music.apple.com${url.pathname}`, `music.apple.com/${kind}`);
  }
  return fail(
    "Paste a music.apple.com link. Links from other music apps will not open in Apple Music.",
  );
}

export function parseSoundCloud(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your SoundCloud username or paste a track or profile link.");
  const url = asUrl(value);
  if (url && hostIs(url, "soundcloud.com")) {
    const parts = pathParts(url);
    const [user, track] = parts;
    if (!user || !/^[a-z0-9_-]{3,30}$/i.test(user))
      return fail("Paste a soundcloud.com/username profile or track link.");
    if (track && /^[a-z0-9_-]{1,80}$/i.test(track)) {
      return urlPayload(
        `https://soundcloud.com/${user}/${track}`,
        `soundcloud.com/${user}/${track}`,
      );
    }
    return urlPayload(`https://soundcloud.com/${user}`, `soundcloud.com/${user}`);
  }
  const handle = bareHandle(value);
  if (!/^[a-z0-9_-]{3,30}$/i.test(handle)) {
    return fail("SoundCloud usernames use letters, numbers, dashes and underscores.");
  }
  return urlPayload(`https://soundcloud.com/${handle}`, `soundcloud.com/${handle}`);
}

export function parseTwitch(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Twitch channel name, for example yourchannel.");
  const url = asUrl(value);
  const fromPath = url && hostIs(url, "twitch.tv") ? (pathParts(url)[0] ?? "") : null;
  const handle = bareHandle(fromPath ?? value).toLowerCase();
  if (!/^[a-z0-9_]{4,25}$/.test(handle)) {
    return fail("Twitch channel names are 4-25 characters of letters, numbers and underscores.");
  }
  return urlPayload(`https://www.twitch.tv/${handle}`, `twitch.tv/${handle}`);
}

// ---------------------------------------------------------------- google

export function parseGoogleMaps(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Type a place name or address, paste coordinates, or paste a Google Maps link.");
  const coords = value.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coords) {
    const lat = Number(coords[1]);
    const lng = Number(coords[2]);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return fail("Latitude must be between -90 and 90, longitude between -180 and 180.");
    return urlPayload(
      `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      `Google Maps pin at ${lat}, ${lng}`,
    );
  }
  const url = asUrl(value);
  if (
    url &&
    (hostIs(url, "google.com", "maps.google.com", "goo.gl", "maps.app.goo.gl") ||
      /^google\.[a-z.]+$/.test(url.hostname.replace(/^www\./, "")))
  ) {
    if (hostIs(url, "goo.gl", "maps.app.goo.gl")) {
      return fail(
        "Short Maps links can be reset by Google. Open the link, then copy the full google.com/maps address instead.",
      );
    }
    if (!url.pathname.includes("/maps"))
      return fail("Paste a google.com/maps link, or just type the place name or address.");
    return urlPayload(url.href, "google.com/maps");
  }
  if (value.length < 3 || value.length > 200)
    return fail("Type a place name or address of 3-200 characters.");
  return urlPayload(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`,
    `Google Maps search: ${value}`,
  );
}

export function parseGoogleForms(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Google Form link (the one respondents open).");
  const url = asUrl(value);
  if (url && hostIs(url, "docs.google.com")) {
    const parts = pathParts(url);
    // /forms/d/e/<id>/viewform or /forms/d/<id>/viewform
    if (parts[0] === "forms" && parts[1] === "d") {
      const id = parts[2] === "e" ? (parts[3] ?? "") : (parts[2] ?? "");
      const prefix = parts[2] === "e" ? "forms/d/e" : "forms/d";
      if (!/^[\w-]{20,}$/.test(id))
        return fail(
          "That form link looks incomplete. Copy the responder link from Send in Google Forms.",
        );
      return urlPayload(
        `https://docs.google.com/${prefix}/${id}/viewform`,
        "docs.google.com/forms",
      );
    }
    return fail(
      "That is a Google Docs link, not a form. Use the responder link from Send in Google Forms.",
    );
  }
  if (url && hostIs(url, "forms.gle")) {
    const code = pathParts(url)[0] ?? "";
    if (/^[A-Za-z0-9]{8,}$/.test(code))
      return urlPayload(`https://forms.gle/${code}`, `forms.gle/${code}`);
  }
  return fail("Paste a docs.google.com/forms link or a forms.gle short link.");
}

export function parseGoogleMeet(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Paste your Google Meet link or type the meeting code, for example abc-defg-hij.");
  const codeOnly = value.toLowerCase().match(/^([a-z]{3})-?([a-z]{4})-?([a-z]{3})$/);
  if (codeOnly) {
    const code = `${codeOnly[1]}-${codeOnly[2]}-${codeOnly[3]}`;
    return urlPayload(`https://meet.google.com/${code}`, `meet.google.com/${code}`);
  }
  const url = asUrl(value);
  if (url && hostIs(url, "meet.google.com")) {
    const code = (pathParts(url)[0] ?? "").toLowerCase();
    if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(code)) {
      return urlPayload(`https://meet.google.com/${code}`, `meet.google.com/${code}`);
    }
    return fail("That Meet link is missing its abc-defg-hij meeting code.");
  }
  return fail("Paste a meet.google.com link or type the 10-letter meeting code.");
}

export function parseGoogleDrive(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste a Google Drive file or folder sharing link.");
  const url = asUrl(value);
  if (url && hostIs(url, "drive.google.com")) {
    const parts = pathParts(url);
    if (parts[0] === "file" && parts[1] === "d" && /^[\w-]{20,}$/.test(parts[2] ?? "")) {
      return urlPayload(
        `https://drive.google.com/file/d/${parts[2]}/view`,
        "drive.google.com/file",
      );
    }
    if (parts[0] === "drive" && parts[1] === "folders" && /^[\w-]{20,}$/.test(parts[2] ?? "")) {
      return urlPayload(
        `https://drive.google.com/drive/folders/${parts[2]}`,
        "drive.google.com/folder",
      );
    }
    const id = url.searchParams.get("id") ?? "";
    if (/^[\w-]{20,}$/.test(id))
      return urlPayload(`https://drive.google.com/file/d/${id}/view`, "drive.google.com/file");
    return fail(
      "Copy the sharing link from Drive (Share, then Copy link) so it includes the file ID.",
    );
  }
  if (url && hostIs(url, "docs.google.com")) {
    const parts = pathParts(url);
    const kind = parts[0];
    if (
      ["document", "spreadsheets", "presentation"].includes(kind ?? "") &&
      parts[1] === "d" &&
      /^[\w-]{20,}$/.test(parts[2] ?? "")
    ) {
      return urlPayload(
        `https://docs.google.com/${kind}/d/${parts[2]}/view`,
        `docs.google.com/${kind}`,
      );
    }
  }
  return fail(
    "Paste a drive.google.com or docs.google.com sharing link. Remember to set sharing to anyone with the link.",
  );
}

// ---------------------------------------------------------------- business

export function parseZoom(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Zoom join link or type the meeting ID.");
  const digits = value.replace(/[\s-]/g, "");
  if (/^\d{9,11}$/.test(digits)) {
    return urlPayload(`https://zoom.us/j/${digits}`, `zoom.us/j/${digits}`);
  }
  const url = asUrl(value);
  if (url && /(^|\.)zoom\.us$/.test(url.hostname)) {
    const parts = pathParts(url);
    if ((parts[0] === "j" || parts[0] === "my") && parts[1]) {
      const pwd = url.searchParams.get("pwd");
      const base = `https://zoom.us/${parts[0]}/${parts[1]}`;
      return urlPayload(
        pwd ? `${base}?pwd=${encodeURIComponent(pwd)}` : base,
        `zoom.us/${parts[0]}/${parts[1]}`,
      );
    }
    return fail("Paste the zoom.us/j/ join link from your meeting invitation.");
  }
  return fail("Paste a zoom.us join link or type the 9-11 digit meeting ID.");
}

export function parseCalendly(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Calendly username or paste your booking page link.");
  const url = asUrl(value);
  if (url && hostIs(url, "calendly.com")) {
    const parts = pathParts(url);
    const [user, event] = parts;
    if (!user || !/^[a-z0-9-]{2,50}$/i.test(user))
      return fail("Paste a calendly.com/username booking link.");
    if (event && /^[a-z0-9-]{2,80}$/i.test(event)) {
      return urlPayload(`https://calendly.com/${user}/${event}`, `calendly.com/${user}/${event}`);
    }
    return urlPayload(`https://calendly.com/${user}`, `calendly.com/${user}`);
  }
  const handle = bareHandle(value);
  if (!/^[a-z0-9-]{2,50}$/i.test(handle)) {
    return fail("Calendly usernames use letters, numbers and dashes.");
  }
  return urlPayload(`https://calendly.com/${handle}`, `calendly.com/${handle}`);
}

export function parseNotion(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your public Notion page link.");
  const url = asUrl(value);
  if (url && (hostIs(url, "notion.so") || /\.notion\.site$/.test(url.hostname))) {
    const parts = pathParts(url);
    const firstPart = parts[0];
    if (!firstPart)
      return fail("Paste the link to the specific Notion page, not the Notion homepage.");
    return urlPayload(
      url.href.split("#")[0] ?? url.href,
      `${url.hostname.replace(/^www\./, "")}/${firstPart.slice(0, 32)}`,
    );
  }
  return fail(
    "Paste a notion.so or yourworkspace.notion.site page link, and make sure the page is shared to the web.",
  );
}

// ---------------------------------------------------------------- payments & stores

export function parsePayPal(raw: string, amount = ""): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your PayPal.Me username, for example yourbrand.");
  const url = asUrl(value);
  const fromPath = url && hostIs(url, "paypal.me", "paypal.com") ? (pathParts(url)[0] ?? "") : null;
  const handle = bareHandle(fromPath ?? value);
  if (!/^[A-Za-z0-9]{1,50}$/.test(handle)) {
    return fail("PayPal.Me usernames use only letters and numbers, with no spaces or symbols.");
  }
  const amt = amount.trim().replace(/,/g, "");
  if (amt && !/^\d+(\.\d{1,2})?$/.test(amt))
    return fail("Enter the amount as a plain number, for example 499 or 19.99.");
  const suffix = amt ? `/${amt}` : "";
  return urlPayload(`https://www.paypal.me/${handle}${suffix}`, `paypal.me/${handle}${suffix}`);
}

export function parseRazorpayLink(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Razorpay Payment Link, for example rzp.io/l/yourlink.");
  const url = asUrl(value);
  if (url && hostIs(url, "rzp.io", "razorpay.com")) {
    const parts = pathParts(url);
    if (parts[0] === "l" && /^[A-Za-z0-9]{4,32}$/.test(parts[1] ?? "")) {
      return urlPayload(`https://rzp.io/l/${parts[1]}`, `rzp.io/l/${parts[1]}`);
    }
    if (parts[0] === "rzp" && /^[A-Za-z0-9]{4,32}$/.test(parts[1] ?? "")) {
      return urlPayload(`https://rzp.io/rzp/${parts[1]}`, `rzp.io/rzp/${parts[1]}`);
    }
    return fail("Paste the rzp.io/l/ link from Razorpay Dashboard, Payment Links.");
  }
  return fail(
    "Paste an rzp.io payment link. Create one in Razorpay Dashboard under Payment Links first.",
  );
}

export function parseAmazonStorefront(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Amazon storefront or product link.");
  const url = asUrl(value);
  if (url && /(^|\.)amazon\.[a-z.]+$/.test(url.hostname.replace(/^www\./, ""))) {
    const parts = pathParts(url);
    const host = url.hostname.replace(/^www\./, "");
    if (parts[0] === "shop" && parts[1]) {
      return urlPayload(`https://www.${host}/shop/${parts[1]}`, `${host}/shop/${parts[1]}`);
    }
    if (parts[0] === "stores" && parts[2] && /^[A-Z0-9]{8,}$/.test(parts[2])) {
      return urlPayload(`https://www.${host}/stores/page/${parts[2]}`, `${host}/stores`);
    }
    const dpIndex = parts.findIndex((p) => p === "dp" || p === "gp");
    const asin = parts.find((p) => /^[A-Z0-9]{10}$/.test(p));
    if (dpIndex >= 0 && asin)
      return urlPayload(`https://www.${host}/dp/${asin}`, `${host}/dp/${asin}`);
    return fail("Paste an amazon.in/shop/ storefront link or a product link containing /dp/.");
  }
  return fail("Paste an Amazon storefront (amazon.in/shop/...) or product link.");
}

export function parseShopifyStore(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Enter your store address, for example yourstore.myshopify.com or yourstore.com.");
  const url = asUrl(value);
  if (!url) return fail("Enter your store address, for example yourstore.myshopify.com.");
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host))
    return fail("That does not look like a store address. Check the spelling.");
  const parts = pathParts(url);
  const path = parts.length ? `/${parts.join("/")}` : "";
  return urlPayload(`https://${host}${path}`, `${host}${path}`);
}

/** Crypto payment payload: BIP21 bitcoin: or EIP-681 ethereum: URI. */
export function parseCryptoWallet(raw: string, amount = ""): LinkParseResult {
  const address = raw.trim();
  if (!address) return fail("Paste your Bitcoin or Ethereum wallet address.");
  const amt = amount.trim();
  if (amt && !/^\d+(\.\d{1,18})?$/.test(amt))
    return fail("Enter the amount as a plain number in BTC or ETH, for example 0.01.");
  const isBtc = /^(bc1[a-z0-9]{25,60}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(address);
  const isEth = /^0x[a-fA-F0-9]{40}$/.test(address);
  if (!isBtc && !isEth) {
    return fail(
      "That is not a valid Bitcoin (bc1..., 1... or 3...) or Ethereum (0x...) address. Check for missing characters.",
    );
  }
  if (isBtc) {
    const payload = amt ? `bitcoin:${address}?amount=${amt}` : `bitcoin:${address}`;
    return {
      ok: true,
      payload,
      display: `Bitcoin ${address.slice(0, 10)}...${address.slice(-6)}${amt ? ` — ${amt} BTC` : ""}`,
    };
  }
  // EIP-681 amounts are in wei; only attach when the user gave a whole-ETH
  // figure we can convert exactly with string math (up to 18 decimals).
  let payload = `ethereum:${address}`;
  if (amt) {
    const [whole, frac = ""] = amt.split(".");
    const wei = `${whole}${frac.padEnd(18, "0")}`.replace(/^0+(?=\d)/, "");
    payload = `ethereum:${address}?value=${wei}`;
  }
  return {
    ok: true,
    payload,
    display: `Ethereum ${address.slice(0, 10)}...${address.slice(-6)}${amt ? ` — ${amt} ETH` : ""}`,
  };
}

// ---------------------------------------------------------------- hospitality

export function parseTripadvisor(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Tripadvisor listing or review link.");
  const url = asUrl(value);
  if (url && /(^|\.)tripadvisor\.[a-z.]+$/.test(url.hostname.replace(/^www\./, ""))) {
    const parts = pathParts(url);
    const kind = parts.find((p) =>
      /^(Restaurant_Review|Hotel_Review|Attraction_Review|UserReview)/.test(p),
    );
    if (!kind) return fail("Open your listing on Tripadvisor and copy its full review-page link.");
    return urlPayload(`https://www.tripadvisor.in/${parts.join("/")}`, "tripadvisor listing");
  }
  return fail(
    "Paste a tripadvisor.in (or .com) listing link for your restaurant, hotel or attraction.",
  );
}

export function parseZomato(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Zomato restaurant link.");
  const url = asUrl(value);
  if (url && hostIs(url, "zomato.com")) {
    const parts = pathParts(url);
    if (parts.length >= 2) {
      return urlPayload(
        `https://www.zomato.com/${parts.join("/")}`,
        `zomato.com/${parts.slice(0, 2).join("/")}`,
      );
    }
    return fail("Open your restaurant page on Zomato and copy the full link, including the city.");
  }
  return fail("Paste a zomato.com restaurant link, for example zomato.com/delhi/your-restaurant.");
}

export function parseAirbnb(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Airbnb listing link or type the listing ID.");
  if (/^\d{6,}$/.test(value)) {
    return urlPayload(`https://www.airbnb.co.in/rooms/${value}`, `airbnb.co.in/rooms/${value}`);
  }
  const url = asUrl(value);
  if (url && /(^|\.)airbnb\.[a-z.]+$/.test(url.hostname.replace(/^www\./, ""))) {
    const parts = pathParts(url);
    if ((parts[0] === "rooms" || parts[0] === "experiences") && /^\d{6,}$/.test(parts[1] ?? "")) {
      return urlPayload(
        `https://www.airbnb.co.in/${parts[0]}/${parts[1]}`,
        `airbnb.co.in/${parts[0]}/${parts[1]}`,
      );
    }
    return fail("Paste an airbnb listing link containing /rooms/ followed by the listing number.");
  }
  return fail("Paste an Airbnb rooms or experiences link, or type the numeric listing ID.");
}

// ---------------------------------------------------------------- apps & code

export function parseGooglePlay(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail(
      "Paste your Google Play app link or type the package name, for example com.yourapp.",
    );
  if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(value)) {
    return urlPayload(
      `https://play.google.com/store/apps/details?id=${value}`,
      `play.google.com — ${value}`,
    );
  }
  const url = asUrl(value);
  if (url && hostIs(url, "play.google.com")) {
    const id = url.searchParams.get("id") ?? "";
    if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(id)) {
      return urlPayload(
        `https://play.google.com/store/apps/details?id=${id}`,
        `play.google.com — ${id}`,
      );
    }
    return fail("That Play Store link is missing the app id. Copy it from the app's store page.");
  }
  return fail("Paste a play.google.com app link or type the package name (com.example.app).");
}

export function parseAppStore(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your App Store app link.");
  const url = asUrl(value);
  if (url && hostIs(url, "apps.apple.com", "itunes.apple.com")) {
    const parts = pathParts(url);
    const idPart = parts.find((p) => /^id\d{6,}$/.test(p));
    if (!idPart)
      return fail(
        "That App Store link is missing its id number. Copy it from the app's store page.",
      );
    const slugIndex = parts.indexOf(idPart);
    const slug = slugIndex > 0 ? parts[slugIndex - 1] : "app";
    return urlPayload(
      `https://apps.apple.com/in/app/${slug}/${idPart}`,
      `apps.apple.com — ${idPart}`,
    );
  }
  return fail("Paste an apps.apple.com link for your iPhone or iPad app.");
}

export function parseGitHub(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter a GitHub username, owner/repository, or paste the link.");
  const url = asUrl(value);
  if (url && hostIs(url, "github.com")) {
    const parts = pathParts(url);
    const [owner, repo] = parts;
    if (!owner || !/^[A-Za-z0-9-]{1,39}$/.test(owner))
      return fail("Paste a github.com/username or github.com/owner/repository link.");
    if (repo && /^[A-Za-z0-9._-]{1,100}$/.test(repo)) {
      return urlPayload(`https://github.com/${owner}/${repo}`, `github.com/${owner}/${repo}`);
    }
    return urlPayload(`https://github.com/${owner}`, `github.com/${owner}`);
  }
  const match = value.match(/^@?([A-Za-z0-9-]{1,39})(?:\/([A-Za-z0-9._-]{1,100}))?$/);
  if (!match)
    return fail("Write it as username or owner/repository, using letters, numbers and dashes.");
  const path = match[2] ? `${match[1]}/${match[2]}` : match[1];
  return urlPayload(`https://github.com/${path}`, `github.com/${path}`);
}

// ---------------------------------------------------------------- content & fun

export function parseImageLink(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste the direct link to your image file.");
  const url = asUrl(value);
  if (!url || !/^https?:$/.test(url.protocol)) return fail("Paste a full https link to the image.");
  if (!/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(url.pathname)) {
    return fail(
      "The link should end in an image file (.jpg, .png, .webp, .gif or .svg). A gallery page link belongs in the URL QR tool.",
    );
  }
  return urlPayload(url.href, url.hostname.replace(/^www\./, "") + url.pathname);
}

/** Secret-message payload: plain text, sized to stay scannable on cards. */
export function parseSecretMessage(raw: string): LinkParseResult {
  const text = raw.trim();
  if (!text) return fail("Write the hidden message, for example a note for a birthday card.");
  if (text.length > 500) {
    return fail(
      "Keep it under 500 characters. Longer messages make a dense QR that small phone cameras struggle with.",
    );
  }
  return {
    ok: true,
    payload: text,
    display: `"${text.slice(0, 48)}${text.length > 48 ? "..." : ""}"`,
  };
}

// ---------------------------------------------------------------- v2 types
// Added for the generator-hub expansion: Snapchat, LINE, Gmail, FaceTime,
// Linktree, MP3/audio, Google Docs/Slides, Canva, Etsy, Pix, Booking.com,
// MeCard and the Rickroll fun tool. Same contract as above: validate
// against the platform's own shape, encode one canonical payload, reject
// look-alikes with a specific message.

export function parseSnapchat(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Snapchat username, for example yourbrand.");
  const url = asUrl(value);
  let username = "";
  if (url && hostIs(url, "t.snapchat.com")) {
    return fail(
      "Short t.snapchat.com links can stop resolving. Type the username instead; the QR opens snapchat.com/add/username.",
    );
  }
  if (url && hostIs(url, "snapchat.com")) {
    const parts = pathParts(url);
    if (parts[0] === "add" && parts[1]) username = parts[1];
    // Current profile address form: snapchat.com/@username
    else if (parts[0]?.startsWith("@")) username = parts[0].slice(1);
    else
      return fail(
        "Paste a snapchat.com/add/username or snapchat.com/@username link, or just type the username.",
      );
  } else {
    username = bareHandle(value);
  }
  // Snapchat usernames: 3-15 chars, start with a letter, then letters,
  // numbers, dots, dashes or underscores.
  if (!/^[A-Za-z][A-Za-z0-9._-]{2,14}$/.test(username)) {
    return fail(
      "Snapchat usernames are 3-15 characters, start with a letter, and use letters, numbers, dots, dashes or underscores.",
    );
  }
  const handle = username.toLowerCase();
  return urlPayload(`https://www.snapchat.com/add/${handle}`, `snapchat.com/add/${handle}`);
}

export function parseLine(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your LINE ID, or your official account ID starting with @.");
  const url = asUrl(value);
  if (url && hostIs(url, "lin.ee")) {
    return fail(
      "Short lin.ee links can stop resolving. Type your LINE ID, or your official account ID starting with @, instead.",
    );
  }
  if (url && hostIs(url, "line.me")) {
    const parts = pathParts(url);
    // Personal add-friend: line.me/ti/p/~id ; official: line.me/R/ti/p/@id
    const personalId = parts[2];
    const officialId = parts[3];
    const personal = parts[0] === "ti" && parts[1] === "p" && personalId?.startsWith("~");
    const official =
      parts[0] === "R" && parts[1] === "ti" && parts[2] === "p" && officialId?.startsWith("@");
    if (personal && personalId && /^[A-Za-z0-9._-]{3,30}$/.test(personalId.slice(1))) {
      return urlPayload(
        `https://line.me/ti/p/~${personalId.slice(1)}`,
        `line.me/ti/p/~${personalId.slice(1)}`,
      );
    }
    if (official && officialId && /^[A-Za-z0-9._-]{3,30}$/.test(officialId.slice(1))) {
      return urlPayload(
        `https://line.me/R/ti/p/@${officialId.slice(1)}`,
        `line.me/R/ti/p/@${officialId.slice(1)}`,
      );
    }
    return fail(
      "Paste a line.me/ti/p/~your-id link, or an official account link line.me/R/ti/p/@your-id.",
    );
  }
  if (value.startsWith("@")) {
    const id = value.slice(1);
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(id))
      return fail(
        "Official LINE IDs after the @ use letters, numbers, dots, dashes or underscores.",
      );
    return urlPayload(`https://line.me/R/ti/p/@${id}`, `line.me/R/ti/p/@${id}`);
  }
  const id = value.replace(/^~/, "");
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(id)) {
    return fail(
      "LINE IDs use letters, numbers, dots, dashes or underscores. Official accounts start with @.",
    );
  }
  return urlPayload(`https://line.me/ti/p/~${id}`, `line.me/ti/p/~${id}`);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseGmail(raw: string, subject = ""): LinkParseResult {
  const email = raw.trim().toLowerCase();
  if (!email) return fail("Enter the email address the message should go to.");
  if (!EMAIL_RE.test(email))
    return fail(
      "That does not look like a complete email address, for example hello@yourshop.com.",
    );
  if (subject.trim().length > 120) {
    return fail("Keep the subject to 120 characters or fewer so the QR stays easy to scan.");
  }
  const params = new URLSearchParams({ view: "cm", fs: "1", to: email });
  const su = subject.trim();
  if (su) params.set("su", su);
  // Honest payload: this opens Gmail's compose window in a browser and
  // needs the scanner to be signed in to Gmail. It is not a mailto: link.
  return urlPayload(
    `https://mail.google.com/mail/?${params.toString()}`,
    `Gmail compose to ${email}${su ? ` — "${su}"` : ""}`,
  );
}

export function parseFaceTime(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter the Apple ID email or phone number for FaceTime.");
  if (EMAIL_RE.test(value)) {
    const email = value.toLowerCase();
    return { ok: true, payload: `facetime:${email}`, display: `FaceTime ${email} (Apple devices)` };
  }
  const phone = value.replace(/[\s()-]/g, "");
  if (/^\+\d{7,15}$/.test(phone)) {
    return { ok: true, payload: `facetime:${phone}`, display: `FaceTime ${phone} (Apple devices)` };
  }
  return fail(
    "Use an Apple ID email address, or a phone number with country code, for example +91 98765 43210. FaceTime only works on Apple devices.",
  );
}

export function parseLinktree(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Linktree username, for example yourbrand.");
  const url = asUrl(value);
  let username = "";
  if (url && hostIs(url, "linktr.ee")) {
    username = pathParts(url)[0] ?? "";
    if (!username)
      return fail("Paste your full linktr.ee/username link, or just type the username.");
  } else {
    username = bareHandle(value);
  }
  if (
    ["admin", "login", "signup", "dashboard", "pricing", "about"].includes(username.toLowerCase())
  ) {
    return fail(
      "That link opens a Linktree app page, not a profile. Paste your linktr.ee/username link.",
    );
  }
  if (!/^[A-Za-z0-9._-]{2,30}$/.test(username)) {
    return fail("Linktree usernames use letters, numbers, dots, dashes or underscores.");
  }
  return urlPayload(`https://linktr.ee/${username}`, `linktr.ee/${username}`);
}

export function parseAudioLink(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste the direct link to your audio file.");
  const url = asUrl(value);
  if (!url || !/^https?:$/.test(url.protocol))
    return fail("Paste a full https link to the audio file.");
  if (!/\.(mp3|m4a|wav|ogg|oga|flac|aac)$/i.test(url.pathname)) {
    return fail(
      "The link should end in an audio file (.mp3, .m4a, .wav, .ogg or .flac). A streaming page belongs in the Spotify or SoundCloud tool.",
    );
  }
  return urlPayload(url.href, url.hostname.replace(/^www\./, "") + url.pathname);
}

function parseGoogleDocKind(
  raw: string,
  kind: "document" | "presentation",
  label: string,
): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail(`Paste your Google ${label} share link.`);
  const url = asUrl(value);
  if (url && hostIs(url, "docs.google.com")) {
    const parts = pathParts(url);
    if (parts[0] === kind && parts[1] === "d" && /^[\w-]{20,}$/.test(parts[2] ?? "")) {
      // Keep /view so scanners land on the readable page, and drop any
      // edit/share query parameters the paste carried.
      return urlPayload(
        `https://docs.google.com/${kind}/d/${parts[2]}/view`,
        `docs.google.com/${kind} (${label})`,
      );
    }
    return fail(
      `That docs.google.com link is not a ${label}. Open the ${label}, use Share, and copy the link.`,
    );
  }
  return fail(
    `Paste a docs.google.com/${kind}/d/... share link. Set sharing to "Anyone with the link" first, or scanners will hit a sign-in wall.`,
  );
}

export function parseGoogleDocs(raw: string): LinkParseResult {
  return parseGoogleDocKind(raw, "document", "Doc");
}

export function parseGoogleSlides(raw: string): LinkParseResult {
  return parseGoogleDocKind(raw, "presentation", "Slides deck");
}

export function parseCanva(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Canva design share link.");
  const url = asUrl(value);
  if (url && hostIs(url, "canva.com")) {
    const parts = pathParts(url);
    if (parts[0] === "design" && /^[\w-]{8,}$/.test(parts[1] ?? "")) {
      // /view is the public presentation page; edit links need sign-in.
      const token = parts[2] && /^[\w-]{6,}$/.test(parts[2]) ? `/${parts[2]}` : "";
      return urlPayload(
        `https://www.canva.com/design/${parts[1]}${token}/view`,
        "canva.com design (view link)",
      );
    }
    return fail(
      "Open the design in Canva, use Share, and copy the public view link (canva.com/design/...).",
    );
  }
  if (url && hostIs(url, "canva.link")) {
    return fail(
      "canva.link short links can stop resolving. Paste the full canva.com/design/... view link instead so print never breaks.",
    );
  }
  return fail("Paste a canva.com/design/... share link set to public view.");
}

export function parseEtsy(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Enter your Etsy shop name, or paste a shop or listing link.");
  const url = asUrl(value);
  if (url && hostIs(url, "etsy.com")) {
    const parts = pathParts(url);
    // Optional locale prefix, e.g. etsy.com/in/shop/Name
    const shopIdx = parts.indexOf("shop");
    const listingIdx = parts.indexOf("listing");
    if (shopIdx >= 0 && /^[A-Za-z0-9]{2,40}$/.test(parts[shopIdx + 1] ?? "")) {
      return urlPayload(
        `https://www.etsy.com/shop/${parts[shopIdx + 1]}`,
        `etsy.com/shop/${parts[shopIdx + 1]}`,
      );
    }
    if (listingIdx >= 0 && /^\d{6,}$/.test(parts[listingIdx + 1] ?? "")) {
      return urlPayload(
        `https://www.etsy.com/listing/${parts[listingIdx + 1]}`,
        `etsy.com/listing/${parts[listingIdx + 1]}`,
      );
    }
    return fail("Paste an etsy.com/shop/YourShop or etsy.com/listing/... link.");
  }
  const shop = bareHandle(value);
  if (!/^[A-Za-z0-9]{2,40}$/.test(shop)) {
    return fail("Etsy shop names use letters and numbers only, with no spaces.");
  }
  return urlPayload(`https://www.etsy.com/shop/${shop}`, `etsy.com/shop/${shop}`);
}

export function parseBookingCom(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value) return fail("Paste your Booking.com property link.");
  const url = asUrl(value);
  if (url && hostIs(url, "booking.com")) {
    const parts = pathParts(url);
    const [, country, slug] = parts;
    // booking.com/hotel/{country}/{slug}.html
    if (
      parts[0] === "hotel" &&
      country &&
      slug &&
      /^[a-z]{2}$/.test(country) &&
      /^[\w-]+\.html$/.test(slug)
    ) {
      return urlPayload(
        `https://www.booking.com/hotel/${country}/${slug}`,
        `booking.com/hotel/${country}/${slug.replace(/\.html$/, "")}`,
      );
    }
    return fail(
      "Open your property page on Booking.com and copy the full hotel link (booking.com/hotel/...).",
    );
  }
  return fail(
    "Paste a booking.com/hotel/... property link. Short share links are rejected because they can expire.",
  );
}

// Pix (Brazil) BR Code payload: EMV TLV fields + CRC16-CCITT (0xFFFF).
// This builds the real "copia e cola" string a banking app scans; it is
// not a link. Name/city are required by the spec and shown to the payer.
function pixField(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function pixCrc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function pixClean(value: string, max: number): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .slice(0, max)
    .toUpperCase();
}

export function parsePix(
  raw: string,
  amount = "",
  extras: Record<string, string> = {},
): LinkParseResult {
  const key = raw.trim();
  if (!key) return fail("Enter your Pix key: CPF/CNPJ, email, phone (+55...) or random key.");
  const isEmail = EMAIL_RE.test(key);
  const isPhone = /^\+55\d{10,11}$/.test(key.replace(/[\s()-]/g, ""));
  const isDocument = /^\d{11}$|^\d{14}$/.test(key.replace(/[.\-/]/g, ""));
  const isRandom =
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(key);
  if (!isEmail && !isPhone && !isDocument && !isRandom) {
    return fail(
      "That Pix key shape is not recognised. Use a CPF (11 digits), CNPJ (14), an email, a +55 phone number, or a random UUID key.",
    );
  }
  const amt = amount.trim().replace(",", ".");
  if (amt && !/^\d+(\.\d{1,2})?$/.test(amt)) {
    return fail(
      "Enter the amount in reais as a plain number, for example 49.90, or leave it blank for an open amount.",
    );
  }
  const name = pixClean(extras.name ?? "", 25);
  const city = pixClean(extras.city ?? "", 15);
  if (!name)
    return fail("Add the receiver name exactly as the bank shows it (up to 25 characters).");
  if (!city) return fail("Add the receiver city (up to 15 characters).");
  const merchantAccount = pixField("00", "br.gov.bcb.pix") + pixField("01", key);
  let payload =
    pixField("00", "01") +
    pixField("26", merchantAccount) +
    pixField("52", "0000") +
    pixField("53", "986") +
    (amt ? pixField("54", Number(amt).toFixed(2)) : "") +
    pixField("58", "BR") +
    pixField("59", name) +
    pixField("60", city) +
    pixField("62", pixField("05", "***")) +
    "6304";
  payload += pixCrc16(payload);
  return {
    ok: true,
    payload,
    display: `Pix to ${name}${amt ? ` — R$ ${Number(amt).toFixed(2)}` : " — open amount"}`,
  };
}

// MeCard: compact contact format older phones and Japanese scanners read
// natively. Fields are semicolon-separated; user semicolons are stripped.
export function parseMeCard(
  raw: string,
  phone = "",
  extras: Record<string, string> = {},
): LinkParseResult {
  const clean = (v: string) =>
    v
      .replace(/[;:\\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const name = clean(raw);
  if (!name) return fail("Enter the contact name as it should save in the phone book.");
  const tel = phone.replace(/[\s()-]/g, "");
  if (tel && !/^\+?\d{7,15}$/.test(tel)) {
    return fail(
      "Enter the phone number with country code, for example +91 98765 43210, or leave it blank.",
    );
  }
  const email = (extras.email ?? "").trim().toLowerCase();
  if (email && !EMAIL_RE.test(email)) return fail("That email address does not look complete.");
  const org = clean(extras.org ?? "");
  const urlRaw = (extras.url ?? "").trim();
  let site = "";
  if (urlRaw) {
    const url = asUrl(urlRaw);
    if (!url || !/^https?:$/.test(url.protocol))
      return fail(
        "Enter the website as a full link, for example https://yourshop.com, or leave it blank.",
      );
    site = url.href;
  }
  if (!tel && !email && !site) {
    return fail(
      "Add at least a phone number, email or website, or the saved contact will be just a name.",
    );
  }
  const parts = [`N:${name}`];
  if (org) parts.push(`ORG:${org}`);
  if (tel) parts.push(`TEL:${tel}`);
  if (email) parts.push(`EMAIL:${email}`);
  if (site) parts.push(`URL:${site}`);
  return {
    ok: true,
    payload: `MECARD:${parts.join(";")};;`,
    display: `MeCard contact — ${name}`,
  };
}

// Rickroll: honest fun tool. The preset is the classic video; any other
// YouTube watch link is accepted, and the page copy says plainly where
// the scan lands. No disguised destinations.
export function parseRickroll(raw: string): LinkParseResult {
  const value = raw.trim();
  if (!value)
    return fail("Tap the preset to load the classic video, or paste a YouTube watch link.");
  const result = parseYouTube(value);
  if (!result.ok)
    return fail("Paste a YouTube watch link, or tap the preset for the classic Rick Astley video.");
  if (!result.payload.includes("watch?v=")) {
    return fail("Use a single video link (youtube.com/watch?v=...), not a channel or playlist.");
  }
  return {
    ok: true,
    payload: result.payload,
    display: "YouTube video — yes, that one. Never gonna give you up.",
  };
}
