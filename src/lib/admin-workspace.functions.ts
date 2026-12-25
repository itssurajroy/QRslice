/**
 * Admin-only (requireSupabaseAuth + requireAal2 + admin role) server functions
 * for inspecting workspace tables added in migrations 0028-0030.
 * Never returns plaintext secrets or key_hash.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const untyped = (c: unknown) => c as any;

async function assertAdmin(supabase: unknown, userId: string): Promise<void> {
  const { data, error } = await untyped(supabase)
    .from("user_roles")
    .select("role, suspended")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data || data.suspended || data.role !== "admin") {
    throw new Error("Forbidden: Admin access required.");
  }
}

export const getAdminWorkspaceOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    requireAal2(context);
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = untyped(supabaseAdmin);

    const [keysRes, domainsRes, teamRes] = await Promise.all([
      db
        .from("api_keys")
        .select("id, user_id, name, key_prefix, scopes, rate_limit_per_min, revoked_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("custom_domain_verifications")
        .select("id, profile_id, domain, verified_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("team_members")
        .select("id, profile_id, invited_email, role, accepted_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    return {
      apiKeys: (keysRes.data ?? []) as Array<{
        id: string;
        user_id: string;
        name: string;
        key_prefix: string;
        scopes: string[];
        rate_limit_per_min: number;
        revoked_at: string | null;
        created_at: string;
      }>,
      domains: (domainsRes.data ?? []) as Array<{
        id: string;
        profile_id: string;
        domain: string;
        verified_at: string | null;
        created_at: string;
      }>,
      teamMembers: (teamRes.data ?? []) as Array<{
        id: string;
        profile_id: string;
        invited_email: string;
        role: string;
        accepted_at: string | null;
        created_at: string;
      }>,
    };
  });

export const adminRevokeApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { id: string }) => {
    const id = String(raw?.id ?? "").trim();
    if (!id) throw new Error("Key id is required.");
    return { id };
  })
  .handler(async ({ context, data }) => {
    requireAal2(context);
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await untyped(supabaseAdmin)
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
