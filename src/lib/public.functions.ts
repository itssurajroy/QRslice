import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { Block, BlockData, MediaKit, Profile, PublicProduct } from "./types";
import { isPaid } from "./plans";
import { isValidEmail } from "./validation";
import { redisRateLimit } from "./redis";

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

async function ipKey(scope: string) {
  let ip = "unknown";
  try {
    // Only cf-connecting-ip is set by the edge (Cloudflare) and cannot be
    // spoofed by the client. x-forwarded-for / x-real-ip are client-supplied
    // when they reach the worker, so trusting them would let an attacker
    // rotate a fake IP per request and bypass every rate limit below.
    ip = getRequestHeader("cf-connecting-ip") || "unknown";
  } catch {
    ip = "unknown";
  }
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${scope}:${ip}:${day}`),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

async function getAdminClientIfConfigured() {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  return hasSupabaseAdminConfig() ? supabaseAdmin : null;
}

const MAX_RATE_LIMIT_KEYS = 2000;
const memoryRateLimits = new Map<string, { count: number; resetAt: number }>();

function checkMemoryRateLimit(key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const existing = memoryRateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    if (memoryRateLimits.size >= MAX_RATE_LIMIT_KEYS) {
      const oldestKey = memoryRateLimits.keys().next().value;
      if (oldestKey !== undefined) memoryRateLimits.delete(oldestKey);
    }
    memoryRateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= limit) {
    return false;
  }
  existing.count += 1;
  return true;
}

async function checkRateLimit(
  admin: Awaited<ReturnType<typeof getAdminClientIfConfigured>>,
  key: string,
  limit: number,
): Promise<boolean> {
  // Prefer distributed Upstash Redis rate limiting when configured.
  const redisResult = await redisRateLimit(key, limit, 60);
  if (redisResult !== null) {
    return redisResult.allowed;
  }
  if (admin) {
    try {
      const { data: allowed, error } = await admin.rpc("hit_rate", { _key: key, _limit: limit });
      if (!error && typeof allowed === "boolean") {
        return allowed;
      }
    } catch {
      // Fall back to bounded in-memory rate limiter if hit_rate RPC is unavailable
    }
  }
  return checkMemoryRateLimit(key, limit);
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    (typeof e.message === "string" &&
      (e.message.includes("PGRST205") ||
        e.message.includes("42P01") ||
        e.message.includes("schema cache") ||
        e.message.includes("Could not find the table") ||
        e.message.includes("does not exist")))
  );
}

function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  return (
    e.code === "42703" ||
    e.code === "PGRST204" ||
    (typeof e.message === "string" &&
      (e.message.includes("42703") ||
        e.message.includes("PGRST204") ||
        e.message.includes("column") ||
        e.message.includes("verified_")))
  );
}

export type PublicPageData = {
  profile: Omit<Profile, "user_id">;
  blocks: Block[];
  products: PublicProduct[];
  views: number;
};

interface StoredEvent {
  id: string;
  profile_id: string;
  block_id: string | null;
  type: "view" | "click";
  created_at: string;
}

const MAX_IN_MEMORY_EVENTS = 5000;
const MAX_IN_MEMORY_RECORDS = 500;
const serverEventStore: StoredEvent[] = [];

const memoryProfileReports: Array<{
  id: string;
  profile_id: string;
  username: string;
  reason: string;
  reporter_email: string;
  details: string | null;
  status: "pending" | "resolved" | "dismissed";
  created_at: string;
}> = [];

const memorySupportMessages: Array<{
  id: string;
  name: string;
  user_email: string;
  category: string;
  subject: string;
  message: string;
  status: "open" | "answered" | "closed";
  created_at: string;
}> = [];

// blockId -> Map<voterHash, optionId>
const memoryPollVotes = new Map<string, Map<string, string>>();
const memoryLeads: Array<{ profile_id: string; email: string; created_at: string }> = [];

export function resetServerEvents(): void {
  serverEventStore.length = 0;
}

export function getServerEvents(profileId?: string, sinceIso?: string): StoredEvent[] {
  return serverEventStore.filter((e) => {
    if (profileId && e.profile_id !== profileId) return false;
    if (sinceIso && e.created_at < sinceIso) return false;
    return true;
  });
}

// public_profiles view (migration 0011): display columns only — no user_id,
// no upi_id, and it already filters active = true AND account_active(user_id).
const BASE_PROFILE_COLS =
  "id, username, display_name, bio, avatar_url, theme, background, instagram, youtube, x_url, linkedin, plan, custom_domain, created_at, updated_at, remove_branding, qr_color";
const PROFILE_COLS = `${BASE_PROFILE_COLS}, verified_badge, verified_at, verified_category`;

async function fetchPublicProfile(sb: ReturnType<typeof publicClient>, username: string) {
  // upi_id is not in the public view; fetch it server-side only (admin client)
  // so the public UPI tip button keeps working without exposing it to anon listing.
  const withUpi = async <T extends { id: string } | null>(profile: T) => {
    if (!profile) return null;
    let upiId: string | null = null;
    let verificationTier: string | null = null;
    let verifiedReason: string | null = null;
    const admin = await getAdminClientIfConfigured();
    if (admin) {
      const { data } = await admin
        .from("profiles")
        .select("upi_id, verification_tier, verified_reason" as "*")
        .eq("id", profile.id)
        .maybeSingle();
      const row = data as unknown as Record<string, unknown> | null;
      upiId = typeof row?.upi_id === "string" ? row.upi_id : null;
      const rawTier = row?.verification_tier;
      if (typeof rawTier === "string" && (rawTier === "blue" || rawTier === "gold")) {
        verificationTier = rawTier;
      }
      const rawReason = row?.verified_reason;
      if (typeof rawReason === "string" && rawReason.trim()) {
        verifiedReason = rawReason.trim();
      }
    }
    const existingBadge = (profile as Record<string, unknown>).verified_badge;
    const effectiveBadge =
      verificationTier ?? (typeof existingBadge === "string" ? existingBadge : "none");
    // View guarantees active = true; keep the field for existing callers/UI.
    return {
      ...profile,
      upi_id: upiId,
      verified_badge: effectiveBadge,
      verified_category:
        verifiedReason ??
        ((profile as Record<string, unknown>).verified_category as string | null | undefined) ??
        null,
      active: true,
    };
  };
  try {
    const { data: profile, error } = await sb
      .from("public_profiles")
      .select(PROFILE_COLS)
      .eq("username", username)
      .maybeSingle();

    if (!error) {
      return { profile: await withUpi(profile), error: null };
    }

    if (isMissingColumnError(error)) {
      const { data: baseProfile, error: baseError } = await sb
        .from("public_profiles")
        .select(BASE_PROFILE_COLS)
        .eq("username", username)
        .maybeSingle();

      if (baseError) {
        return { profile: null, error: baseError };
      }

      return {
        profile: baseProfile
          ? await withUpi({
              ...baseProfile,
              verified_badge: "none",
              verified_at: null,
              verified_category: null,
            })
          : null,
        error: null,
      };
    }

    return { profile: null, error };
  } catch (err) {
    return { profile: null, error: err };
  }
}

export const getPublicPage = createServerFn({ method: "GET" })
  .validator((d: { username: string }) => ({
    username: String(d.username).toLowerCase().slice(0, 40),
  }))
  .handler(async ({ data }): Promise<PublicPageData | null> => {
    const sb = publicClient();
    const { profile, error } = await fetchPublicProfile(sb, data.username);
    if (error) {
      if (isMissingTableError(error)) return null;
      throw new Error("Service unavailable");
    }
    if (!profile || !profile.active) return null;
    const [{ data: blocks, error: blocksError }, { data: products, error: productsError }] =
      await Promise.all([
        sb
          .from("blocks")
          .select("*")
          .eq("profile_id", profile.id)
          .eq("active", true)
          .order("position"),
        sb
          .from("products")
          .select(
            "id, profile_id, title, slug, cover_url, summary, price_inr, description, image_url, payment_url, status, created_at",
          )
          .eq("profile_id", profile.id)
          .eq("status", "published"),
      ]);
    const resolvedBlocks = blocksError ? [] : (blocks ?? []);
    const resolvedProducts = productsError ? [] : (products ?? []);
    let views = serverEventStore.filter(
      (e) => e.profile_id === profile.id && e.type === "view",
    ).length;
    const admin = await getAdminClientIfConfigured();
    if (admin) {
      try {
        const { count } = await admin
          .from("block_events")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", profile.id)
          .eq("type", "view");
        views += count ?? 0;
      } catch {
        // Keep in-memory view count on error
      }
    }
    const now = Date.now();
    const rawBlocks = resolvedBlocks;
    const seoBlock = rawBlocks.find((b) => b.type === "seo");
    const seoData = (seoBlock?.data as BlockData | undefined) || {};

    // Server-side enforcement of link scheduling & expiry
    const activeBlocks = rawBlocks.filter((b) => {
      if (b.type === "seo") return false;
      const d = (b.data as BlockData | undefined) || {};
      if (d.scheduled_start) {
        const start = new Date(d.scheduled_start).getTime();
        if (!isNaN(start) && now < start) return false;
      }
      if (d.scheduled_end) {
        const end = new Date(d.scheduled_end).getTime();
        if (!isNaN(end) && now > end) return false;
      }
      return true;
    });

    // Hydrate persisted poll_votes counts onto active poll blocks (with PGRST205 fallback)
    const pollBlocks = activeBlocks.filter((b) => b.type === "poll");
    let blocksWithPollVotes = activeBlocks;
    if (pollBlocks.length > 0) {
      const voteCountsByBlock = new Map<string, Map<string, number>>();
      const pollIds = pollBlocks.map((b) => b.id);
      let loadedFromDb = false;
      if (admin) {
        try {
          const { data: votes, error: voteErr } = await admin
            .from("poll_votes")
            .select("block_id, option_id")
            .in("block_id", pollIds);
          if (!voteErr && votes) {
            loadedFromDb = true;
            for (const v of votes) {
              let optMap = voteCountsByBlock.get(v.block_id);
              if (!optMap) {
                optMap = new Map<string, number>();
                voteCountsByBlock.set(v.block_id, optMap);
              }
              optMap.set(v.option_id, (optMap.get(v.option_id) || 0) + 1);
            }
          }
        } catch {
          // Fallback to in-memory poll votes below
        }
      }
      if (!loadedFromDb) {
        for (const bid of pollIds) {
          const memMap = memoryPollVotes.get(bid);
          if (memMap) {
            const optMap = new Map<string, number>();
            for (const optId of memMap.values()) {
              optMap.set(optId, (optMap.get(optId) || 0) + 1);
            }
            voteCountsByBlock.set(bid, optMap);
          }
        }
      }
      if (voteCountsByBlock.size > 0) {
        blocksWithPollVotes = activeBlocks.map((b): Block => {
          if (b.type !== "poll") return b;
          const optMap = voteCountsByBlock.get(b.id);
          if (!optMap) return b;
          const bData = ((b.data as BlockData | undefined) ?? {}) as BlockData;
          if (!Array.isArray(bData.poll_options)) return b;
          return {
            ...b,
            data: {
              ...(b.data && typeof b.data === "object" && !Array.isArray(b.data) ? b.data : {}),
              poll_options: bData.poll_options.map((opt) => ({
                ...opt,
                votes: (opt.votes || 0) + (optMap.get(opt.id) || 0),
              })),
            } as unknown as Block["data"],
          };
        });
      }
    }

    const enrichedProfile = {
      ...profile,
      verified_badge: profile.verified_badge ?? "none",
      verified_at: profile.verified_at ?? null,
      verified_category: profile.verified_category ?? null,
      meta_title: (seoData as Record<string, unknown>).meta_title || null,
      meta_description: (seoData as Record<string, unknown>).meta_description || null,
      og_image_url: (seoData as Record<string, unknown>).og_image_url || null,
    };

    return {
      profile: enrichedProfile as unknown as PublicPageData["profile"],
      blocks: blocksWithPollVotes,
      products: resolvedProducts as PublicProduct[],
      views,
    };
  });

export type MediaKitData = {
  profile: Omit<Profile, "user_id">;
  kit: MediaKit | null;
  views30: number;
  clicks30: number;
  links: { title: string; url: string }[];
};

export const getPublicMediaKit = createServerFn({ method: "GET" })
  .validator((d: { username: string }) => ({
    username: String(d.username).toLowerCase().slice(0, 40),
  }))
  .handler(async ({ data }): Promise<MediaKitData | null> => {
    const sb = publicClient();
    const { profile } = await fetchPublicProfile(sb, data.username);
    if (!profile || !profile.active || !isPaid(profile.plan)) return null;
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    let views30 = 0;
    let clicks30 = 0;
    const admin = await getAdminClientIfConfigured();
    if (admin) {
      try {
        const [v, c] = await Promise.all([
          admin
            .from("block_events")
            .select("id", { count: "exact", head: true })
            .eq("profile_id", profile.id)
            .eq("type", "view")
            .gte("created_at", since),
          admin
            .from("block_events")
            .select("id", { count: "exact", head: true })
            .eq("profile_id", profile.id)
            .eq("type", "click")
            .gte("created_at", since),
        ]);
        views30 = v.count ?? 0;
        clicks30 = c.count ?? 0;
      } catch {
        // Graceful fallback if admin client is unavailable
      }
    }
    const [{ data: kit }, { data: links }] = await Promise.all([
      sb.from("media_kits").select("*").eq("profile_id", profile.id).maybeSingle(),
      sb
        .from("blocks")
        .select("title, url")
        .eq("profile_id", profile.id)
        .eq("active", true)
        .eq("type", "link")
        .order("position"),
    ]);
    return {
      profile: profile as Omit<Profile, "user_id">,
      kit: (kit ?? null) as MediaKit | null,
      views30,
      clicks30,
      links: (links ?? []).flatMap((l) =>
        l.title && l.url ? [{ title: l.title, url: l.url }] : [],
      ),
    };
  });

export const recordEvent = createServerFn({ method: "POST" })
  .validator((d: { profileId: string; blockId?: string | null; type: "view" | "click" }) => {
    if (d.type !== "view" && d.type !== "click") throw new Error("bad type");
    return {
      profileId: String(d.profileId),
      blockId: d.blockId ? String(d.blockId) : null,
      type: d.type,
    };
  })
  .handler(async ({ data }) => {
    const { data: visible } = await publicClient()
      .from("public_profiles")
      .select("id")
      .eq("id", data.profileId)
      .maybeSingle();
    if (!visible) return { ok: false };
    if (data.blockId) {
      const { data: b } = await publicClient()
        .from("blocks")
        .select("id")
        .eq("id", data.blockId)
        .eq("profile_id", data.profileId)
        .eq("active", true)
        .maybeSingle();
      if (!b) return { ok: false };
    }

    const admin = await getAdminClientIfConfigured();
    const key = await ipKey(`ev:${data.profileId}`);
    const allowed = await checkRateLimit(admin, key, 60);
    if (!allowed) return { ok: false };
    const globalAllowed = await checkRateLimit(admin, await ipKey("ev:all"), 180);
    if (!globalAllowed) return { ok: false };

    let insertedToDb = false;
    if (admin) {
      try {
        const { error } = await admin.from("block_events").insert({
          profile_id: data.profileId,
          block_id: data.blockId,
          type: data.type,
        });
        if (!error) insertedToDb = true;
      } catch {
        // Fall back to in-memory buffer on missing table / transient failure
      }
    }

    if (!insertedToDb) {
      const newEvent: StoredEvent = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        profile_id: data.profileId,
        block_id: data.blockId,
        type: data.type,
        created_at: new Date().toISOString(),
      };
      serverEventStore.push(newEvent);
      if (serverEventStore.length > MAX_IN_MEMORY_EVENTS) {
        serverEventStore.splice(0, serverEventStore.length - MAX_IN_MEMORY_EVENTS);
      }
    }
    return { ok: true };
  });

export const getCreatorAnalyticsCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string; days: number }) => ({
    profileId: String(d.profileId).trim(),
    days: Math.min(365, Math.max(1, Number(d.days) || 7)),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: owned } = await supabaseAdmin
      .from("profiles")
      .select("id, plan")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!owned) throw new Error("Unauthorized");

    const { allowedAnalyticsDays } = await import("./plan-gate.server");
    const days = await allowedAnalyticsDays(
      supabaseAdmin,
      context.userId,
      (owned as { plan?: string }).plan,
      data.days,
    );
    let views = 0;
    let clicks = 0;
    const since = new Date(Date.now() - (days - 1) * 864e5);
    since.setUTCHours(0, 0, 0, 0);
    const sinceIso = since.toISOString();

    try {
      const [vRes, cRes] = await Promise.all([
        supabaseAdmin
          .from("block_events")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", data.profileId)
          .eq("type", "view")
          .gte("created_at", sinceIso),
        supabaseAdmin
          .from("block_events")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", data.profileId)
          .eq("type", "click")
          .gte("created_at", sinceIso),
      ]);
      views = vRes.count ?? 0;
      clicks = cRes.count ?? 0;
    } catch {
      // handled below
    }

    const mem = getServerEvents(data.profileId, sinceIso);
    views += mem.filter((e) => e.type === "view").length;
    clicks += mem.filter((e) => e.type === "click").length;

    return { views, clicks };
  });

export const getCreatorEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string; days: number }) => ({
    profileId: String(d.profileId).trim(),
    days: Math.min(365, Math.max(1, Number(d.days) || 7)),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: owned } = await supabaseAdmin
      .from("profiles")
      .select("id, plan")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!owned) throw new Error("Unauthorized");

    const { allowedAnalyticsDays } = await import("./plan-gate.server");
    const days = await allowedAnalyticsDays(
      supabaseAdmin,
      context.userId,
      (owned as { plan?: string }).plan,
      data.days,
    );
    const since = new Date(Date.now() - (days - 1) * 864e5);
    since.setUTCHours(0, 0, 0, 0);
    const sinceIso = since.toISOString();
    const out: Array<{ type: "view" | "click"; block_id: string | null; created_at: string }> = [];

    try {
      const res = await supabaseAdmin
        .from("block_events")
        .select("type, block_id, created_at")
        .eq("profile_id", data.profileId)
        .gte("created_at", sinceIso)
        .order("created_at")
        .limit(5000);
      if (res.data) {
        out.push(
          ...(res.data as Array<{
            type: "view" | "click";
            block_id: string | null;
            created_at: string;
          }>),
        );
      }
    } catch {
      // handled below
    }

    const mem = getServerEvents(data.profileId, sinceIso);
    out.push(
      ...mem.map((e) => ({
        type: e.type,
        block_id: e.block_id,
        created_at: e.created_at,
      })),
    );

    return out;
  });

export const submitLead = createServerFn({ method: "POST" })
  .validator((d: { profileId: string; email: string }) => ({
    profileId: String(d.profileId),
    email: String(d.email).trim().slice(0, 254),
  }))
  .handler(async ({ data }) => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(data.email))
      return { ok: false, message: "Enter a valid email." };
    const { data: profile } = await publicClient()
      .from("public_profiles")
      .select("plan")
      .eq("id", data.profileId)
      .maybeSingle();
    if (!profile || !isPaid(profile.plan))
      return { ok: false, message: "Email capture is unavailable." };
    const admin = await getAdminClientIfConfigured();
    const key = await ipKey(`lead:${data.profileId}`);
    const allowed = await checkRateLimit(admin, key, 5);
    if (!allowed) return { ok: false, message: "Too many tries. Wait a minute." };
    // Global per-IP cap so rotating profileIds cannot bypass the per-profile limit.
    const globalAllowed = await checkRateLimit(admin, await ipKey("lead:all"), 20);
    if (!globalAllowed) return { ok: false, message: "Too many tries. Wait a minute." };
    const saveLeadToMemory = () => {
      memoryLeads.unshift({
        profile_id: data.profileId,
        email: data.email,
        created_at: new Date().toISOString(),
      });
      if (memoryLeads.length > MAX_IN_MEMORY_RECORDS) {
        memoryLeads.length = MAX_IN_MEMORY_RECORDS;
      }
    };
    if (!admin) {
      saveLeadToMemory();
      return { ok: true, message: "You're on the list." };
    }
    try {
      const { error } = await admin
        .from("leads")
        .insert({ profile_id: data.profileId, email: data.email });
      if (error) {
        if (isMissingTableError(error)) {
          saveLeadToMemory();
          return { ok: true, message: "You're on the list." };
        }
        return { ok: false, message: "Something went wrong, try again" };
      }
      return { ok: true, message: "You're on the list." };
    } catch (err) {
      if (isMissingTableError(err)) {
        saveLeadToMemory();
        return { ok: true, message: "You're on the list." };
      }
      return { ok: false, message: "Something went wrong, try again" };
    }
  });

export const submitProfileReportFn = createServerFn({ method: "POST" })
  .validator(
    (d: {
      profileId: string;
      username: string;
      reason: string;
      reporterEmail?: string;
      details?: string;
    }) => {
      const profileId = String(d.profileId || "").trim();
      const username = String(d.username || "")
        .trim()
        .slice(0, 64);
      const reason = String(d.reason || "")
        .trim()
        .slice(0, 200);
      const rawEmail = String(d.reporterEmail || "")
        .trim()
        .toLowerCase()
        .slice(0, 254);
      const reporterEmail = rawEmail || "anonymous@qrslice.com";
      const details = d.details ? String(d.details).trim().slice(0, 2000) : undefined;
      if (!profileId || !username || !reason) {
        throw new Error("Profile, username, and reason are required.");
      }
      if (rawEmail && rawEmail !== "anonymous@qrslice.com" && !isValidEmail(rawEmail)) {
        throw new Error("Please enter a valid email address.");
      }
      return { profileId, username, reason, reporterEmail, details };
    },
  )
  .handler(async ({ data }) => {
    const id = `rep_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const nowIso = new Date().toISOString();

    const saveToMemory = () => {
      memoryProfileReports.unshift({
        id,
        profile_id: data.profileId,
        username: data.username,
        reason: data.reason,
        reporter_email: data.reporterEmail,
        details: data.details ?? null,
        status: "pending",
        created_at: nowIso,
      });
      if (memoryProfileReports.length > MAX_IN_MEMORY_RECORDS) {
        memoryProfileReports.length = MAX_IN_MEMORY_RECORDS;
      }
    };

    const admin = await getAdminClientIfConfigured();
    const rlKey = await ipKey(`report:${data.profileId}`);
    const allowed = await checkRateLimit(admin, rlKey, 5);
    if (!allowed) {
      throw new Error("Too many reports submitted. Please wait a minute and try again.");
    }
    const globalAllowed = await checkRateLimit(admin, await ipKey("report:all"), 10);
    if (!globalAllowed) {
      throw new Error("Too many reports submitted. Please wait a minute and try again.");
    }

    if (!admin) {
      saveToMemory();
      return { ok: true, reportId: id };
    }

    try {
      const { error } = await admin.from("profile_reports").insert({
        id,
        profile_id: data.profileId,
        username: data.username,
        reason: data.reason,
        reporter_email: data.reporterEmail,
        details: data.details ?? null,
        status: "pending",
      });
      if (error) {
        if (isMissingTableError(error)) {
          saveToMemory();
        } else {
          throw new Error("Failed to submit report. Please try again.");
        }
      } else {
        try {
          await admin.from("admin_audit_logs").insert({
            id: `log_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
            action: "profile_reported",
            actor: data.reporterEmail,
            target: `@${data.username}`,
            details: `Profile reported for: ${data.reason}.`,
          });
        } catch {
          // Best-effort audit log
        }
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        saveToMemory();
      } else if (err instanceof Error && err.message.includes("Failed to submit")) {
        throw err;
      } else {
        saveToMemory();
      }
    }

    return { ok: true, reportId: id };
  });

const ALLOWED_CONTACT_CATEGORIES = new Set([
  "support",
  "billing",
  "refund",
  "grievance",
  "copyright",
  "enterprise",
]);

export const submitContactMessageFn = createServerFn({ method: "POST" })
  .validator(
    (d: { name: string; email: string; category?: string; subject: string; message: string }) => {
      const name = String(d.name || "")
        .trim()
        .slice(0, 100);
      const email = String(d.email || "")
        .trim()
        .toLowerCase()
        .slice(0, 254);
      const rawCat = String(d.category || "support")
        .trim()
        .toLowerCase();
      const category = ALLOWED_CONTACT_CATEGORIES.has(rawCat) ? rawCat : "support";
      const subject = String(d.subject || "")
        .trim()
        .slice(0, 200);
      const message = String(d.message || "")
        .trim()
        .slice(0, 4000);

      if (name.length < 2) {
        throw new Error("Please enter your name (at least 2 characters).");
      }
      if (!isValidEmail(email)) {
        throw new Error("Please enter a valid email address.");
      }
      if (subject.length < 3) {
        throw new Error("Please enter a subject (at least 3 characters).");
      }
      if (message.length < 10) {
        throw new Error("Please enter a message of at least 10 characters.");
      }
      return { name, email, category, subject, message };
    },
  )
  .handler(async ({ data }) => {
    const ticketId = `QRS-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const nowIso = new Date().toISOString();

    const saveToMemory = () => {
      memorySupportMessages.unshift({
        id: ticketId,
        name: data.name,
        user_email: data.email,
        category: data.category,
        subject: data.subject,
        message: data.message,
        status: "open",
        created_at: nowIso,
      });
      if (memorySupportMessages.length > MAX_IN_MEMORY_RECORDS) {
        memorySupportMessages.length = MAX_IN_MEMORY_RECORDS;
      }
    };

    const admin = await getAdminClientIfConfigured();
    const rlKey = await ipKey("contact");
    const allowed = await checkRateLimit(admin, rlKey, 5);
    if (!allowed) {
      throw new Error("Too many messages sent. Please wait a minute and try again.");
    }

    if (!admin) {
      saveToMemory();
      return { ok: true, ticketId };
    }

    try {
      const { error } = await admin.from("support_messages").insert({
        id: ticketId,
        user_id: null,
        name: data.name,
        user_email: data.email,
        category: data.category,
        subject: data.subject,
        message: data.message,
        status: "open",
        replies: [],
      });

      if (error) {
        if (isMissingTableError(error)) {
          saveToMemory();
        } else {
          throw new Error("Unable to submit your inquiry right now. Please try again.");
        }
      } else {
        try {
          const { sendSupportAckEmail } = await import("@/lib/email-senders.server");
          await sendSupportAckEmail(data.email, data.subject);
        } catch {
          // Fail-soft: never break support submission if email provider fails.
        }
        try {
          await admin.from("admin_audit_logs").insert({
            id: `log_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
            action: "support_ticket_created",
            actor: data.email,
            target: ticketId,
            details: `Contact form inquiry [${data.category}]: "${data.subject}"`,
          });
        } catch {
          // Best-effort audit log
        }
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        saveToMemory();
      } else if (err instanceof Error && err.message.includes("Unable to submit")) {
        throw err;
      } else {
        saveToMemory();
      }
    }

    return { ok: true, ticketId };
  });

export const submitPollVoteFn = createServerFn({ method: "POST" })
  .validator((d: { profileId: string; blockId: string; optionId: string }) => {
    const profileId = String(d.profileId || "").trim();
    const blockId = String(d.blockId || "").trim();
    const optionId = String(d.optionId || "")
      .trim()
      .slice(0, 64);
    if (!profileId || !blockId || !optionId) {
      throw new Error("Invalid poll vote payload.");
    }
    return { profileId, blockId, optionId };
  })
  .handler(async ({ data }) => {
    const sb = publicClient();
    const [{ data: profile }, { data: block }] = await Promise.all([
      sb.from("public_profiles").select("id").eq("id", data.profileId).maybeSingle(),
      sb
        .from("blocks")
        .select("id, profile_id, type, active, data")
        .eq("id", data.blockId)
        .eq("profile_id", data.profileId)
        .eq("active", true)
        .maybeSingle(),
    ]);

    if (!profile || !block || block.type !== "poll") {
      throw new Error("This poll is no longer available.");
    }

    const blockData = ((block.data as BlockData | undefined) ?? {}) as BlockData;
    const pollOptions = Array.isArray(blockData.poll_options) ? blockData.poll_options : [];
    if (pollOptions.length > 0 && !pollOptions.some((o) => o.id === data.optionId)) {
      throw new Error("Invalid poll option.");
    }

    const voterHash = await ipKey(`pollvote:${data.blockId}`);
    const baseCounts: Record<string, number> = {};
    for (const opt of pollOptions) {
      baseCounts[opt.id] = opt.votes || 0;
    }

    const recordMemoryVote = (): { alreadyVoted: boolean; counts: Record<string, number> } => {
      let blockVotes = memoryPollVotes.get(data.blockId);
      if (!blockVotes) {
        if (memoryPollVotes.size >= MAX_IN_MEMORY_RECORDS) {
          const oldestBlockId = memoryPollVotes.keys().next().value;
          if (oldestBlockId !== undefined) {
            memoryPollVotes.delete(oldestBlockId);
          }
        }
        blockVotes = new Map<string, string>();
        memoryPollVotes.set(data.blockId, blockVotes);
      }
      const alreadyVoted = blockVotes.has(voterHash);
      if (!alreadyVoted) {
        if (blockVotes.size >= MAX_IN_MEMORY_EVENTS) {
          const oldestVoter = blockVotes.keys().next().value;
          if (oldestVoter !== undefined) {
            blockVotes.delete(oldestVoter);
          }
        }
        blockVotes.set(voterHash, data.optionId);
      }
      const counts = { ...baseCounts };
      for (const optId of blockVotes.values()) {
        counts[optId] = (counts[optId] || 0) + 1;
      }
      return { alreadyVoted, counts };
    };

    const admin = await getAdminClientIfConfigured();
    const rlKey = await ipKey(`poll:${data.blockId}`);
    const allowed = await checkRateLimit(admin, rlKey, 20);
    if (!allowed) {
      throw new Error("Too many poll requests. Please wait a minute.");
    }
    const globalAllowed = await checkRateLimit(admin, await ipKey("poll:all"), 60);
    if (!globalAllowed) {
      throw new Error("Too many poll requests. Please wait a minute.");
    }

    if (!admin) {
      const mem = recordMemoryVote();
      const totalVotes = Object.values(mem.counts).reduce((a, b) => a + b, 0);
      return {
        ok: !mem.alreadyVoted,
        alreadyVoted: mem.alreadyVoted,
        counts: mem.counts,
        totalVotes,
      };
    }

    let alreadyVoted = false;
    let counts = { ...baseCounts };

    try {
      const { error: insertErr } = await admin.from("poll_votes").insert({
        profile_id: data.profileId,
        block_id: data.blockId,
        option_id: data.optionId,
        voter_hash: voterHash,
      });

      if (insertErr) {
        if (insertErr.code === "23505") {
          alreadyVoted = true;
        } else if (isMissingTableError(insertErr)) {
          const mem = recordMemoryVote();
          const totalVotes = Object.values(mem.counts).reduce((a, b) => a + b, 0);
          return {
            ok: !mem.alreadyVoted,
            alreadyVoted: mem.alreadyVoted,
            counts: mem.counts,
            totalVotes,
          };
        } else {
          throw new Error("Unable to record vote right now.");
        }
      }

      const { data: allVotes, error: fetchErr } = await admin
        .from("poll_votes")
        .select("option_id")
        .eq("block_id", data.blockId);

      if (fetchErr) {
        if (isMissingTableError(fetchErr)) {
          const mem = recordMemoryVote();
          const totalVotes = Object.values(mem.counts).reduce((a, b) => a + b, 0);
          return {
            ok: !mem.alreadyVoted,
            alreadyVoted: mem.alreadyVoted,
            counts: mem.counts,
            totalVotes,
          };
        }
      } else {
        for (const v of allVotes ?? []) {
          counts[v.option_id] = (counts[v.option_id] || 0) + 1;
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("Unable to record vote")) {
        throw err;
      }
      const mem = recordMemoryVote();
      alreadyVoted = mem.alreadyVoted;
      counts = mem.counts;
    }

    const totalVotes = Object.values(counts).reduce((a, b) => a + b, 0);
    return {
      ok: !alreadyVoted,
      alreadyVoted,
      counts,
      totalVotes,
    };
  });

export type PlatformPublicStatus = {
  maintenanceMode: boolean;
  signupsAllowed: boolean;
  announcementBanner: string;
};

const SAFE_PLATFORM_STATUS: PlatformPublicStatus = {
  maintenanceMode: false,
  signupsAllowed: true,
  announcementBanner: "",
};

export const getPlatformStatusFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<PlatformPublicStatus> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) {
      return SAFE_PLATFORM_STATUS;
    }
    try {
      const { data: row, error } = await admin
        .from("platform_settings")
        .select("maintenance_mode, signups_allowed, announcement_banner")
        .eq("id", "default")
        .maybeSingle();

      if (error || !row) {
        return SAFE_PLATFORM_STATUS;
      }

      const rawBanner = row.announcement_banner;
      let announcementBanner = "";
      if (typeof rawBanner === "string") {
        announcementBanner = rawBanner;
      } else if (rawBanner && typeof rawBanner === "object" && !Array.isArray(rawBanner)) {
        const b = rawBanner as { active?: boolean; message?: unknown };
        if (b.active && typeof b.message === "string") {
          announcementBanner = b.message;
        }
      }

      return {
        maintenanceMode: Boolean(row.maintenance_mode),
        signupsAllowed: row.signups_allowed !== false,
        announcementBanner,
      };
    } catch {
      return SAFE_PLATFORM_STATUS;
    }
  },
);
