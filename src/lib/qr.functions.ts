import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dynamicQrLimit, isPaid } from "@/lib/plans";
import { dayKeys } from "@/lib/analytics";
import { isSafeUrl } from "@/lib/validation";

/**
 * Dynamic QR destinations are opened on the scanner's device, so the
 * localhost allowance in isSafeUrl (for local dev links) must not apply:
 * a printed QR must never redirect a scanner to their own loopback services.
 */
export function isSafeQrDestination(raw: string | null | undefined): boolean {
  if (!raw || !isSafeUrl(raw)) return false;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "upi:") return true;
    return u.protocol === "https:" && u.hostname !== "localhost" && u.hostname !== "127.0.0.1";
  } catch {
    return false;
  }
}

function publicClient() {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error("Missing Supabase configuration: SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const RESERVED_SLUGS = new Set([
  "admin",
  "dashboard",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "api",
  "tools",
  "settings",
  "public",
  "static",
  "qrslice",
  "r",
  "help",
  "support",
  "pricing",
  "about",
  "features",
  "media-kit",
]);

/**
 * Validates custom slug format and checks against reserved routes.
 */
export function validateQrSlug(slug: string): { ok: boolean; message?: string } {
  const trimmed = slug.trim();
  if (!trimmed) {
    return { ok: false, message: "Slug cannot be empty" };
  }
  if (RESERVED_SLUGS.has(trimmed.toLowerCase())) {
    return { ok: false, message: `The slug '${trimmed}' is reserved` };
  }
  if (trimmed.length < 3) {
    return { ok: false, message: "Slug must be at least 3 characters" };
  }
  if (trimmed.length > 64) {
    return { ok: false, message: "Slug must be 64 characters or fewer" };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return {
      ok: false,
      message: "Slug can only contain letters, numbers, hyphens, and underscores",
    };
  }
  return { ok: true };
}

/**
 * Generates a short random alphanumeric slug. Cryptographically
 * random (Web Crypto, rejection sampling): /r and /s slugs are
 * bearer links, so they must never come from Math.random, whose
 * output is predictable enough to enumerate other people's codes.
 */
export function generateRandomSlug(length = 7): string {
  const chars = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const size = Math.min(32, Math.max(6, Math.floor(length) || 7));
  const limit = 256 - (256 % chars.length);
  let result = "";
  while (result.length < size) {
    const bytes = new Uint8Array(size - result.length);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < limit) result += chars.charAt(byte % chars.length);
    }
  }
  return result;
}

/** Destination URLs are capped everywhere a dynamic QR is written. */
export const MAX_DESTINATION_URL_LENGTH = 2048;
/** Serialized qrStyle ceiling: style is small JSON, not a file store. */
export const MAX_QR_STYLE_BYTES = 8192;

function capDestinationUrl(raw: string): string {
  const url = String(raw ?? "").trim();
  if (url.length > MAX_DESTINATION_URL_LENGTH) {
    throw new Error(`Destination URL is too long (${MAX_DESTINATION_URL_LENGTH} characters max).`);
  }
  return url;
}

function capQrStyle(
  style: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (style === undefined) return undefined;
  if (!style || typeof style !== "object" || Array.isArray(style)) {
    throw new Error("QR style must be an object.");
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(style);
  } catch {
    throw new Error("QR style is not valid JSON data.");
  }
  if (new TextEncoder().encode(serialized).length > MAX_QR_STYLE_BYTES) {
    throw new Error("QR style is too large. Remove custom images or long text.");
  }
  return style;
}

const memoryRateLimits = new Map<string, { count: number; resetAt: number }>();
function checkMemoryRateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const existing = memoryRateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    if (memoryRateLimits.size >= 2000) {
      const oldest = memoryRateLimits.keys().next().value;
      if (oldest !== undefined) memoryRateLimits.delete(oldest);
    }
    memoryRateLimits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

/**
 * Per-minute limiter: hit_rate RPC first, bounded in-memory fallback
 * (same pattern as qr-assignments.functions.ts) so a missing RPC
 * never silently disables abuse limits.
 */
async function checkRateLimit(admin: any, key: string, limit: number): Promise<boolean> {
  try {
    const { data: allowed, error } = await admin.rpc("hit_rate", {
      _key: key.slice(0, 64),
      _limit: limit,
    });
    if (!error && typeof allowed === "boolean") return allowed;
  } catch {
    // Fall through to the in-memory limiter.
  }
  return checkMemoryRateLimit(key, limit);
}

/**
 * A campaign may only be attached to a dynamic QR on the same
 * profile. Without this, any Business user could attach another
 * shop's campaign and pollute or hijack its UTM attribution.
 */
async function requireOwnedCampaign(
  admin: any,
  campaignId: string | null | undefined,
  profileId: string,
): Promise<void> {
  if (!campaignId) return;
  const { data: campaign } = await admin
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("profile_id", profileId)
    .maybeSingle();
  if (!campaign) throw new Error("That campaign does not belong to this profile.");
}

export interface ScanTelemetryPayload {
  code: string;
  qrId?: string;
  profileId?: string;
  userAgent?: string;
  referrer?: string;
  deviceType?: string;
  ipHash?: string;
  timestamp: string;
}

/**
 * Non-blocking telemetry recorder for dynamic QR code scans.
 * Records scan details into dynamic_qr_scans and profile views in block_events.
 */
export async function recordScanTelemetry(telemetry: ScanTelemetryPayload): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 0. Rate-limit scan telemetry per code + IP hash. checkRateLimit
    // falls back to a bounded in-memory limiter when hit_rate errors,
    // so a missing/broken RPC never silently disables the limit.
    const allowed = await checkRateLimit(
      supabaseAdmin,
      `qr_scan:${telemetry.code}:${telemetry.ipHash || "anon"}`,
      60,
    );
    if (!allowed) return;

    // Scanner-supplied strings are untrusted: strip control characters
    // and cap length before they reach storage or any log/analytics UI.
    const cleanTelemetryText = (value: string | undefined, max: number): string | null => {
      if (!value) return null;
      // eslint-disable-next-line no-control-regex
      const cleaned = value.replace(/[\u0000-\u001F\u007F-\u009F]/g, "").slice(0, max);
      return cleaned || null;
    };

    // 1. Record detailed scan event into dynamic_qr_scans
    await supabaseAdmin.from("dynamic_qr_scans").insert({
      qr_id: telemetry.qrId || null,
      profile_id: telemetry.profileId || null,
      code: telemetry.code,
      user_agent: cleanTelemetryText(telemetry.userAgent, 512),
      device_type: telemetry.deviceType || "desktop",
      referrer: cleanTelemetryText(telemetry.referrer, 1024),
      ip_hash: telemetry.ipHash || null,
      scanned_at: telemetry.timestamp || new Date().toISOString(),
    });

    // 2. Also record in block_events as 'view' to feed profile overview analytics without violating 'check (type in ('view','click'))'
    if (telemetry.profileId) {
      await supabaseAdmin.from("block_events").insert({
        profile_id: telemetry.profileId,
        type: "view",
      });
    }
  } catch {
    // Non-blocking telemetry: never throw to caller
  }
}

export type DynamicQrResolveResult = {
  found: boolean;
  isActive: boolean;
  destinationUrl: string | null;
  title?: string;
  id?: string;
  profileId?: string;
};

/**
 * Core dynamic QR lookup logic, decoupled from HTTP transport.
 */
export async function resolveDynamicQrCore(
  rawCode: string,
  headers?: { userAgent?: string; referrer?: string; ipHash?: string },
): Promise<DynamicQrResolveResult> {
  const code = (rawCode || "").trim();
  if (!code) {
    return { found: false, isActive: false, destinationUrl: null };
  }

  let dynamicQr: {
    id: string;
    profile_id: string;
    code: string;
    destination_url: string;
    title: string;
    is_active: boolean;
    campaign_id?: string | null;
  } | null = null;

  let usedAdmin = false;
  try {
    // Prefer admin client to differentiate between inactive vs non-existent QRs
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: record } = await supabaseAdmin
      .from("dynamic_qrs")
      .select("id, profile_id, code, destination_url, title, is_active, campaign_id")
      .eq("code", code)
      .maybeSingle();
    dynamicQr = record ?? null;
    usedAdmin = true;
  } catch {
    // Fallback to publishable client
    try {
      const sb = publicClient();
      const { data: record } = await sb
        .from("dynamic_qrs")
        .select("id, profile_id, code, destination_url, title, is_active, campaign_id")
        .eq("code", code)
        .maybeSingle();
      dynamicQr = record ?? null;
    } catch {
      return { found: false, isActive: false, destinationUrl: null };
    }
  }

  if (!dynamicQr) {
    return { found: false, isActive: false, destinationUrl: null };
  }

  if (!dynamicQr.is_active) {
    return {
      found: true,
      isActive: false,
      destinationUrl: null,
      title: dynamicQr.title,
      id: dynamicQr.id,
      profileId: dynamicQr.profile_id,
    };
  }

  // Verify creator profile is active and account is not suspended
  try {
    if (usedAdmin) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("active, user_id")
        .eq("id", dynamicQr.profile_id)
        .maybeSingle();
      if (!prof || !prof.active) {
        return {
          found: true,
          isActive: false,
          destinationUrl: null,
          title: dynamicQr.title,
          id: dynamicQr.id,
          profileId: dynamicQr.profile_id,
        };
      }
      const { data: roleRow, error: roleErr } = await supabaseAdmin
        .from("user_roles")
        .select("suspended")
        .eq("user_id", prof.user_id)
        .maybeSingle();
      // Fail closed: an unverifiable suspension state must not
      // resolve to a live destination.
      if (roleErr || roleRow?.suspended) {
        return {
          found: true,
          isActive: false,
          destinationUrl: null,
          title: dynamicQr.title,
          id: dynamicQr.id,
          profileId: dynamicQr.profile_id,
        };
      }
    } else {
      const sb = publicClient();
      // Fail closed on this fallback path: without the profile's
      // user_id and a readable user_roles row, suspension cannot be
      // verified, so the QR must not resolve to its destination.
      // (Previously a profiles/user_roles read error silently
      // skipped the suspension check and failed open.)
      const inactive = {
        found: true,
        isActive: false,
        destinationUrl: null,
        title: dynamicQr.title,
        id: dynamicQr.id,
        profileId: dynamicQr.profile_id,
      };
      const { data: prof, error: profErr } = await sb
        .from("profiles")
        .select("active, user_id")
        .eq("id", dynamicQr.profile_id)
        .maybeSingle();
      if (profErr || !prof || !prof.active || !prof.user_id) {
        return inactive;
      }
      const { data: roleRow, error: roleErr } = await sb
        .from("user_roles")
        .select("suspended")
        .eq("user_id", prof.user_id)
        .maybeSingle();
      if (roleErr || roleRow?.suspended) {
        return inactive;
      }
    }
  } catch {
    return {
      found: true,
      isActive: false,
      destinationUrl: null,
      title: dynamicQr.title,
      id: dynamicQr.id,
      profileId: dynamicQr.profile_id,
    };
  }

  let destinationUrl = dynamicQr.destination_url;
  if (dynamicQr.campaign_id) {
    try {
      let campaign: {
        profile_id?: string | null;
        utm_source: string | null;
        utm_medium: string | null;
        utm_campaign: string | null;
        utm_term: string | null;
        utm_content: string | null;
        is_active: boolean | null;
      } | null = null;

      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: record } = await supabaseAdmin
          .from("campaigns")
          .select(
            "profile_id, utm_source, utm_medium, utm_campaign, utm_term, utm_content, is_active",
          )
          .eq("id", dynamicQr.campaign_id)
          .maybeSingle();
        campaign = record;
      } catch {
        const sb = publicClient();
        const { data: record } = await sb
          .from("campaigns")
          .select(
            "profile_id, utm_source, utm_medium, utm_campaign, utm_term, utm_content, is_active",
          )
          .eq("id", dynamicQr.campaign_id)
          .maybeSingle();
        campaign = record;
      }

      // Only the owning profile's campaign may rewrite the destination.
      if (
        campaign &&
        campaign.is_active !== false &&
        campaign.profile_id === dynamicQr.profile_id
      ) {
        const { injectUtmParameters } = await import("@/lib/campaigns");
        destinationUrl = injectUtmParameters(destinationUrl, campaign);
      }
    } catch {
      // Continue with raw destinationUrl if campaign query fails
    }
  }

  // Enforce safe redirect target before recording scan or returning destinationUrl
  if (!isSafeQrDestination(destinationUrl)) {
    return {
      found: true,
      isActive: false,
      destinationUrl: null,
      title: dynamicQr.title,
      id: dynamicQr.id,
      profileId: dynamicQr.profile_id,
    };
  }

  const userAgent = headers?.userAgent || "";
  const referrer = headers?.referrer || "";
  const deviceType = /mobile|iphone|android|ipad|ipod/i.test(userAgent)
    ? "mobile"
    : /tablet/i.test(userAgent)
      ? "tablet"
      : /bot|crawl|spider/i.test(userAgent)
        ? "bot"
        : "desktop";

  void recordScanTelemetry({
    code: dynamicQr.code,
    qrId: dynamicQr.id,
    profileId: dynamicQr.profile_id,
    userAgent,
    referrer,
    deviceType,
    ipHash: headers?.ipHash,
    timestamp: new Date().toISOString(),
  });

  return {
    found: true,
    isActive: true,
    destinationUrl: destinationUrl.trim(),
    title: dynamicQr.title,
    id: dynamicQr.id,
    profileId: dynamicQr.profile_id,
  };
}

/**
 * Fast Dynamic QR lookup server function for the /r/$code redirect route.
 */
export const resolveDynamicQr = createServerFn({ method: "GET" })
  .validator((d: { code: string }) => ({
    code: String(d.code).trim().slice(0, 128),
  }))
  .handler(async ({ data }): Promise<DynamicQrResolveResult> => {
    let userAgent = "";
    let referrer = "";
    let ipHash = "";
    try {
      userAgent = getRequestHeader("user-agent") || "";
      referrer = getRequestHeader("referer") || getRequestHeader("referrer") || "";
      // Edge-set header only; forwarded headers are client-spoofable.
      const ip = getRequestHeader("cf-connecting-ip") || "unknown";
      const day = new Date().toISOString().slice(0, 10);
      const buf = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(`qr:${ip}:${day}`),
      );
      ipHash = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 32);
    } catch {
      // Request headers not accessible in this context
    }
    // Enumeration / abuse guard for /r/{code} and /s/{code} (both
    // resolve here): 600 lookups/minute per IP and 300/minute per
    // code + IP, answered as not-found so throttling leaks nothing
    // about which codes exist. Legitimate shop scans stay far below
    // this; slug guessing does not.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const ipAllowed = await checkRateLimit(supabaseAdmin, `qr_resolve:${ipHash}`, 600);
      const codeAllowed = ipAllowed
        ? await checkRateLimit(supabaseAdmin, `qr_resolve_code:${data.code}:${ipHash}`, 300)
        : false;
      if (!ipAllowed || !codeAllowed) {
        return { found: false, isActive: false, destinationUrl: null };
      }
    } catch {
      // Admin client unavailable: in-memory limiter still applies.
      if (!checkMemoryRateLimit(`qr_resolve:${ipHash}`, 600)) {
        return { found: false, isActive: false, destinationUrl: null };
      }
    }
    try {
      const { setResponseHeader } = await import("@tanstack/react-start/server");
      setResponseHeader("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
      setResponseHeader("Pragma", "no-cache");
    } catch {
      // In non-server context
    }
    const res = await resolveDynamicQrCore(data.code, { userAgent, referrer, ipHash });
    if (res.destinationUrl && !isSafeQrDestination(res.destinationUrl)) {
      return {
        ...res,
        isActive: false,
        destinationUrl: null,
      };
    }
    return res;
  });

/**
 * Lists all dynamic QRs belonging to the authenticated user's profile with scan aggregates.
 */
export const getDynamicQrs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Unauthorized or profile not found");

    let qrs: any[] = [];
    try {
      const { data: records, error } = await supabaseAdmin
        .from("dynamic_qrs")
        .select("*")
        .eq("profile_id", data.profileId)
        .order("created_at", { ascending: false });
      if (error) {
        console.warn("dynamic_qrs query error:", error.message);
        return [];
      }
      qrs = records ?? [];
    } catch {
      return [];
    }
    if (!qrs || qrs.length === 0) return [];

    try {
      const { data: scans } = await supabaseAdmin
        .from("dynamic_qr_scans")
        .select("qr_id, code, scanned_at")
        .eq("profile_id", data.profileId);

      const { data: campaigns } = await supabaseAdmin
        .from("campaigns")
        .select("*")
        .eq("profile_id", data.profileId);

      const campaignMap = new Map((campaigns ?? []).map((c) => [c.id, c]));

      const statsMap = new Map<string, { totalScans: number; lastScannedAt: string | null }>();
      const qrStatLookup = new Map<string, { totalScans: number; lastScannedAt: string | null }>();
      for (const qr of qrs) {
        const initial = { totalScans: 0, lastScannedAt: null };
        qrStatLookup.set(qr.id, initial);
        qrStatLookup.set(qr.code, initial);
        statsMap.set(qr.id, initial);
      }

      for (const s of scans ?? []) {
        const stat = (s.qr_id ? qrStatLookup.get(s.qr_id) : undefined) || qrStatLookup.get(s.code);
        if (stat) {
          stat.totalScans++;
          if (
            !stat.lastScannedAt ||
            (s.scanned_at && new Date(s.scanned_at) > new Date(stat.lastScannedAt))
          ) {
            stat.lastScannedAt = s.scanned_at;
          }
        }
      }
      return qrs.map((qr) => {
        const st = statsMap.get(qr.id);
        return {
          ...qr,
          total_scans: st?.totalScans ?? 0,
          last_scanned_at: st?.lastScannedAt ?? null,
          campaign: qr.campaign_id ? (campaignMap.get(qr.campaign_id) ?? null) : null,
        };
      });
    } catch {
      return qrs.map((qr) => ({ ...qr, total_scans: 0, last_scanned_at: null, campaign: null }));
    }
  });

export function validateCreateDynamicQrInput(d: {
  profileId: string;
  code: string;
  destinationUrl: string;
  title?: string;
  campaignId?: string | null;
  qrStyle?: Record<string, unknown>;
}) {
  const slugVal = validateQrSlug(d.code);
  if (!slugVal.ok) throw new Error(slugVal.message);
  const url = capDestinationUrl(d.destinationUrl);
  if (!isSafeQrDestination(url)) {
    throw new Error("Enter a valid public destination URL starting with https://");
  }
  return {
    profileId: String(d.profileId),
    code: String(d.code).trim(),
    destinationUrl: url,
    title: d.title ? String(d.title).trim().slice(0, 80) : "Untitled QR",
    campaignId: d.campaignId ? String(d.campaignId).slice(0, 64) : null,
    qrStyle: capQrStyle(d.qrStyle) ?? {},
  };
}

/**
 * Creates a new dynamic QR for an authenticated creator profile.
 */
export const createDynamicQrFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(validateCreateDynamicQrInput)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Unauthorized or profile not found");
    // Dynamic QRs are a Business feature in the dashboard; enforce it
    // here too so the API cannot be used to bypass the UI lock.
    const { isPlatformAdmin, requireBusinessProfile } = await import("./plan-gate.server");
    const gated = await requireBusinessProfile(
      supabaseAdmin,
      context.userId,
      data.profileId,
      "Dynamic QR codes",
    );

    // Create rate limit per account: bulk slug squatting / spam
    // redirects stop at 20 new codes a minute.
    const createAllowed = await checkRateLimit(
      supabaseAdmin,
      `qr_create_user:${context.userId}`,
      20,
    );
    if (!createAllowed) {
      throw new Error("Too many QR codes created. Wait a minute and try again.");
    }

    // Plan quota (Free 1 / Pro 10 / Business 50; platform admins get
    // the Business ceiling via the gate above, not unlimited).
    const quota = (await isPlatformAdmin(supabaseAdmin, context.userId))
      ? dynamicQrLimit("business")
      : dynamicQrLimit(gated.plan);
    const { count: existingCount } = await supabaseAdmin
      .from("dynamic_qrs")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", data.profileId);
    if ((existingCount ?? 0) >= quota) {
      throw new Error(
        `Your plan includes ${quota} dynamic QR code${quota === 1 ? "" : "s"}. Delete an unused code or upgrade to create more.`,
      );
    }

    await requireOwnedCampaign(supabaseAdmin, data.campaignId, data.profileId);

    const { data: created, error } = await supabaseAdmin
      .from("dynamic_qrs")
      .insert({
        profile_id: data.profileId,
        code: data.code,
        destination_url: data.destinationUrl,
        title: data.title,
        campaign_id: data.campaignId,
        qr_style: data.qrStyle as any,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error("This QR code slug is already in use. Please pick another.");
      }
      throw error;
    }
    return created;
  });

export function validateUpdateDynamicQrInput(d: {
  id: string;
  profileId: string;
  destinationUrl?: string;
  title?: string;
  campaignId?: string | null;
  isActive?: boolean;
  qrStyle?: Record<string, unknown>;
}) {
  const destinationUrl =
    d.destinationUrl !== undefined ? capDestinationUrl(d.destinationUrl) : undefined;
  if (destinationUrl && !isSafeQrDestination(destinationUrl)) {
    throw new Error("Enter a valid public destination URL starting with https://");
  }
  return {
    id: String(d.id),
    profileId: String(d.profileId),
    destinationUrl,
    title: d.title ? d.title.trim().slice(0, 80) : undefined,
    campaignId:
      d.campaignId !== undefined
        ? d.campaignId
          ? String(d.campaignId).slice(0, 64)
          : null
        : undefined,
    isActive: typeof d.isActive === "boolean" ? d.isActive : undefined,
    qrStyle: capQrStyle(d.qrStyle),
  };
}

/**
 * Updates destination URL, title, qrStyle, or active status of a dynamic QR.
 */
export const updateDynamicQrFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(validateUpdateDynamicQrInput)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Unauthorized or profile not found");
    const { requireBusinessProfile } = await import("./plan-gate.server");
    await requireBusinessProfile(supabaseAdmin, context.userId, data.profileId, "Dynamic QR codes");
    await requireOwnedCampaign(supabaseAdmin, data.campaignId, data.profileId);

    const updates: Database["public"]["Tables"]["dynamic_qrs"]["Update"] = {
      updated_at: new Date().toISOString(),
    };
    if (data.destinationUrl !== undefined) updates.destination_url = data.destinationUrl;
    if (data.title !== undefined) updates.title = data.title;
    if (data.campaignId !== undefined) updates.campaign_id = data.campaignId;
    if (data.isActive !== undefined) updates.is_active = data.isActive;
    if (data.qrStyle !== undefined) updates.qr_style = data.qrStyle as any;

    const { data: updated, error } = await supabaseAdmin
      .from("dynamic_qrs")
      .update(updates)
      .eq("id", data.id)
      .eq("profile_id", data.profileId)
      .select()
      .single();

    if (error) throw error;
    return updated;
  });

/**
 * Deletes a dynamic QR code.
 */
export const deleteDynamicQrFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { id: string; profileId: string }) => ({
    id: String(d.id),
    profileId: String(d.profileId),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Unauthorized or profile not found");

    const { error } = await supabaseAdmin
      .from("dynamic_qrs")
      .delete()
      .eq("id", data.id)
      .eq("profile_id", data.profileId);
    if (error) throw error;
    return { ok: true };
  });

// ==========================================
// SCAN ANALYTICS AGGREGATIONS & SERVER FN
// ==========================================

export type DetectedOS = "iOS" | "Android" | "macOS" | "Windows" | "Linux" | "Other";
export type DetectedDevice = "mobile" | "desktop" | "tablet" | "other";

export function parseOperatingSystem(userAgent: string | null | undefined): DetectedOS {
  if (!userAgent) return "Other";
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/macintosh|mac os x/i.test(ua)) return "macOS";
  if (/windows|win32|win64/i.test(ua)) return "Windows";
  if (/linux/i.test(ua) && !/android/i.test(ua)) return "Linux";
  return "Other";
}

export function parseDeviceCategory(
  userAgent: string | null | undefined,
  deviceType?: string | null,
): DetectedDevice {
  if (deviceType === "mobile" || deviceType === "tablet" || deviceType === "desktop") {
    return deviceType;
  }
  if (!userAgent) return "desktop";
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet/i.test(ua) || (ua.includes("android") && !ua.includes("mobile"))) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|android/i.test(ua)) {
    return "mobile";
  }
  return "desktop";
}

export function parseReferrerChannel(referrer: string | null | undefined): string {
  if (!referrer || !referrer.trim()) return "Direct / Camera Scan";
  const trimmed = referrer.trim().toLowerCase();
  if (trimmed === "direct" || trimmed === "camera" || trimmed === "none") {
    return "Direct / Camera Scan";
  }
  try {
    const raw = referrer.startsWith("http") ? referrer : `https://${referrer}`;
    const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
    if (/(^|\.)(instagram\.com)$/i.test(host)) return "Instagram";
    if (/(^|\.)(tiktok\.com)$/i.test(host)) return "TikTok";
    if (/(^|\.)(youtube\.com|youtu\.be)$/i.test(host)) return "YouTube";
    if (/(^|\.)(twitter\.com|x\.com|t\.co)$/i.test(host)) return "X / Twitter";
    if (/(^|\.)(facebook\.com|fb\.com)$/i.test(host)) return "Facebook";
    if (/(^|\.)(linkedin\.com)$/i.test(host)) return "LinkedIn";
    if (/(^|\.)(reddit\.com)$/i.test(host)) return "Reddit";
    if (/(^|\.)(google\.[a-z.]+)$/i.test(host)) return "Google Search";
    return host || "Other Web";
  } catch {
    return "Other Web";
  }
}

export function scanToClickRate(clicks: number, scans: number): string {
  if (!scans || scans <= 0) return "0.0%";
  const rate = (clicks / scans) * 100;
  return `${rate.toFixed(1)}%`;
}

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "Never scanned";
  const d = new Date(dateStr);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function checkScanAnalyticsEntitlement(
  plan: string | null | undefined,
  requestedDays = 7,
): {
  allowedDays: number;
  isLockedTimeframe: boolean;
  canAccessOsBreakdown: boolean;
  canExportCsv: boolean;
  isPaidPlan: boolean;
} {
  const paid = isPaid(plan);
  if (!paid) {
    return {
      allowedDays: 7,
      isLockedTimeframe: requestedDays > 7,
      canAccessOsBreakdown: false,
      canExportCsv: false,
      isPaidPlan: false,
    };
  }
  const safeDays = [7, 14, 30, 90].includes(requestedDays) ? requestedDays : 30;
  return {
    allowedDays: safeDays,
    isLockedTimeframe: false,
    canAccessOsBreakdown: true,
    canExportCsv: true,
    isPaidPlan: true,
  };
}

export function hourKeys(hours = 24, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = hours - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 3600 * 1000);
    out.push(d.toISOString().slice(0, 13).replace("T", " ") + ":00");
  }
  return out;
}

export interface QrAnalyticsTimelinePoint {
  date: string;
  scans: number;
  uniqueScanners: number;
}

export interface QrAnalyticsDistributionItem<T extends string = string> {
  name: T;
  count: number;
  percentage: number;
}

export interface PerQrStatItem {
  qrId: string;
  code: string;
  title: string;
  destinationUrl: string;
  totalScans: number;
  uniqueScanners: number;
  lastScannedAt: string | null;
}

export interface QrScanLogItem {
  id: string;
  code: string;
  qrId: string | null;
  scannedAt: string;
  deviceType: string | null;
  userAgent: string | null;
  referrer: string | null;
  os: DetectedOS;
}

export interface QrAnalyticsResult {
  totalScans: number;
  uniqueScanners: number;
  timeframeDays: number;
  granularity: "day" | "hour";
  isPaidPlan: boolean;
  timeline: QrAnalyticsTimelinePoint[];
  osDistribution: QrAnalyticsDistributionItem<DetectedOS>[];
  deviceDistribution: QrAnalyticsDistributionItem<DetectedDevice>[];
  referrerDistribution: QrAnalyticsDistributionItem<string>[];
  perQrStats: PerQrStatItem[];
  scanLogs: QrScanLogItem[];
}

export function aggregateScanData(
  scans: Database["public"]["Tables"]["dynamic_qr_scans"]["Row"][],
  days: number,
  isPaidPlan: boolean,
  qrsMetadata: Array<{ id: string; code: string; title: string; destination_url: string }> = [],
  now = new Date(),
  granularity: "day" | "hour" = "day",
): QrAnalyticsResult {
  const isHourly = granularity === "hour" || days === 1;
  const keys = isHourly ? hourKeys(24, now) : dayKeys(days, now);
  const timelineMap = new Map<string, { date: string; scans: number; uniqueIps: Set<string> }>(
    keys.map((k) => [k, { date: k, scans: 0, uniqueIps: new Set<string>() }]),
  );

  const allScanners = new Set<string>();
  const osCounts: Record<DetectedOS, number> = {
    iOS: 0,
    Android: 0,
    macOS: 0,
    Windows: 0,
    Linux: 0,
    Other: 0,
  };
  const deviceCounts: Record<DetectedDevice, number> = {
    mobile: 0,
    desktop: 0,
    tablet: 0,
    other: 0,
  };
  const referrerCounts = new Map<string, number>();

  type PerQrAccumulator = {
    qrId: string;
    code: string;
    title: string;
    destinationUrl: string;
    totalScans: number;
    uniqueIps: Set<string>;
    lastScannedAt: string | null;
  };

  const perQrMap = new Map<string, PerQrAccumulator>();
  const qrLookup = new Map<string, PerQrAccumulator>();

  // Prepopulate metadata map using both id and code for lookup
  for (const qr of qrsMetadata) {
    const acc: PerQrAccumulator = {
      qrId: qr.id,
      code: qr.code,
      title: qr.title,
      destinationUrl: qr.destination_url,
      totalScans: 0,
      uniqueIps: new Set(),
      lastScannedAt: null,
    };
    perQrMap.set(qr.id, acc);
    qrLookup.set(qr.id, acc);
    qrLookup.set(qr.code, acc);
  }

  const scanLogs: QrScanLogItem[] = [];

  for (const s of scans) {
    const scannerKey = s.ip_hash || s.user_agent || s.id;
    allScanners.add(scannerKey);

    const timeKey = isHourly
      ? s.scanned_at
        ? new Date(s.scanned_at).toISOString().slice(0, 13).replace("T", " ") + ":00"
        : ""
      : (s.scanned_at || "").slice(0, 10);

    const timelineItem = timelineMap.get(timeKey);
    if (timelineItem) {
      timelineItem.scans++;
      timelineItem.uniqueIps.add(scannerKey);
    }

    const os = parseOperatingSystem(s.user_agent);
    osCounts[os] = (osCounts[os] || 0) + 1;

    const dev = parseDeviceCategory(s.user_agent, s.device_type);
    deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;

    const ref = parseReferrerChannel(s.referrer);
    referrerCounts.set(ref, (referrerCounts.get(ref) || 0) + 1);

    let qrStat = (s.qr_id ? qrLookup.get(s.qr_id) : undefined) || qrLookup.get(s.code);
    if (!qrStat) {
      const key = s.qr_id || s.code;
      qrStat = {
        qrId: s.qr_id || "",
        code: s.code,
        title: s.code,
        destinationUrl: "",
        totalScans: 0,
        uniqueIps: new Set(),
        lastScannedAt: null,
      };
      perQrMap.set(key, qrStat);
      if (s.qr_id) qrLookup.set(s.qr_id, qrStat);
      qrLookup.set(s.code, qrStat);
    }
    qrStat.totalScans++;
    qrStat.uniqueIps.add(scannerKey);
    if (!qrStat.lastScannedAt || (s.scanned_at && s.scanned_at > qrStat.lastScannedAt)) {
      qrStat.lastScannedAt = s.scanned_at;
    }

    if (isPaidPlan) {
      scanLogs.push({
        id: s.id,
        code: s.code,
        qrId: s.qr_id,
        scannedAt: s.scanned_at,
        deviceType: s.device_type,
        userAgent: s.user_agent,
        referrer: s.referrer,
        os,
      });
    }
  }

  const totalScans = scans.length;
  const uniqueScanners = allScanners.size;

  const timeline: QrAnalyticsTimelinePoint[] = keys.map((k) => {
    const item = timelineMap.get(k)!;
    return {
      date: k,
      scans: item.scans,
      uniqueScanners: item.uniqueIps.size,
    };
  });

  // Server-side entitlement protection: only paid plans receive detailed distribution breakdowns
  const osDistribution: QrAnalyticsDistributionItem<DetectedOS>[] = isPaidPlan
    ? (Object.keys(osCounts) as DetectedOS[])
        .map((os) => ({
          name: os,
          count: osCounts[os],
          percentage: totalScans > 0 ? Math.round((osCounts[os] / totalScans) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.count - a.count)
    : [];

  const deviceDistribution: QrAnalyticsDistributionItem<DetectedDevice>[] = isPaidPlan
    ? (Object.keys(deviceCounts) as DetectedDevice[])
        .map((dev) => ({
          name: dev,
          count: deviceCounts[dev],
          percentage: totalScans > 0 ? Math.round((deviceCounts[dev] / totalScans) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.count - a.count)
    : [];

  const referrerDistribution: QrAnalyticsDistributionItem<string>[] = isPaidPlan
    ? Array.from(referrerCounts.entries())
        .map(([ref, count]) => ({
          name: ref,
          count,
          percentage: totalScans > 0 ? Math.round((count / totalScans) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.count - a.count)
    : [];

  const perQrStats: PerQrStatItem[] = Array.from(perQrMap.values())
    .map((q) => ({
      qrId: q.qrId,
      code: q.code,
      title: q.title,
      destinationUrl: q.destinationUrl,
      totalScans: q.totalScans,
      uniqueScanners: q.uniqueIps.size,
      lastScannedAt: q.lastScannedAt,
    }))
    .sort((a, b) => b.totalScans - a.totalScans);

  return {
    totalScans,
    uniqueScanners,
    timeframeDays: days,
    granularity: isHourly ? "hour" : "day",
    isPaidPlan,
    timeline,
    osDistribution,
    deviceDistribution,
    referrerDistribution,
    perQrStats,
    scanLogs,
  };
}

/**
 * Server function to fetch QR scan analytics for an authenticated creator.
 * Enforces profile ownership and Plan-based entitlements.
 */
export const getQrAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: { profileId: string; qrId?: string; days?: number; granularity?: "day" | "hour" }) => ({
      profileId: String(d.profileId),
      qrId: d.qrId ? String(d.qrId) : undefined,
      days: d.days ? Number(d.days) : 7,
      granularity: d.granularity === "hour" || d.days === 1 ? ("hour" as const) : ("day" as const),
    }),
  )
  .handler(async ({ data, context }): Promise<QrAnalyticsResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Strict profile ownership check
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id, plan, username")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Unauthorized or profile not found");

    // 2. If qrId provided, verify that the QR belongs to this profile
    if (data.qrId) {
      const { data: qr } = await supabaseAdmin
        .from("dynamic_qrs")
        .select("id, profile_id")
        .eq("id", data.qrId)
        .eq("profile_id", data.profileId)
        .maybeSingle();
      if (!qr) throw new Error("Dynamic QR not found or unauthorized");
    }

    // 3. Entitlement check for Free vs Pro/Business
    const entitlement = checkScanAnalyticsEntitlement(profile.plan, data.days);

    // 4. Timeframe calculation
    const isHourly = data.granularity === "hour" || data.days === 1;
    const since = isHourly
      ? new Date(Date.now() - 24 * 3600 * 1000)
      : new Date(Date.now() - (entitlement.allowedDays - 1) * 864e5);
    if (!isHourly) {
      since.setUTCHours(0, 0, 0, 0);
    }

    // 5. Query scans
    let query = supabaseAdmin
      .from("dynamic_qr_scans")
      .select("*")
      .eq("profile_id", data.profileId)
      .gte("scanned_at", since.toISOString())
      .order("scanned_at", { ascending: true });

    if (data.qrId) {
      query = query.eq("qr_id", data.qrId);
    }

    let scans: any[] = [];
    try {
      const { data: scansData, error } = await query;
      if (!error && scansData) scans = scansData;
    } catch {
      // safe fallback
    }

    // 6. Query dynamic_qrs metadata for title and destination
    let qrsMeta: any[] = [];
    try {
      let qrsQuery = supabaseAdmin
        .from("dynamic_qrs")
        .select("id, code, title, destination_url")
        .eq("profile_id", data.profileId);
      if (data.qrId) {
        qrsQuery = qrsQuery.eq("id", data.qrId);
      }
      const { data: metaData } = await qrsQuery;
      if (metaData) qrsMeta = metaData;
    } catch {
      // safe fallback
    }

    return aggregateScanData(
      scans ?? [],
      entitlement.allowedDays,
      entitlement.isPaidPlan,
      qrsMeta ?? [],
      new Date(),
      data.granularity,
    );
  });
