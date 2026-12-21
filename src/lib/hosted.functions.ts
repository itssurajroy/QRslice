// Server functions for hosted pages (menu/services/pay/contact/wifi/
// offers/event/feedback/book). Patterns follow public.functions.ts:
// public reads go through the public_profiles view, writes require
// requireSupabaseAuth and re-verify profile ownership and plan on the
// server (default-deny: the client's plan claim is never trusted).
//
// Until migration 0015 is applied, every function degrades gracefully:
// reads report "setup-required" and writes return an honest message
// instead of crashing or pretending to save.

import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { isPaid } from "./plans";
import { isValidEmail, isValidUpiId } from "./validation";
import {
  HOSTED_FORM_TYPES,
  HOSTED_MULTI_TYPES,
  HOSTED_SETUP_MESSAGE,
  MAX_CATEGORIES_PER_PAGE,
  hostedLimits,
  isHostedType,
  isMissingHostedTable,
  publicHostedConfig,
  sanitizeHostedConfig,
  sanitizeHostedItem,
  slugifyHosted,
  type HostedItemInput,
  type HostedItemRow,
  type HostedPageRow,
  type HostedSubmissionRow,
  type HostedType,
  type JsonValue,
  type PublicHostedPage,
} from "./hosted";

// hosted_* tables are not in the generated Database type until migration
// 0015 is applied and types are regenerated, so queries use an untyped
// client handle. Row shapes are the interfaces in ./hosted.

type AnyClient = any;

function publicClient(): AnyClient {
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

async function adminClient(): Promise<AnyClient | null> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  return hasSupabaseAdminConfig() ? (supabaseAdmin as AnyClient) : null;
}

async function ipKey(scope: string): Promise<string> {
  let ip = "unknown";
  try {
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

async function checkRateLimit(
  admin: AnyClient | null,
  key: string,
  limit: number,
): Promise<boolean> {
  if (admin) {
    try {
      const { data: allowed, error } = await admin.rpc("hit_rate", {
        _key: key,
        _limit: limit,
      });
      if (!error && typeof allowed === "boolean") return allowed;
    } catch {
      // Fall through to the bounded in-memory limiter.
    }
  }
  return checkMemoryRateLimit(key, limit);
}

const PROFILE_COLS = "id, username, display_name, avatar_url, theme, plan, remove_branding";

// Migration 0020 revokes SELECT on hosted_pages.config and
// hosted_items.config from anon AND authenticated (one shared role, so
// a column grant cannot mean "owner only"). Direct anon/authenticated
// reads must enumerate the safe columns below -- select("*") fails
// with "permission denied for column config" after 0020, and
// return=representation on a direct write must likewise name only safe
// columns (the insert in saveHostedPage returns just "id"). Full rows
// including config are read only through the service-role client,
// after ownership is verified (getMyHostedPages) or for a published
// page whose config is sanitized before it leaves the server
// (getPublicHostedPage).
const HOSTED_PAGE_SAFE_COLS =
  "id, profile_id, type, slug, title, description, published, is_primary, created_at, updated_at";
const HOSTED_ITEM_SAFE_COLS =
  "id, page_id, profile_id, category, name, description, price_inr, price_label, badge, available, position, created_at, updated_at";
const HOSTED_PAGE_FULL_COLS = `${HOSTED_PAGE_SAFE_COLS}, config`;
const HOSTED_ITEM_FULL_COLS = `${HOSTED_ITEM_SAFE_COLS}, config`;

export type PublicHostedResult =
  { status: "ok"; data: PublicHostedPage } | { status: "not-found" } | { status: "setup-required" };

export const getPublicHostedPage = createServerFn({ method: "GET" })
  .validator((d: { username: string; type: string; slug?: string }) => ({
    username: String(d.username).toLowerCase().slice(0, 40),
    type: String(d.type).slice(0, 20),
    slug: slugifyHosted(String(d.slug ?? "")),
  }))
  .handler(async ({ data }): Promise<PublicHostedResult> => {
    if (!isHostedType(data.type)) return { status: "not-found" };
    const type: HostedType = data.type;
    const sb = publicClient();
    const { data: profile, error: profileError } = await sb
      .from("public_profiles")
      .select(PROFILE_COLS)
      .eq("username", data.username)
      .maybeSingle();
    if (profileError || !profile) return { status: "not-found" };

    // config is not anon-readable (WiFi password; migration 0020 also
    // revokes it from authenticated), so the full row is read with the
    // service-role client when configured and sanitized below. Without
    // it, fall back to the anon safe-column grant with an empty config.
    // Never select("*") here: as anon it fails after 0020, and even via
    // the service role an explicit list cannot leak a future column.
    const admin = await adminClient();
    const reader = admin ?? sb;
    const pageCols = admin ? HOSTED_PAGE_FULL_COLS : HOSTED_PAGE_SAFE_COLS;
    const itemCols = admin ? HOSTED_ITEM_FULL_COLS : HOSTED_ITEM_SAFE_COLS;
    let query = reader
      .from("hosted_pages")
      .select(pageCols)
      .eq("profile_id", profile.id)
      .eq("type", type)
      .eq("published", true);
    query = data.slug
      ? query.eq("slug", data.slug)
      : query.order("is_primary", { ascending: false }).order("created_at");
    const { data: pages, error: pageError } = await query.limit(1);
    if (pageError) {
      return isMissingHostedTable(pageError)
        ? { status: "setup-required" }
        : { status: "not-found" };
    }
    const page = (pages?.[0] ?? null) as HostedPageRow | null;
    if (!page) return { status: "not-found" };

    const { data: items, error: itemsError } = await reader
      .from("hosted_items")
      .select(itemCols)
      .eq("page_id", page.id)
      .order("position");
    if (itemsError && isMissingHostedTable(itemsError)) {
      return { status: "setup-required" };
    }

    // Pay page: the UPI id comes from the profile row server-side and is
    // returned only as part of this published page's payment intent. It is
    // never put in meta tags or JSON-LD by the route.
    let upiId: string | null = null;
    if (type === "pay" && admin) {
      const { data: owner } = await admin
        .from("profiles")
        .select("upi_id")
        .eq("id", profile.id)
        .maybeSingle();
      const candidate = typeof owner?.upi_id === "string" ? owner.upi_id.trim() : "";
      upiId = candidate && isValidUpiId(candidate) ? candidate : null;
    }

    const limits = hostedLimits(profile.plan);
    return {
      status: "ok",
      data: {
        profile,
        page: {
          id: page.id,
          type: page.type,
          slug: page.slug,
          title: page.title,
          description: page.description,
          published: page.published,
          is_primary: page.is_primary,
          config: publicHostedConfig(type, page.config ?? {}),
          created_at: page.created_at,
          updated_at: page.updated_at,
        },
        // Item config is whitelist-sanitized on the way out (coupon
        // code/validity/terms/duration only), so a config written
        // directly through PostgREST -- bypassing sanitizeHostedItem
        // on save -- cannot smuggle extra keys to visitors. On the
        // anon fallback there is no config column at all, which the
        // sanitizer turns into empty strings.
        items: ((items ?? []) as HostedItemRow[]).map((item) => ({
          ...item,
          config: sanitizeHostedItem(item)?.config ?? {
            code: "",
            validUntil: "",
            terms: "",
            duration: "",
          },
        })),
        upiId,
        showBranding: limits.showBranding,
      },
    };
  });

/** Published hosted page types for a profile, for links on the profile. */
export const getPublicHostedLinks = createServerFn({ method: "GET" })
  .validator((d: { username: string }) => ({
    username: String(d.username).toLowerCase().slice(0, 40),
  }))
  .handler(async ({ data }): Promise<{ type: HostedType; slug: string; title: string }[]> => {
    try {
      const sb = publicClient();
      const { data: profile } = await sb
        .from("public_profiles")
        .select("id")
        .eq("username", data.username)
        .maybeSingle();
      if (!profile) return [];
      const { data: pages, error } = await sb
        .from("hosted_pages")
        .select("type, slug, title, is_primary, created_at")
        .eq("profile_id", profile.id)
        .eq("published", true)
        .order("is_primary", { ascending: false })
        .order("created_at");
      if (error || !pages) return [];
      const seen = new Set<string>();
      const links: { type: HostedType; slug: string; title: string }[] = [];
      for (const page of pages as { type: string; slug: string; title: string }[]) {
        if (!isHostedType(page.type) || seen.has(page.type)) continue;
        seen.add(page.type);
        links.push({ type: page.type, slug: page.slug, title: page.title });
      }
      return links;
    } catch {
      return [];
    }
  });

// ---------------------------------------------------------------------------
// Owner functions. Every one re-verifies that the profile belongs to the
// signed-in user and reads the plan from the database row.
// ---------------------------------------------------------------------------

interface OwnedProfile {
  id: string;
  username: string;
  plan: string;
  upi_id: string | null;
}

async function requireOwnedProfile(
  supabase: AnyClient,
  userId: string,
  profileId: string,
): Promise<{ profile: OwnedProfile; isAdmin: boolean }> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, plan, upi_id")
    .eq("id", profileId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !profile) throw new Error("Unauthorized");
  let isAdmin = false;
  try {
    const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    isAdmin = data === true;
  } catch {
    isAdmin = false;
  }
  return { profile: profile as OwnedProfile, isAdmin };
}

export type MyHostedPagesResult =
  | {
      status: "ok";
      pages: HostedPageRow[];
      items: HostedItemRow[];
      submissions: HostedSubmissionRow[];
    }
  | { status: "setup-required"; message: string };

export const getMyHostedPages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data, context }): Promise<MyHostedPagesResult> => {
    const supabase = context.supabase as AnyClient;
    // Ownership is verified on the caller's JWT first. The editor needs
    // full config (including the WiFi password), but migration 0020
    // revokes config SELECT from authenticated -- owners included --
    // so the read itself must use the service-role client, scoped to
    // the verified profile. Same pattern as qr-assignments.functions.ts.
    // There is deliberately no caller-JWT fallback: select("*") as
    // authenticated fails after 0020, and a safe-columns fallback would
    // silently blank the owner's config in the editor (and a later save
    // would overwrite the real config with the blank one).
    const { profile } = await requireOwnedProfile(supabase, context.userId, data.profileId);
    const admin = await adminClient();
    if (!admin) {
      return {
        status: "setup-required",
        message:
          "Hosted pages need server database access configured before they can be loaded. Your other QRslice pages keep working in the meantime.",
      };
    }
    const [pagesRes, itemsRes, submissionsRes] = await Promise.all([
      admin
        .from("hosted_pages")
        .select(HOSTED_PAGE_FULL_COLS)
        .eq("profile_id", profile.id)
        .order("created_at"),
      admin
        .from("hosted_items")
        .select(HOSTED_ITEM_FULL_COLS)
        .eq("profile_id", profile.id)
        .order("position"),
      admin
        .from("hosted_form_submissions")
        .select(
          "id, page_id, profile_id, type, name, contact, rating, service, preferred_at, message, status, created_at",
        )
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    const firstError = pagesRes.error ?? itemsRes.error ?? submissionsRes.error;
    if (firstError) {
      if (isMissingHostedTable(firstError)) {
        return { status: "setup-required", message: HOSTED_SETUP_MESSAGE };
      }
      throw new Error("Could not load your hosted pages. Try again.");
    }
    return {
      status: "ok",
      pages: (pagesRes.data ?? []) as HostedPageRow[],
      items: (itemsRes.data ?? []) as HostedItemRow[],
      submissions: (submissionsRes.data ?? []) as HostedSubmissionRow[],
    };
  });

export interface SaveHostedPageInput {
  profileId: string;
  pageId?: string | null;
  type: string;
  slug?: string;
  title: string;
  description: string;
  published: boolean;
  isPrimary?: boolean;
  config: Record<string, JsonValue>;
  items: HostedItemInput[];
}

export const saveHostedPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: SaveHostedPageInput) => d)
  .handler(
    async ({ data, context }): Promise<{ ok: boolean; pageId?: string; message: string }> => {
      const supabase = context.supabase as AnyClient;
      const { profile, isAdmin } = await requireOwnedProfile(
        supabase,
        context.userId,
        String(data.profileId),
      );
      if (!isHostedType(String(data.type))) {
        return { ok: false, message: "Unknown page type." };
      }
      const type: HostedType = data.type as HostedType;
      const paid = isAdmin || isPaid(profile.plan);
      const limits = hostedLimits(paid ? "pro" : profile.plan);

      const items = (Array.isArray(data.items) ? data.items : [])
        .map((item) => sanitizeHostedItem(item))
        .filter((item): item is HostedItemInput => item !== null);
      if (items.length > limits.itemsPerPage) {
        return {
          ok: false,
          message: paid
            ? `A page can hold at most ${limits.itemsPerPage} items.`
            : `Free includes up to ${limits.itemsPerPage} items per page. Upgrade to Pro (₹149/month) for unlimited items.`,
        };
      }
      const categories = new Set(items.map((item) => item.category).filter(Boolean));
      if (categories.size > MAX_CATEGORIES_PER_PAGE) {
        return { ok: false, message: `Use at most ${MAX_CATEGORIES_PER_PAGE} categories.` };
      }

      const slug = HOSTED_MULTI_TYPES.includes(type) ? slugifyHosted(data.slug ?? "") : "";
      const row = {
        profile_id: profile.id,
        type,
        slug,
        title: String(data.title ?? "")
          .trim()
          .slice(0, 120),
        description: String(data.description ?? "")
          .trim()
          .slice(0, 600),
        published: data.published === true,
        is_primary: data.isPrimary === true || slug === "",
        config: sanitizeHostedConfig(type, data.config),
      };

      let pageId = data.pageId ? String(data.pageId) : null;
      if (pageId) {
        const { data: existing, error } = await supabase
          .from("hosted_pages")
          .select("id, type")
          .eq("id", pageId)
          .eq("profile_id", profile.id)
          .maybeSingle();
        if (error && isMissingHostedTable(error)) {
          return { ok: false, message: HOSTED_SETUP_MESSAGE };
        }
        if (!existing || existing.type !== type) {
          return { ok: false, message: "That page no longer exists." };
        }
        const { error: updateError } = await supabase
          .from("hosted_pages")
          .update(row)
          .eq("id", pageId)
          .eq("profile_id", profile.id);
        if (updateError) {
          return {
            ok: false,
            message: isMissingHostedTable(updateError)
              ? HOSTED_SETUP_MESSAGE
              : "Could not save. Check the page link is not already used by another page.",
          };
        }
      } else {
        if (!paid) {
          const { count, error } = await supabase
            .from("hosted_pages")
            .select("id", { count: "exact", head: true })
            .eq("profile_id", profile.id)
            .eq("type", type);
          if (error && isMissingHostedTable(error)) {
            return { ok: false, message: HOSTED_SETUP_MESSAGE };
          }
          if ((count ?? 0) >= limits.pagesPerType) {
            return {
              ok: false,
              message:
                "Free includes 1 page of each type. Upgrade to Pro (₹149/month) for unlimited pages.",
            };
          }
        }
        const { data: inserted, error } = await supabase
          .from("hosted_pages")
          .insert(row)
          .select("id")
          .single();
        if (error || !inserted) {
          return {
            ok: false,
            message: isMissingHostedTable(error)
              ? HOSTED_SETUP_MESSAGE
              : "Could not save. Check the page link is not already used by another page.",
          };
        }
        pageId = inserted.id as string;
      }

      if (row.is_primary) {
        await supabase
          .from("hosted_pages")
          .update({ is_primary: false })
          .eq("profile_id", profile.id)
          .eq("type", type)
          .neq("id", pageId);
      }

      // Replace items wholesale: the editor always sends the full list.
      const { error: deleteError } = await supabase
        .from("hosted_items")
        .delete()
        .eq("page_id", pageId)
        .eq("profile_id", profile.id);
      if (deleteError)
        return {
          ok: false,
          pageId,
          message: "Page saved, but items could not be updated. Try saving again.",
        };
      if (items.length > 0) {
        const { error: insertError } = await supabase.from("hosted_items").insert(
          items.map((item, index) => ({
            page_id: pageId,
            profile_id: profile.id,
            category: item.category,
            name: item.name,
            description: item.description,
            price_inr: item.price_inr,
            price_label: item.price_label,
            badge: item.badge,
            available: item.available,
            position: index,
            config: item.config,
          })),
        );
        if (insertError) {
          return {
            ok: false,
            pageId,
            message: "Page saved, but items could not be updated. Try saving again.",
          };
        }
      }
      return { ok: true, pageId, message: row.published ? "Saved and live." : "Saved as draft." };
    },
  );

export const deleteHostedPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string; pageId: string }) => ({
    profileId: String(d.profileId),
    pageId: String(d.pageId),
  }))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message: string }> => {
    const supabase = context.supabase as AnyClient;
    await requireOwnedProfile(supabase, context.userId, data.profileId);
    const { error } = await supabase
      .from("hosted_pages")
      .delete()
      .eq("id", data.pageId)
      .eq("profile_id", data.profileId);
    if (error) {
      return {
        ok: false,
        message: isMissingHostedTable(error)
          ? HOSTED_SETUP_MESSAGE
          : "Could not delete. Try again.",
      };
    }
    return { ok: true, message: "Page deleted." };
  });

export const updateHostedSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string; id: string; status: string }) => ({
    profileId: String(d.profileId),
    id: String(d.id),
    status: ["new", "read", "archived"].includes(d.status) ? d.status : "read",
  }))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const supabase = context.supabase as AnyClient;
    await requireOwnedProfile(supabase, context.userId, data.profileId);
    const { error } = await supabase
      .from("hosted_form_submissions")
      .update({ status: data.status })
      .eq("id", data.id)
      .eq("profile_id", data.profileId);
    return { ok: !error };
  });

// ---------------------------------------------------------------------------
// Public form submissions (feedback / booking request).
// Validation + length caps + honeypot + per-profile and global rate limits.
// The payload is never logged.
// ---------------------------------------------------------------------------

export interface SubmitHostedFormInput {
  username: string;
  type: string;
  name?: string;
  contact?: string;
  rating?: number | null;
  service?: string;
  preferredAt?: string;
  message?: string;
  /** Honeypot: real visitors never fill this hidden field. */
  website?: string;
}

export const submitHostedForm = createServerFn({ method: "POST" })
  .validator((d: SubmitHostedFormInput) => ({
    username: String(d.username ?? "")
      .toLowerCase()
      .slice(0, 40),
    type: String(d.type ?? "").slice(0, 20),
    name: String(d.name ?? "")
      .trim()
      .slice(0, 120),
    contact: String(d.contact ?? "")
      .trim()
      .slice(0, 160),
    rating:
      d.rating == null ? null : Math.min(5, Math.max(1, Math.round(Number(d.rating)) || 0)) || null,
    service: String(d.service ?? "")
      .trim()
      .slice(0, 160),
    preferredAt: String(d.preferredAt ?? "")
      .trim()
      .slice(0, 40),
    message: String(d.message ?? "")
      .trim()
      .slice(0, 2000),
    website: String(d.website ?? "").slice(0, 200),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; message: string }> => {
    // Honeypot tripped: answer like a success so bots learn nothing.
    if (data.website) return { ok: true, message: "Thanks, your message was sent." };
    if (!isHostedType(data.type) || !HOSTED_FORM_TYPES.includes(data.type)) {
      return { ok: false, message: "This form is unavailable." };
    }
    if (data.type === "feedback" && !data.rating && !data.message) {
      return { ok: false, message: "Add a rating or a short message." };
    }
    if (data.type === "book") {
      if (!data.name) return { ok: false, message: "Add your name so they know who is booking." };
      if (!data.contact) {
        return { ok: false, message: "Add a phone number or email so they can confirm." };
      }
    }
    if (data.contact && data.contact.includes("@") && !isValidEmail(data.contact)) {
      return { ok: false, message: "Enter a valid email, or use a phone number instead." };
    }
    let preferredAt: string | null = null;
    if (data.preferredAt) {
      const parsed = new Date(data.preferredAt);
      if (Number.isNaN(parsed.getTime())) {
        return { ok: false, message: "Pick a valid date and time." };
      }
      preferredAt = parsed.toISOString();
    }

    const sb = publicClient();
    const { data: profile } = await sb
      .from("public_profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (!profile) return { ok: false, message: "This form is unavailable." };

    const admin = await adminClient();
    const allowed = await checkRateLimit(admin, await ipKey(`hosted-form:${profile.id}`), 5);
    const globalAllowed = await checkRateLimit(admin, await ipKey("hosted-form:all"), 20);
    if (!allowed || !globalAllowed) {
      return { ok: false, message: "Too many tries. Wait a minute and try again." };
    }
    if (!admin) {
      return {
        ok: false,
        message: "This form cannot accept messages right now. Please contact them directly.",
      };
    }
    const { data: page, error: pageError } = await admin
      .from("hosted_pages")
      .select("id")
      .eq("profile_id", profile.id)
      .eq("type", data.type)
      .eq("published", true)
      .order("is_primary", { ascending: false })
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (pageError) {
      return {
        ok: false,
        message: isMissingHostedTable(pageError)
          ? "This form is being set up and cannot accept messages yet."
          : "Something went wrong. Try again.",
      };
    }
    if (!page) return { ok: false, message: "This form is unavailable." };

    const { error } = await admin.from("hosted_form_submissions").insert({
      page_id: page.id,
      profile_id: profile.id,
      type: data.type,
      name: data.name,
      contact: data.contact,
      rating: data.type === "feedback" ? data.rating : null,
      service: data.type === "book" ? data.service : "",
      preferred_at: data.type === "book" ? preferredAt : null,
      message: data.message,
    });
    if (error) {
      return {
        ok: false,
        message: isMissingHostedTable(error)
          ? "This form is being set up and cannot accept messages yet."
          : "Something went wrong. Try again.",
      };
    }
    return {
      ok: true,
      message:
        data.type === "book"
          ? "Request sent. This is not a confirmed booking yet; they will contact you to confirm."
          : "Thanks, your feedback was sent.",
    };
  });
