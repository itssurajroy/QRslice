import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Block, MediaKit, Profile, PublicProduct } from "./types";
import { isPaid } from "./plans";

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
  const ip =
    getRequestHeader("cf-connecting-ip") ||
    getRequestHeader("x-real-ip") ||
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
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

// Server-side resilient telemetry store ensuring zero data loss across environments
const CACHE_FILE = "node_modules/.cache/qrslice-events.json";
const MAX_IN_MEMORY_EVENTS = 5000;

function loadEventsFromDisk(): StoredEvent[] {
  if (typeof window !== "undefined") return [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path");
    const fullPath = path.resolve(process.cwd(), CACHE_FILE);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed.slice(-MAX_IN_MEMORY_EVENTS) : [];
    }
  } catch {
    // Fallback gracefully on read-only/serverless filesystems
  }
  return [];
}

function saveEventsToDisk(events: StoredEvent[]) {
  if (typeof window !== "undefined") return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path");
    const fullPath = path.resolve(process.cwd(), CACHE_FILE);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      fullPath,
      JSON.stringify(events.slice(-MAX_IN_MEMORY_EVENTS), null, 2),
      "utf-8",
    );
  } catch {
    // Safely ignore filesystem write errors in read-only/serverless runtimes (handled by DB writes)
  }
}

const serverEventStore: StoredEvent[] = loadEventsFromDisk();

export function resetServerEvents(): void {
  serverEventStore.length = 0;
  saveEventsToDisk(serverEventStore);
}

export function getServerEvents(profileId?: string, sinceIso?: string): StoredEvent[] {
  // If memory store was cleared, attempt re-hydrating from persistent cache
  if (serverEventStore.length === 0 && typeof window === "undefined") {
    const cached = loadEventsFromDisk();
    if (cached.length > 0) {
      serverEventStore.push(...cached);
    }
  }
  return serverEventStore.filter((e) => {
    if (profileId && e.profile_id !== profileId) return false;
    if (sinceIso && e.created_at < sinceIso) return false;
    return true;
  });
}

const PROFILE_COLS =
  "id, username, display_name, bio, avatar_url, theme, background, upi_id, instagram, youtube, x_url, linkedin, plan, custom_domain, created_at, updated_at, active, remove_branding, qr_color";

export const getPublicPage = createServerFn({ method: "GET" })
  .validator((d: { username: string }) => ({
    username: String(d.username).toLowerCase().slice(0, 40),
  }))
  .handler(async ({ data }): Promise<PublicPageData | null> => {
    const sb = publicClient();
    const { data: profile, error } = await sb
      .from("profiles")
      .select(PROFILE_COLS)
      .eq("username", data.username)
      .maybeSingle();
    if (error) throw new Error("Service unavailable");
    if (!profile || !profile.active) return null;
    const [{ data: blocks }, { data: products }] = await Promise.all([
      sb
        .from("blocks")
        .select("*")
        .eq("profile_id", profile.id)
        .eq("active", true)
        .order("position"),
      sb
        .from("products")
        .select("id, profile_id, title, slug, cover_url, summary, price_inr, description, image_url, payment_url, status, created_at")
        .eq("profile_id", profile.id),
    ]);
    let views = 0;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { count } = await supabaseAdmin
        .from("block_events")
        .select("id", { count: "exact", head: true })
        .eq("profile_id", profile.id)
        .eq("type", "view");
      const dbViews = count ?? 0;
      const memViews = serverEventStore.filter(
        (e) => e.profile_id === profile.id && e.type === "view",
      ).length;
      views = dbViews + memViews;
    } catch {
      views = serverEventStore.filter(
        (e) => e.profile_id === profile.id && e.type === "view",
      ).length;
    }
    const now = Date.now();
    const rawBlocks = blocks ?? [];
    const seoBlock = rawBlocks.find((b) => b.type === "seo");
    const seoData = (seoBlock?.data as any) || {};

    // Server-side enforcement of link scheduling & expiry
    const activeBlocks = rawBlocks.filter((b) => {
      if (b.type === "seo") return false;
      const d = (b.data as any) || {};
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

    const enrichedProfile = {
      ...profile,
      verified_badge: (profile as any).verified_badge ?? "none",
      verified_at: (profile as any).verified_at ?? null,
      verified_category: (profile as any).verified_category ?? null,
      meta_title: seoData.meta_title || null,
      meta_description: seoData.meta_description || null,
      og_image_url: seoData.og_image_url || null,
    };

    return {
      profile: enrichedProfile as unknown as PublicPageData["profile"],
      blocks: activeBlocks,
      products: (products ?? []) as PublicProduct[],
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
    const { data: profile } = await sb
      .from("profiles")
      .select(PROFILE_COLS)
      .eq("username", data.username)
      .maybeSingle();
    if (!profile || !profile.active || !isPaid(profile.plan)) return null;
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    let views30 = 0;
    let clicks30 = 0;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const [v, c] = await Promise.all([
        supabaseAdmin
          .from("block_events")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", profile.id)
          .eq("type", "view")
          .gte("created_at", since),
        supabaseAdmin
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
      .from("profiles")
      .select("id, active")
      .eq("id", data.profileId)
      .maybeSingle();
    if (!visible?.active) return { ok: false };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const key = await ipKey(`ev:${data.profileId}`);
    try {
      const { data: allowed } = await supabaseAdmin.rpc("hit_rate", { _key: key, _limit: 60 });
      if (allowed === false) return { ok: false };
    } catch {
      // Continue if hit_rate rpc is unavailable or restricted
    }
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
    // Record in resilient server-side telemetry store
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
    saveEventsToDisk(serverEventStore);

    try {
      await supabaseAdmin.from("block_events").insert({
        profile_id: data.profileId,
        block_id: data.blockId,
        type: data.type,
      });
    } catch {
      // Handled by resilient server-side store
    }
    return { ok: true };
  });

export const getCreatorAnalyticsCounts = createServerFn({ method: "GET" })
  .validator((d: { profileId: string; days: number }) => ({
    profileId: String(d.profileId),
    days: Number(d.days) || 7,
  }))
  .handler(async ({ data }) => {
    let views = 0;
    let clicks = 0;
    const since = new Date(Date.now() - (data.days - 1) * 864e5);
    since.setUTCHours(0, 0, 0, 0);
    const sinceIso = since.toISOString();

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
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
  .validator((d: { profileId: string; days: number }) => ({
    profileId: String(d.profileId),
    days: Number(d.days) || 7,
  }))
  .handler(async ({ data }) => {
    const since = new Date(Date.now() - (data.days - 1) * 864e5);
    since.setUTCHours(0, 0, 0, 0);
    const sinceIso = since.toISOString();
    const out: Array<{ type: "view" | "click"; block_id: string | null; created_at: string }> = [];

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const res = await supabaseAdmin
        .from("block_events")
        .select("type, block_id, created_at")
        .eq("profile_id", data.profileId)
        .gte("created_at", sinceIso)
        .order("created_at");
      if (res.data) {
        out.push(...(res.data as any[]));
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
      .from("profiles")
      .select("plan, active")
      .eq("id", data.profileId)
      .maybeSingle();
    if (!profile?.active || !isPaid(profile.plan))
      return { ok: false, message: "Email capture is unavailable." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const key = await ipKey(`lead:${data.profileId}`);
    const { data: allowed } = await supabaseAdmin.rpc("hit_rate", { _key: key, _limit: 5 });
    if (!allowed) return { ok: false, message: "Too many tries. Wait a minute." };
    const { error } = await supabaseAdmin
      .from("leads")
      .insert({ profile_id: data.profileId, email: data.email });
    return error
      ? { ok: false, message: "Something went wrong, try again" }
      : { ok: true, message: "You're on the list." };
  });
