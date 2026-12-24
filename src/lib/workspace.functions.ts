/**
 * Server functions for Workspace Hub:
 * - API keys (hashed SHA-256, show-once plaintext, scoped, rate-limited, revocable)
 * - Custom domain DNS verification records (TXT token; no SSL claim before verified)
 * - Team seats (owner/admin/editor/viewer, owner-scoped RLS)
 *
 * Every function requires requireSupabaseAuth and scopes queries to auth user/profile.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ALLOWED_SCOPES = new Set(["qr:read", "qr:write", "leads:read"]);
const ALLOWED_ROLES = new Set(["admin", "editor", "viewer"]);
const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomToken(bytesLen = 24): string {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Tables added in migrations 0028-0030 are not yet in the generated Database type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const untyped = (supabase: unknown) => supabase as any;

export const listApiKeys = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await untyped(supabase)
      .from("api_keys")
      .select(
        "id, name, key_prefix, scopes, rate_limit_per_min, last_used_at, revoked_at, created_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Array<{
      id: string;
      name: string;
      key_prefix: string;
      scopes: string[];
      rate_limit_per_min: number;
      last_used_at: string | null;
      revoked_at: string | null;
      created_at: string;
    }>;
  });

export const createApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { name: string; scopes?: string[]; rateLimitPerMin?: number }) => {
    const name = String(raw?.name ?? "")
      .trim()
      .slice(0, 64);
    if (!name) throw new Error("Key name is required.");
    const scopes = (raw.scopes ?? ["qr:read"]).filter((s) => ALLOWED_SCOPES.has(s));
    if (scopes.length === 0) throw new Error("Select at least one valid scope.");
    const rateLimitPerMin = Math.max(10, Math.min(300, Math.round(raw.rateLimitPerMin ?? 60)));
    return { name, scopes, rateLimitPerMin };
  })
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const rawKey = `qrs_${randomToken(24)}`;
    const keyPrefix = rawKey.slice(0, 12);
    const keyHash = await sha256Hex(rawKey);

    const { data: inserted, error } = await untyped(supabase)
      .from("api_keys")
      .insert({
        user_id: userId,
        name: data.name,
        key_prefix: keyPrefix,
        key_hash: keyHash,
        scopes: data.scopes,
        rate_limit_per_min: data.rateLimitPerMin,
      })
      .select("id, name, key_prefix, scopes, rate_limit_per_min, created_at")
      .single();
    if (error) throw new Error(error.message);

    // Return plaintext key exactly once; only key_hash is persisted.
    return { ...(inserted as Record<string, unknown>), plaintextKey: rawKey };
  });

export const revokeApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { id: string }) => {
    const id = String(raw?.id ?? "").trim();
    if (!id) throw new Error("Key id is required.");
    return { id };
  })
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { error } = await untyped(supabase)
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listCustomDomains = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string }) => ({
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: rows, error } = await untyped(supabase)
      .from("custom_domain_verifications")
      .select("id, domain, txt_token, verified_at, created_at")
      .eq("profile_id", data.profileId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Array<{
      id: string;
      domain: string;
      txt_token: string;
      verified_at: string | null;
      created_at: string;
    }>;
  });

export const addCustomDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string; domain: string }) => {
    const profileId = String(raw?.profileId ?? "").trim();
    const domain = String(raw?.domain ?? "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    if (!profileId) throw new Error("Profile is required.");
    if (!DOMAIN_RE.test(domain)) {
      throw new Error("Enter a valid domain (e.g. links.example.com).");
    }
    return { profileId, domain };
  })
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const txtToken = `qrslice-verify=${randomToken(16)}`;
    const { data: row, error } = await untyped(supabase)
      .from("custom_domain_verifications")
      .insert({
        profile_id: data.profileId,
        domain: data.domain,
        txt_token: txtToken,
      })
      .select("id, domain, txt_token, verified_at, created_at")
      .single();
    if (error) throw new Error(error.message);
    return row as {
      id: string;
      domain: string;
      txt_token: string;
      verified_at: string | null;
      created_at: string;
    };
  });

export const listTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string }) => ({
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: rows, error } = await untyped(supabase)
      .from("team_members")
      .select("id, invited_email, role, accepted_at, created_at")
      .eq("profile_id", data.profileId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Array<{
      id: string;
      invited_email: string;
      role: string;
      accepted_at: string | null;
      created_at: string;
    }>;
  });

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string; email: string; role: string }) => {
    const profileId = String(raw?.profileId ?? "").trim();
    const email = String(raw?.email ?? "")
      .trim()
      .toLowerCase();
    const role = String(raw?.role ?? "viewer")
      .trim()
      .toLowerCase();
    if (!profileId) throw new Error("Profile is required.");
    if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email address.");
    if (!ALLOWED_ROLES.has(role)) throw new Error("Invalid role.");
    return { profileId, email, role };
  })
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: row, error } = await untyped(supabase)
      .from("team_members")
      .insert({
        profile_id: data.profileId,
        invited_email: data.email,
        role: data.role,
      })
      .select("id, invited_email, role, accepted_at, created_at")
      .single();
    if (error) throw new Error(error.message);
    return row as {
      id: string;
      invited_email: string;
      role: string;
      accepted_at: string | null;
      created_at: string;
    };
  });
