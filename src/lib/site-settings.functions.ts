/**
 * Server functions for Admin > Integrations & Site.
 *
 * - Public read returns only public sections merged over hardcoded defaults.
 *   It never returns email templates. When migration 0019 is pending or the
 *   table is empty it returns the defaults, so the site is unchanged.
 * - Every write re-checks admin on the server (user_roles admin row, not
 *   suspended, plus AAL2 two-factor verification; no email bootstrap),
 *   re-validates with the shared
 *   validators, and appends an admin_audit_logs entry naming the actor,
 *   section and changed fields. RLS (has_role admin) is the second wall
 *   for direct PostgREST access.
 * - Custom script URLs are validated against the vendor allowlist here and
 *   again at render time; inline code is never stored or executed.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DEFAULT_SETTINGS,
  PUBLIC_SECTIONS,
  mergeSettings,
  normalizeIntegrations,
  validateContent,
  validateSection,
  type AllSiteSettings,
  type IntegrationsSettings,
  type SettingsSection,
  type SiteContent,
} from "./site-settings";

// site_settings / site_content are not in the generated Database type until
// migration 0019 is applied and types are regenerated.

type AnyClient = any;

const SETUP_MESSAGE =
  "Site settings storage is not set up yet. Apply migration 0019_site_settings.sql in the Supabase SQL editor, then save again. Nothing was saved.";

function isMissingTable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    /could not find the table|relation .* does not exist/i.test(e.message ?? "")
  );
}

async function adminClient(): Promise<AnyClient | null> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  return hasSupabaseAdminConfig() ? (supabaseAdmin as AnyClient) : null;
}

interface CallerContext {
  supabase: AnyClient;
  userId: string;
  aal?: string;
  claims?: Record<string, unknown>;
}

/**
 * Admin gate. Reads require the admin role; writes additionally require
 * AAL2 (pass { write: true }) so a stolen aal1 session cannot change
 * site settings, content, or hosted-page visibility.
 */
async function requireAdmin(
  context: CallerContext,
  options: { write?: boolean } = {},
): Promise<{ actor: string }> {
  let role: string | null = null;
  let suspended = false;
  try {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (data) {
      role = data.role ?? "user";
      suspended = Boolean(data.suspended);
    }
  } catch {
    // Fall through to the service-role check below.
  }
  if (role === null) {
    const admin = await adminClient();
    if (admin) {
      const { data } = await admin
        .from("user_roles")
        .select("role, suspended")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (data) {
        role = data.role ?? "user";
        suspended = Boolean(data.suspended);
      }
    }
  }
  const email =
    typeof context.claims?.email === "string" ? context.claims.email.trim().toLowerCase() : "";
  // No email-based bootstrap: user_roles is the single source of the admin
  // role (same rule as admin.functions.ts). Restore a missing owner row
  // via SQL/service role, never via an env-var email match.
  if (suspended || role !== "admin") throw new Error("Forbidden: admin access required.");
  if (options.write) requireAal2(context);
  return { actor: email || context.userId };
}

async function audit(
  admin: AnyClient,
  actor: string,
  action: string,
  target: string,
  details: Record<string, unknown>,
): Promise<void> {
  try {
    await admin.from("admin_audit_logs").insert({
      id: `log_${crypto.randomUUID()}`,
      action,
      actor,
      target,
      details: JSON.stringify(details).slice(0, 2000),
      created_at: new Date().toISOString(),
    });
  } catch {
    // Audit failure must not roll back a valid settings save; the
    // site_settings row itself records updated_by / updated_at.
  }
}

async function readStoredSections(
  admin: AnyClient,
): Promise<{ stored: Partial<Record<SettingsSection, unknown>>; setupRequired: boolean }> {
  const { data, error } = await admin
    .from("site_settings")
    .select("section, value, is_public, updated_at, updated_by");
  if (error) {
    if (isMissingTable(error)) return { stored: {}, setupRequired: true };
    throw new Error("Could not load site settings.");
  }
  const stored: Partial<Record<SettingsSection, unknown>> = {};
  for (const row of data ?? []) {
    if (row.section in DEFAULT_SETTINGS) stored[row.section as SettingsSection] = row.value;
  }
  return { stored, setupRequired: false };
}

function changedFields(before: unknown, after: unknown, prefix = ""): string[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  if (
    before &&
    after &&
    typeof before === "object" &&
    typeof after === "object" &&
    !Array.isArray(before) &&
    !Array.isArray(after)
  ) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((key) =>
      changedFields(
        (before as Record<string, unknown>)[key],
        (after as Record<string, unknown>)[key],
        prefix ? `${prefix}.${key}` : key,
      ),
    );
  }
  return [prefix || "(value)"];
}

/* ------------------------------------------------------------------ */
/* Public read                                                          */
/* ------------------------------------------------------------------ */

export interface PublicSiteSettings {
  integrations: AllSiteSettings["integrations"];
  site: AllSiteSettings["site"];
  plans: AllSiteSettings["plans"];
}

export const getPublicSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicSiteSettings> => {
    const fallback = mergeSettings({});
    try {
      const admin = await adminClient();
      if (!admin) return fallback;
      const { stored } = await readStoredSections(admin);
      const merged = mergeSettings(stored);
      // Re-validate stored integrations at read time: a row edited outside
      // this server function can never smuggle a non-allowlisted script.
      const integrations = normalizeIntegrations(merged.integrations);
      const errors = validateSection("integrations", integrations);
      return {
        integrations: Object.keys(errors).length ? fallback.integrations : integrations,
        site: merged.site,
        plans: merged.plans,
      };
    } catch {
      return fallback;
    }
  },
);

export const getPublishedContent = createServerFn({ method: "GET" })
  .validator(z.object({ kind: z.enum(["legal", "guide"]), slug: z.string().max(80) }))
  .handler(async ({ data }): Promise<SiteContent | null> => {
    try {
      const admin = await adminClient();
      if (!admin) return null;
      const { data: row, error } = await admin
        .from("site_content")
        .select("*")
        .eq("kind", data.kind)
        .eq("slug", data.slug)
        .eq("published", true)
        .maybeSingle();
      if (error || !row) return null;
      return mapContent(row);
    } catch {
      return null;
    }
  });

export const listPublishedGuides = createServerFn({ method: "GET" }).handler(
  async (): Promise<Array<Pick<SiteContent, "slug" | "title" | "updatedAt" | "version">>> => {
    try {
      const admin = await adminClient();
      if (!admin) return [];
      const { data, error } = await admin
        .from("site_content")
        .select("slug, title, updated_at, version")
        .eq("kind", "guide")
        .eq("published", true)
        .order("updated_at", { ascending: false })
        .limit(100);
      if (error || !data) return [];
      return data.map((r: AnyClient) => ({
        slug: r.slug,
        title: r.title,
        updatedAt: r.updated_at,
        version: r.version,
      }));
    } catch {
      return [];
    }
  },
);

/* ------------------------------------------------------------------ */
/* Admin read / write                                                   */
/* ------------------------------------------------------------------ */

export interface AdminSiteSettingsPayload {
  settings: AllSiteSettings;
  setupRequired: boolean;
  smtpConfigured: boolean;
  razorpayConfigured: boolean;
  audit: Array<{
    id: string;
    action: string;
    actor: string;
    target: string;
    details: string;
    created_at: string;
  }>;
}

export const getAdminSiteSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminSiteSettingsPayload> => {
    await requireAdmin(context as CallerContext);
    const admin = await adminClient();
    const smtpConfigured = Boolean(
      process.env["SMTP_HOST"] && process.env["SMTP_USER"] && process.env["SMTP_PASS"],
    );
    const razorpayConfigured = Boolean(
      process.env["RAZORPAY_KEY_ID"] && process.env["RAZORPAY_KEY_SECRET"],
    );
    if (!admin) {
      return {
        settings: mergeSettings({}),
        setupRequired: true,
        smtpConfigured,
        razorpayConfigured,
        audit: [],
      };
    }
    const { stored, setupRequired } = await readStoredSections(admin);
    let auditRows: AdminSiteSettingsPayload["audit"] = [];
    try {
      const { data } = await admin
        .from("admin_audit_logs")
        .select("id, action, actor, target, details, created_at")
        .like("action", "site_settings.%")
        .order("created_at", { ascending: false })
        .limit(30);
      auditRows = data ?? [];
    } catch {
      auditRows = [];
    }
    return {
      settings: mergeSettings(stored),
      setupRequired,
      smtpConfigured,
      razorpayConfigured,
      audit: auditRows,
    };
  });

const saveSectionSchema = z.object({
  section: z.enum(["integrations", "site", "plans", "email"]),
  value: z.record(z.string(), z.unknown()),
});

export const saveSiteSettingsSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(saveSectionSchema)
  .handler(async ({ data, context }) => {
    const { actor } = await requireAdmin(context as CallerContext, { write: true });
    const section = data.section as SettingsSection;
    // Merge over defaults first so a partial payload can never wipe fields.
    const merged = mergeSettings({ [section]: data.value })[section];
    const value =
      section === "integrations" ? normalizeIntegrations(merged as IntegrationsSettings) : merged;
    const errors = validateSection(section, value);
    if (Object.keys(errors).length) {
      throw new Error(`Validation failed: ${Object.values(errors).join(" ")}`);
    }
    const admin = await adminClient();
    if (!admin) throw new Error(SETUP_MESSAGE);
    const { stored, setupRequired } = await readStoredSections(admin);
    if (setupRequired) throw new Error(SETUP_MESSAGE);
    const before = mergeSettings(stored)[section];
    const { error } = await admin.from("site_settings").upsert(
      {
        section,
        value,
        is_public: PUBLIC_SECTIONS.includes(section),
        updated_by: (context as CallerContext).userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "section" },
    );
    if (error) {
      if (isMissingTable(error)) throw new Error(SETUP_MESSAGE);
      throw new Error("Could not save settings. Try again.");
    }
    const fields = changedFields(before, value);
    await audit(admin, actor, `site_settings.${section}.update`, section, {
      fields,
      at: new Date().toISOString(),
    });
    return { ok: true, section, changedFields: fields };
  });

/* ------------------------------------------------------------------ */
/* Content (legal + guides)                                             */
/* ------------------------------------------------------------------ */

function mapContent(row: AnyClient): SiteContent {
  return {
    id: row.id,
    kind: row.kind,
    slug: row.slug,
    title: row.title,
    bodyMarkdown: row.body_markdown,
    published: row.published,
    version: row.version,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ?? null,
  };
}

export const listAdminContent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ items: SiteContent[]; setupRequired: boolean }> => {
    await requireAdmin(context as CallerContext);
    const admin = await adminClient();
    if (!admin) return { items: [], setupRequired: true };
    const { data, error } = await admin
      .from("site_content")
      .select("*")
      .order("kind")
      .order("slug")
      .limit(200);
    if (error) {
      if (isMissingTable(error)) return { items: [], setupRequired: true };
      throw new Error("Could not load content.");
    }
    return { items: (data ?? []).map(mapContent), setupRequired: false };
  });

const saveContentSchema = z.object({
  kind: z.enum(["legal", "guide"]),
  slug: z.string().max(80),
  title: z.string().max(160),
  bodyMarkdown: z.string().max(60000),
  published: z.boolean(),
});

export const saveAdminContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(saveContentSchema)
  .handler(async ({ data, context }) => {
    const { actor } = await requireAdmin(context as CallerContext, { write: true });
    const errors = validateContent(data);
    if (Object.keys(errors).length)
      throw new Error(`Validation failed: ${Object.values(errors).join(" ")}`);
    const admin = await adminClient();
    if (!admin) throw new Error(SETUP_MESSAGE);
    const { data: row, error } = await admin
      .from("site_content")
      .upsert(
        {
          kind: data.kind,
          slug: data.slug,
          title: data.title.trim(),
          body_markdown: data.bodyMarkdown,
          published: data.published,
          updated_by: (context as CallerContext).userId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "kind,slug" },
      )
      .select("*")
      .single();
    if (error) {
      if (isMissingTable(error)) throw new Error(SETUP_MESSAGE);
      throw new Error("Could not save content. Try again.");
    }
    await audit(admin, actor, `site_settings.content.${data.kind}.update`, data.slug, {
      published: data.published,
      version: row.version,
      at: new Date().toISOString(),
    });
    return { ok: true, item: mapContent(row) };
  });

export const deleteAdminContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ kind: z.enum(["legal", "guide"]), slug: z.string().max(80) }))
  .handler(async ({ data, context }) => {
    const { actor } = await requireAdmin(context as CallerContext, { write: true });
    const admin = await adminClient();
    if (!admin) throw new Error(SETUP_MESSAGE);
    const { error } = await admin
      .from("site_content")
      .delete()
      .eq("kind", data.kind)
      .eq("slug", data.slug);
    if (error) throw new Error("Could not delete content.");
    await audit(admin, actor, `site_settings.content.${data.kind}.delete`, data.slug, {
      at: new Date().toISOString(),
    });
    return { ok: true };
  });

/* ------------------------------------------------------------------ */
/* Hosted pages moderation                                              */
/* ------------------------------------------------------------------ */

export interface HostedModerationRow {
  id: string;
  type: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string;
  username: string | null;
  plan: string | null;
}

export const listHostedModeration = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<{ items: HostedModerationRow[]; setupRequired: boolean }> => {
      await requireAdmin(context as CallerContext);
      const admin = await adminClient();
      if (!admin) return { items: [], setupRequired: true };
      const { data, error } = await admin
        .from("hosted_pages")
        .select("id, type, slug, title, published, updated_at, profile_id")
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) {
        if (isMissingTable(error)) return { items: [], setupRequired: true };
        throw new Error("Could not load hosted pages.");
      }
      const profileIds = [...new Set((data ?? []).map((r: AnyClient) => r.profile_id))];
      const profiles = new Map<string, { username: string; plan: string }>();
      if (profileIds.length) {
        const { data: profileRows } = await admin
          .from("profiles")
          .select("id, username, plan")
          .in("id", profileIds);
        for (const p of profileRows ?? []) profiles.set(p.id, p);
      }
      return {
        setupRequired: false,
        items: (data ?? []).map((r: AnyClient) => ({
          id: r.id,
          type: r.type,
          slug: r.slug,
          title: r.title,
          published: r.published,
          updatedAt: r.updated_at,
          username: profiles.get(r.profile_id)?.username ?? null,
          plan: profiles.get(r.profile_id)?.plan ?? null,
        })),
      };
    },
  );

export const setHostedPagePublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), published: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { actor } = await requireAdmin(context as CallerContext, { write: true });
    const admin = await adminClient();
    if (!admin) throw new Error(SETUP_MESSAGE);
    const { error } = await admin
      .from("hosted_pages")
      .update({ published: data.published, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error("Could not update the hosted page.");
    await audit(
      admin,
      actor,
      data.published ? "site_settings.hosted.publish" : "site_settings.hosted.unpublish",
      data.id,
      { at: new Date().toISOString() },
    );
    return { ok: true };
  });
