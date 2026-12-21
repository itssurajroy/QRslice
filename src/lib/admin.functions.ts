import { createServerFn } from "@tanstack/react-start";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { z } from "zod";

export interface AdminAuditLog {
  id: string;
  action: string;
  actor: string;
  target: string;
  details: string;
  created_at: string;
}

export interface PlatformSettings {
  maintenanceMode: boolean;
  signupsAllowed: boolean;
  announcementBanner: {
    active: boolean;
    message: string;
    type: "info" | "warning";
  };
}

export interface PlanFeatureConfig {
  name: "free" | "pro" | "business";
  priceMonthly: number;
  perks: string[];
  limitPages: number;
  note?: string;
  updatedAt?: string;
}

export interface AdminUserNote {
  note: string;
  flag?: "standard" | "vip" | "suspicious" | "partner";
  updatedAt: string;
}

export interface CouponItem {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt: string;
  status: "active" | "disabled";
  active?: boolean;
  usesCount: number;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  audience: "all" | "free" | "pro" | "business";
  severity: "info" | "warning" | "critical";
  status: "published" | "scheduled";
  scheduledFor?: string;
  publishedAt?: string;
  createdAt: string;
}

export interface SupportMessageItem {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  status: "open" | "answered" | "closed";
  replies: Array<{
    id: string;
    sender: string;
    message: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface ProfileReportItem {
  id: string;
  profileId: string;
  username: string;
  reason: string;
  reporterEmail: string;
  details?: string;
  status: "pending" | "resolved" | "dismissed";
  createdAt: string;
}

export interface DraftPlanItem {
  id: string;
  name: string;
  slug: string;
  priceMonthly: number;
  status: "draft" | "active" | "inactive";
  active?: boolean;
  perks: string[];
  limitPages: number;
  createdAt: string;
}

export interface AdminSessionItem {
  id: string;
  adminEmail: string;
  ip?: string;
  ipHash: string;
  userAgent: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface FailedSigninItem {
  timestamp: string;
  identifier: string;
  hashedIp: string;
  reason: string;
}

export interface TrialConfigState {
  free: number;
  pro: number;
  business: number;
  proTrialDays: number;
  businessTrialDays: number;
}

const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  maintenanceMode: false,
  signupsAllowed: true,
  announcementBanner: {
    active: false,
    message: "",
    type: "info",
  },
};

function cloneDefaultPlanConfig(): Record<string, PlanFeatureConfig> {
  return {
    free: {
      name: "free",
      priceMonthly: 0,
      perks: [
        "1 Link Page (max 100 links)",
        "Basic Analytics (7d views & clicks)",
        "3 Core Themes",
        "Page QR Code + PNG download",
        "UPI Payment Block + WhatsApp Button",
        "QRslice Branding",
      ],
      limitPages: 1,
      note: "Free forever, ₹0 platform fees",
    },
    pro: {
      name: "pro",
      priceMonthly: 149,
      perks: [
        "Everything in Free",
        "All Themes & Custom Background Color",
        "Full Analytics with Charts & CSV Export",
        "Lead Capture Integration + CSV Export",
        "Creator Store with 0% Platform Fee",
        "Media Kit Generator",
        "Remove QRslice Branding",
        "High-Res QR + Custom QR Color",
      ],
      limitPages: 1,
      note: "Active creators on Pro unlock store, media kit & custom themes.",
    },
    business: {
      name: "business",
      priceMonthly: 299,
      perks: [
        "Everything in Pro",
        "Up to 3 Link Pages",
        "Custom Domain Mapping",
        "Dynamic QR & Campaigns",
        "Countdown Timer Block",
        "Priority Support",
        "0% Platform Commission",
      ],
      limitPages: 3,
      note: "Tailored for agencies & high-volume creators.",
    },
  };
}

// Pure JS in-memory fallback store (zero node:fs / node:path) used when DB tables
// are un-migrated (PGRST205) or admin credentials are absent in local dev/tests.
interface MemoryAdminState {
  platformSettings: PlatformSettings;
  planConfig: Record<string, PlanFeatureConfig>;
  userNotes: Record<string, AdminUserNote>;
  coupons: CouponItem[];
  trialConfig: TrialConfigState;
  announcements: AnnouncementItem[];
  supportMessages: SupportMessageItem[];
  profileReports: ProfileReportItem[];
  draftPlans: DraftPlanItem[];
  adminSessions: AdminSessionItem[];
  failedSignins: FailedSigninItem[];
  auditLogs: AdminAuditLog[];
}

const MAX_MEMORY_ITEMS = 500;

const memState: MemoryAdminState = {
  platformSettings: {
    ...DEFAULT_PLATFORM_SETTINGS,
    announcementBanner: { ...DEFAULT_PLATFORM_SETTINGS.announcementBanner },
  },
  planConfig: cloneDefaultPlanConfig(),
  userNotes: {},
  coupons: [],
  trialConfig: { free: 0, pro: 7, business: 14, proTrialDays: 7, businessTrialDays: 14 },
  // NOTE: memState is a dev-fallback store / read cache only. Callers must
  // build the next value locally, persist it, and only then assign it here;
  // mutating memState before a persist that then fails would resurrect the
  // failed change inside the next successful patch.
  announcements: [],
  supportMessages: [],
  profileReports: [],
  draftPlans: [],
  adminSessions: [],
  failedSignins: [],
  auditLogs: [],
};

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2) return "••••@domain.com";
  const local = parts[0] || "";
  const domain = parts[1] || "";
  if (!domain) return "••••@domain.com";
  if (local.length <= 1) return `${local || "•"}•••@${domain}`;
  return `${local[0]}•••@${domain}`;
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  const msg = String(err.message || "");
  return (
    msg.includes("PGRST205") ||
    msg.includes("Could not find the table") ||
    msg.includes("does not exist")
  );
}

// In-memory state is a local-test convenience only. In production (or
// whenever the explicit opt-in is absent) a failed DB read/write must
// surface as an error, never silently fall back to memState and lose
// settings, support/report mutations, or audit entries on restart.
function allowMemStateFallback(): boolean {
  return (
    process.env["NODE_ENV"] !== "production" && process.env["ALLOW_MEM_STATE_FALLBACK"] === "true"
  );
}

function assertMemStateFallbackAllowed(operation: string): void {
  if (!allowMemStateFallback()) {
    throw new Error(`${operation} could not be saved. Please try again.`);
  }
}

// Principle used throughout this file: a DB write that returns an error
// or matches zero rows is a failed write, never a success. Outside the
// explicit dev fallback it always throws; in the dev fallback the caller
// must still prove memState holds the record before reporting success
// (see the support/report actions).

const DEFAULT_TRIAL_CONFIG: TrialConfigState = {
  free: 0,
  pro: 7,
  business: 14,
  proTrialDays: 7,
  businessTrialDays: 14,
};

// updated_at of the platform_settings row memState was hydrated from.
// persistPlatformSettingsPatch compare-and-swaps on it so a stale
// in-memory JSONB collection can never silently overwrite a newer row
// written by another request/instance (lost update).
let hydratedSettingsUpdatedAt: string | null = null;

function normalizePlatformSettings(row: {
  maintenance_mode?: boolean | null;
  signups_allowed?: boolean | null;
  announcement_banner?: unknown;
}): PlatformSettings {
  const rawBanner = (row.announcement_banner as Record<string, unknown> | null) ?? {};
  return {
    maintenanceMode: Boolean(row.maintenance_mode ?? false),
    signupsAllowed: row.signups_allowed ?? true,
    announcementBanner: {
      active: Boolean(rawBanner.active ?? false),
      message: typeof rawBanner.message === "string" ? rawBanner.message : "",
      type: rawBanner.type === "warning" ? "warning" : "info",
    },
  };
}

function normalizePlanConfig(raw: unknown): Record<string, PlanFeatureConfig> {
  const base = cloneDefaultPlanConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  for (const tier of ["free", "pro", "business"] as const) {
    const val = obj[tier];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const rec = val as Record<string, unknown>;
      const fallback = base[tier]!;
      base[tier] = {
        name: tier,
        priceMonthly:
          typeof rec.priceMonthly === "number" ? rec.priceMonthly : fallback.priceMonthly,
        perks: Array.isArray(rec.perks) ? rec.perks.map((p) => String(p)) : fallback.perks,
        limitPages: typeof rec.limitPages === "number" ? rec.limitPages : fallback.limitPages,
        note: typeof rec.note === "string" ? rec.note : fallback.note,
        updatedAt: typeof rec.updatedAt === "string" ? rec.updatedAt : undefined,
      };
    }
  }
  return base;
}

function normalizeTrialConfig(raw: unknown): TrialConfigState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    // Never substitute stale memState for a missing/invalid DB value.
    return { ...DEFAULT_TRIAL_CONFIG };
  }
  const rec = raw as Record<string, unknown>;
  const free = typeof rec.free === "number" ? rec.free : 0;
  const pro =
    typeof rec.pro === "number"
      ? rec.pro
      : typeof rec.proTrialDays === "number"
        ? rec.proTrialDays
        : 7;
  const business =
    typeof rec.business === "number"
      ? rec.business
      : typeof rec.businessTrialDays === "number"
        ? rec.businessTrialDays
        : 14;
  return { free, pro, business, proTrialDays: pro, businessTrialDays: business };
}

function normalizeCoupons(raw: unknown): CouponItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((c) => {
    const rec = (c ?? {}) as Record<string, unknown>;
    const status = rec.status === "disabled" ? "disabled" : "active";
    return {
      id: String(rec.id || makeId("cpn")),
      code: String(rec.code || ""),
      discountPercent: Number(rec.discountPercent || 0),
      expiresAt: String(rec.expiresAt || ""),
      status,
      active: status === "active",
      usesCount: Number(rec.usesCount || 0),
      createdAt: String(rec.createdAt || new Date().toISOString()),
    };
  });
}

function normalizeDraftPlans(raw: unknown): DraftPlanItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((d) => {
    const rec = (d ?? {}) as Record<string, unknown>;
    const status = rec.status === "active" || rec.status === "inactive" ? rec.status : "draft";
    return {
      id: String(rec.id || makeId("dplan")),
      name: String(rec.name || ""),
      slug: String(rec.slug || ""),
      priceMonthly: Number(rec.priceMonthly || 0),
      status,
      active: status !== "inactive",
      perks: Array.isArray(rec.perks) ? rec.perks.map((p) => String(p)) : [],
      limitPages: Number(rec.limitPages || 1),
      createdAt: String(rec.createdAt || new Date().toISOString()),
    };
  });
}

type PlatformSettingsRow = Database["public"]["Tables"]["platform_settings"]["Row"];
type PlatformSettingsUpdate = Database["public"]["Tables"]["platform_settings"]["Update"];

async function readPlatformSettingsRow(): Promise<PlatformSettingsRow | null> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Platform settings");
    return null;
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("platform_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    if (error) {
      assertMemStateFallbackAllowed("Platform settings");
      hydratedSettingsUpdatedAt = null;
      return null;
    }
    if (!data) {
      // A missing settings row is not "defaults": maintenance/signups
      // must never silently revert to open. Only the explicit dev
      // fallback may serve memState here; production fails closed.
      assertMemStateFallbackAllowed("Platform settings");
      hydratedSettingsUpdatedAt = null;
      return null;
    }
    if (data) {
      hydratedSettingsUpdatedAt = data.updated_at;
      memState.platformSettings = normalizePlatformSettings(data);
      memState.planConfig = normalizePlanConfig(data.plan_config);
      memState.trialConfig = normalizeTrialConfig(data.trial_config);
      memState.coupons = normalizeCoupons(data.coupons);
      memState.draftPlans = normalizeDraftPlans(data.draft_plans);
      memState.announcements = Array.isArray(data.announcements)
        ? (data.announcements as unknown as AnnouncementItem[])
        : [];
      memState.userNotes =
        data.user_notes && typeof data.user_notes === "object" && !Array.isArray(data.user_notes)
          ? (data.user_notes as unknown as Record<string, AdminUserNote>)
          : {};
      memState.failedSignins = Array.isArray(data.failed_signins)
        ? (data.failed_signins as unknown as FailedSigninItem[])
        : [];
      memState.adminSessions = Array.isArray(data.admin_sessions)
        ? (data.admin_sessions as unknown as AdminSessionItem[])
        : [];
    }
    return data;
  } catch (err) {
    if (!allowMemStateFallback()) throw err;
    return null;
  }
}

async function persistPlatformSettingsPatch(patch: PlatformSettingsUpdate): Promise<void> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Platform settings");
    return;
  }
  // Compare-and-swap on the hydrated row version. Without a hydrated row
  // there is no safe base for a whole-collection JSONB patch, and a blind
  // upsert would silently overwrite (or partially recreate) the row.
  if (!allowMemStateFallback() && !hydratedSettingsUpdatedAt) {
    throw new Error("Platform settings could not be saved. Please try again.");
  }
  try {
    let query = supabaseAdmin
      .from("platform_settings")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", "default");
    if (hydratedSettingsUpdatedAt) {
      query = query.eq("updated_at", hydratedSettingsUpdatedAt);
    }
    const { data, error } = await query.select("id, updated_at");
    if (error || !data?.length) {
      if (error) {
        console.error("[admin.functions] platform_settings update error:", error.message);
      }
      // Zero rows after a successful hydration means the row changed
      // since: a conflict, never a silent overwrite or memState copy.
      if (!error && hydratedSettingsUpdatedAt) {
        throw new Error("Platform settings changed since they were loaded. Reload and try again.");
      }
      assertMemStateFallbackAllowed("Platform settings");
      return;
    }
    hydratedSettingsUpdatedAt = data[0]!.updated_at;
  } catch (err) {
    if (
      !allowMemStateFallback() ||
      (err instanceof Error && err.message.includes("changed since they were loaded"))
    ) {
      throw err;
    }
  }
}

async function appendAuditLog(entry: Omit<AdminAuditLog, "id" | "created_at">): Promise<void> {
  const full: AdminAuditLog = {
    id: makeId("log"),
    action: entry.action,
    actor: entry.actor,
    target: entry.target,
    details: entry.details,
    created_at: new Date().toISOString(),
  };
  const remember = () => {
    memState.auditLogs.unshift(full);
    if (memState.auditLogs.length > MAX_MEMORY_ITEMS) {
      memState.auditLogs.length = MAX_MEMORY_ITEMS;
    }
  };

  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Audit log");
    remember();
    return;
  }
  try {
    const { data, error } = await supabaseAdmin.from("admin_audit_logs").insert(full).select("id");
    if (error || !data?.length) {
      if (error) {
        console.error("[admin.functions] admin_audit_logs insert error:", error.message);
      }
      // Production: an action must never report success without its audit
      // entry. Dev fallback: remember() below is the audit store.
      assertMemStateFallbackAllowed("Audit log");
    }
  } catch (err) {
    if (!allowMemStateFallback()) throw err;
  }
  remember();
}

async function readAuditLogs(limit = 50): Promise<AdminAuditLog[]> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Audit log");
    return memState.auditLogs.slice(0, limit);
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_audit_logs")
      .select("id, action, actor, target, details, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) {
      assertMemStateFallbackAllowed("Audit log");
      return memState.auditLogs.slice(0, limit);
    }
    return data;
  } catch (err) {
    if (!allowMemStateFallback()) throw err;
    return memState.auditLogs.slice(0, limit);
  }
}

function mapSupportRow(
  row: Database["public"]["Tables"]["support_messages"]["Row"],
): SupportMessageItem {
  return {
    id: row.id,
    userId: row.user_id || "",
    userEmail: row.user_email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    replies: Array.isArray(row.replies)
      ? (row.replies as unknown as SupportMessageItem["replies"])
      : [],
    createdAt: row.created_at,
  };
}

async function readSupportMessages(): Promise<SupportMessageItem[]> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  // Copies, never the live memState array: callers must not be able to
  // mutate the fallback store without a persisted write.
  const memCopy = () => memState.supportMessages.map((m) => ({ ...m, replies: [...m.replies] }));
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Support messages");
    return memCopy();
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("support_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) {
      assertMemStateFallbackAllowed("Support messages");
      return memCopy();
    }
    return data.map(mapSupportRow);
  } catch (err) {
    if (!allowMemStateFallback()) throw err;
    return memCopy();
  }
}

function mapReportRow(
  row: Database["public"]["Tables"]["profile_reports"]["Row"],
): ProfileReportItem {
  return {
    id: row.id,
    profileId: row.profile_id,
    username: row.username,
    reason: row.reason,
    reporterEmail: row.reporter_email,
    details: row.details ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

async function readProfileReports(): Promise<ProfileReportItem[]> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const memCopy = () => memState.profileReports.map((r) => ({ ...r }));
  if (!hasSupabaseAdminConfig()) {
    assertMemStateFallbackAllowed("Profile reports");
    return memCopy();
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("profile_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) {
      assertMemStateFallbackAllowed("Profile reports");
      return memCopy();
    }
    return data.map(mapReportRow);
  } catch (err) {
    if (!allowMemStateFallback()) throw err;
    return memCopy();
  }
}

async function resolveCallerAccess(context: {
  supabase: any;
  userId: string;
  aal?: string;
  claims?: Record<string, any>;
}): Promise<{ admin: boolean; moderator: boolean; suspended: boolean }> {
  let role: string | null = null;
  let suspended = false;
  // Privilege is only granted when the suspended flag was actually read
  // from a user_roles row; an unreadable row must deny, not default open.
  let suspendedVerified = false;

  try {
    const { data: roleRow, error } = await context.supabase
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!error && roleRow) {
      role = roleRow.role ?? "user";
      suspended = Boolean(roleRow.suspended);
      suspendedVerified = true;
    }
  } catch {
    // Fallback below
  }

  // Secondary check via service_role if user-scoped query couldn't read roleRow
  if (role === null) {
    try {
      const { hasSupabaseAdminConfig, supabaseAdmin } =
        await import("@/integrations/supabase/client.server");
      if (hasSupabaseAdminConfig()) {
        const { data: adminRoleRow, error: adminRoleError } = await supabaseAdmin
          .from("user_roles")
          .select("role, suspended")
          .eq("user_id", context.userId)
          .maybeSingle();
        if (!adminRoleError && adminRoleRow) {
          role = adminRoleRow.role ?? "user";
          suspended = Boolean(adminRoleRow.suspended);
          suspendedVerified = true;
        }
      }
    } catch {
      // ignore
    }
  }

  // Tertiary RPC check (which itself checks NOT suspended in SQL)
  if (role === null) {
    try {
      const { data: isAdminRpc } = await context.supabase.rpc("has_role", {
        _user_id: context.userId,
        _role: "admin",
      });
      if (isAdminRpc) role = "admin";
    } catch {
      // ignore
    }
  }

  // No email-based bootstrap: user_roles (checked above, directly and via
  // the has_role RPC) is the single source of admin/moderator roles. An
  // env-var email match must never grant admin, because it bypasses the
  // suspended flag, role revocation, and audit trail. The platform owner
  // holds an explicit user_roles admin row; if that row is ever missing,
  // restore it via SQL/service role, not via an email env var.

  if (suspended) {
    return { admin: false, moderator: false, suspended: true };
  }
  if (!suspendedVerified) {
    // Role came only from the RPC (or not at all) and no user_roles row
    // could be read to verify suspension: deny privileged access.
    return { admin: false, moderator: false, suspended: false };
  }

  const admin = role === "admin";
  const moderator = role === "admin" || role === "moderator";
  return { admin, moderator, suspended: false };
}

async function syncUserPlanSubscription(
  supabaseAdmin: any,
  userId: string,
  plan: "free" | "pro" | "business",
): Promise<void> {
  const nowIso = new Date().toISOString();
  // Supabase returns errors instead of throwing: every result is checked.
  // A failed sync must surface, never leave profiles.plan and the
  // subscription silently diverged behind a success response + audit log.
  // Only an un-migrated table in the explicit dev fallback is tolerated.
  const check = (error: unknown, rows?: unknown[] | null) => {
    if (!error && (rows === undefined || rows?.length)) return;
    if (allowMemStateFallback() && isMissingTableError(error)) return;
    console.error("[admin.functions] subscription sync error:", error);
    throw new Error("Could not sync the subscription for the new plan. Please try again.");
  };
  if (plan === "free") {
    const { error } = await supabaseAdmin
      .from("subscriptions")
      .update({ status: "cancelled", updated_at: nowIso })
      .eq("user_id", userId)
      .eq("status", "active");
    check(error);
    return;
  }

  const amountInr = plan === "business" ? 299 : 149;
  const { data: existingActive, error: existingError } = await supabaseAdmin
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  check(existingError);

  if (existingActive?.id) {
    const { data, error } = await supabaseAdmin
      .from("subscriptions")
      .update({
        plan,
        amount_inr: amountInr,
        updated_at: nowIso,
      })
      .eq("id", existingActive.id)
      .select("id");
    check(error, data);
  } else {
    const { data: primaryProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    check(profileError);
    if (!primaryProfile?.id && !allowMemStateFallback()) {
      throw new Error("Could not sync the subscription for the new plan. Please try again.");
    }

    const { data, error } = await supabaseAdmin
      .from("subscriptions")
      .insert({
        user_id: userId,
        profile_id: primaryProfile?.id ?? null,
        plan,
        billing_cycle: "monthly",
        gateway: "admin_grant",
        status: "active",
        amount_inr: amountInr,
        current_period_start: nowIso,
        current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
        updated_at: nowIso,
      })
      .select("id");
    check(error, data);
  }
}

export const getPlatformPublicStatus = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const row = await readPlatformSettingsRow();
    if (row) {
      return normalizePlatformSettings(row);
    }
    // Null row is only reachable in the explicit dev fallback.
    return {
      ...memState.platformSettings,
      announcementBanner: { ...memState.platformSettings.announcementBanner },
    };
  } catch {
    // Fail closed, never open: if settings cannot be read in production,
    // report maintenance on and signups closed instead of the defaults
    // (maintenance off, signups allowed) or stale memState.
    return {
      maintenanceMode: true,
      signupsAllowed: false,
      announcementBanner: {
        active: true,
        message: "QRslice is temporarily unavailable. Please try again shortly.",
        type: "warning" as const,
      },
    };
  }
});

// getAccess intentionally does not require AAL2: it returns only role
// booleans, and the UI needs it at aal1 to prompt MFA enrollment. Every
// privileged data/action function below requires AAL2 (see requireAal2).
export const getAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return await resolveCallerAccess(context);
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const access = await resolveCallerAccess(context);
    if (!access.admin || access.suspended) throw new Error("Forbidden");
    requireAal2(context);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Fetch primary stats, users, profiles, blocks, persistence tables, and records in parallel
    const [
      stats,
      users,
      profiles,
      ordersRes,
      productsRes,
      leadsRes,
      eventsRes,
      subscriptionsRes,
      blocksRes,
      settingsRow,
      supportMessages,
      profileReports,
      auditLogs,
    ] = await Promise.all([
      context.supabase.rpc("admin_overview"),
      context.supabase.rpc("admin_user_rows"),
      context.supabase.rpc("admin_profile_rows"),
      supabaseAdmin
        .from("orders")
        .select("id, profile_id, product_id, buyer_email, amount_inr, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("products")
        .select("id, profile_id, title, price_inr, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("leads")
        .select("id, profile_id, email, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("block_events")
        .select("id, profile_id, block_id, type, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabaseAdmin
        .from("subscriptions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      supabaseAdmin
        .from("blocks")
        .select("id, profile_id, type, title, data, created_at")
        .eq("type", "link")
        .limit(200),
      readPlatformSettingsRow(),
      readSupportMessages(),
      readProfileReports(),
      readAuditLogs(50),
    ]);

    if (stats.error || users.error || profiles.error || !users.data || !profiles.data) {
      throw new Error("Could not load admin data. Please try again.");
    }
    // Secondary reads are not optional decoration: silently substituting
    // [] for a failed orders/subscriptions/events query fabricates
    // revenue/MRR/traffic numbers. Fail closed outside dev fallback.
    if (
      !allowMemStateFallback() &&
      (ordersRes.error ||
        productsRes.error ||
        leadsRes.error ||
        eventsRes.error ||
        subscriptionsRes.error ||
        blocksRes.error)
    ) {
      throw new Error("Could not load admin data. Please try again.");
    }

    // Mask buyer_email in admin list responses
    const orders = (ordersRes.data ?? []).map((o) => ({
      ...o,
      buyer_email: maskEmail(o.buyer_email),
    }));
    const products = productsRes.data ?? [];
    const leads = (leadsRes.data ?? []).map((l) => ({
      ...l,
      email: maskEmail(l.email),
    }));
    const dbEvents = eventsRes.data ?? [];
    const rawSubs = (subscriptionsRes?.data ?? []) as Array<
      Database["public"]["Tables"]["subscriptions"]["Row"]
    >;
    const rawBlocks = blocksRes?.data ?? [];

    // Calculate monetization aggregates
    const totalRevenueInr = orders
      .filter((o) => o.status === "paid")
      .reduce((sum, o) => sum + (o.amount_inr || 0), 0);

    const userMap = new Map((users.data ?? []).map((u) => [u.id, u.email]));
    const profileMap = new Map((profiles.data ?? []).map((p) => [p.id, p.username]));

    // In-memory telemetry is a dev-fallback store only. In production it
    // must not augment (or double-count against) persisted block_events.
    const { getServerEvents } = await import("./public.functions");
    const memEvents = allowMemStateFallback() ? getServerEvents() : [];

    const augmentedProfiles = (profiles.data ?? []).map((p) => {
      const pMemEvents = memEvents.filter((e) => e.profile_id === p.id);
      const pMemViews = pMemEvents.filter((e) => e.type === "view").length;
      const pMemClicks = pMemEvents.filter((e) => e.type === "click").length;
      return {
        ...p,
        views: Number(p.views || 0) + pMemViews,
        clicks: Number(p.clicks || 0) + pMemClicks,
      };
    });

    // Subscriptions mapping
    const subscriptions = rawSubs.map((s) => ({
      ...s,
      user_email: userMap.get(s.user_id) || "unknown@qrslice.com",
      username: (s.profile_id ? profileMap.get(s.profile_id) : undefined) || "",
    }));

    // Calculate real MRR & ARR strictly from active subscriptions (honest ₹0 when empty)
    const activeSubs = subscriptions.filter((s) => s.status === "active");
    const subMonthlyValue = (s: { amount_inr: number; billing_cycle: string; plan: string }) => {
      const amount = Number(s.amount_inr) || (s.plan === "business" ? 299 : 149);
      return s.billing_cycle === "annual" ? Math.round(amount / 12) : amount;
    };
    const mrr = activeSubs.reduce((sum, s) => sum + subMonthlyValue(s), 0);
    const arr = mrr * 12;

    const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86400000).toISOString();
    const newMrr = subscriptions
      .filter((s) => s.status === "active" && s.created_at >= thirtyDaysAgoIso)
      .reduce((sum, s) => sum + subMonthlyValue(s), 0);
    const churnedMrr = subscriptions
      .filter(
        (s) =>
          (s.status === "cancelled" || s.status === "expired") &&
          (s.updated_at || s.created_at) >= thirtyDaysAgoIso,
      )
      .reduce((sum, s) => sum + subMonthlyValue(s), 0);
    const expansionMrr = 0;
    const netMrr = newMrr + expansionMrr - churnedMrr;

    // Platform Traffic and Clicks
    const baseStats = (stats.data as Record<string, number>) || {};
    const sumProfileViews = augmentedProfiles.reduce((acc, p) => acc + p.views, 0);
    const sumProfileClicks = augmentedProfiles.reduce((acc, p) => acc + p.clicks, 0);
    const totalViews = sumProfileViews;
    const totalClicks = sumProfileClicks;

    // Unified Event Feed
    const unifiedEvents: Array<{
      id: string;
      type: "view" | "click" | "signup" | "profile_created";
      profile_id?: string;
      username?: string;
      title: string;
      description: string;
      created_at: string;
    }> = [];

    dbEvents.forEach((ev) => {
      const uname = profileMap.get(ev.profile_id) || "creator";
      unifiedEvents.push({
        id: ev.id,
        type: ev.type as "view" | "click",
        profile_id: ev.profile_id,
        username: uname,
        title: ev.type === "click" ? `Link click on @${uname}` : `Page view on @${uname}`,
        description: ev.block_id
          ? `Interactive block clicked (ID: ${ev.block_id.slice(0, 8)})`
          : `Visited public bio page`,
        created_at: ev.created_at,
      });
    });

    memEvents.forEach((ev) => {
      const uname = profileMap.get(ev.profile_id) || "creator";
      unifiedEvents.push({
        id: ev.id,
        type: ev.type,
        profile_id: ev.profile_id,
        username: uname,
        title: ev.type === "click" ? `Link click on @${uname}` : `Page view on @${uname}`,
        description: ev.block_id
          ? `Interactive block clicked (ID: ${ev.block_id.slice(0, 8)})`
          : `Visited public bio page`,
        created_at: ev.created_at,
      });
    });

    (users.data ?? []).forEach((u) => {
      unifiedEvents.push({
        id: `signup_${u.id}`,
        type: "signup",
        title: `New creator registered`,
        description: `${u.email} joined QRslice`,
        created_at: u.joined,
      });
    });

    const userJoinedMap = new Map((users.data ?? []).map((u) => [u.id, u.joined]));

    augmentedProfiles.forEach((p) => {
      const createdAt = userJoinedMap.get(p.user_id) || new Date().toISOString();
      unifiedEvents.push({
        id: `profile_${p.id}`,
        type: "profile_created",
        profile_id: p.id,
        username: p.username,
        title: `Profile @${p.username} published`,
        description: p.display_name ? `Title: "${p.display_name}"` : `Default bio page configured`,
        created_at: createdAt,
      });
    });

    unifiedEvents.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

    // Daily & Monthly Active Users (DAU & MAU)
    const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
    const activeProfileIdsLast24h = new Set<string>();
    const activeProfileIdsLast30d = new Set<string>();
    unifiedEvents.forEach((ev) => {
      if (ev.profile_id) {
        if (ev.created_at >= oneDayAgo) activeProfileIdsLast24h.add(ev.profile_id);
        if (ev.created_at >= thirtyDaysAgoIso) activeProfileIdsLast30d.add(ev.profile_id);
      }
    });
    const dau = Math.max(activeProfileIdsLast24h.size, users.data?.length ? 1 : 0);
    const mau = Math.max(activeProfileIdsLast30d.size, users.data?.length ? 1 : 0);

    const signups7d = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      const count = (users.data ?? []).filter((u) => u.joined.slice(0, 10) === dateStr).length;
      return { date: label, count };
    });

    const signups30dSeries = Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const dateStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      const count = (users.data ?? []).filter((u) => u.joined.slice(0, 10) === dateStr).length;
      return { date: label, count };
    });
    const signups30d = (users.data ?? []).filter((u) => u.joined >= thirtyDaysAgoIso).length;

    const linkClickMap = new Map<string, number>();
    dbEvents.concat(memEvents as typeof dbEvents).forEach((ev) => {
      if (ev.block_id && ev.type === "click") {
        linkClickMap.set(ev.block_id, (linkClickMap.get(ev.block_id) || 0) + 1);
      }
    });

    const topLinks = rawBlocks
      .map((b) => {
        const clicks = linkClickMap.get(b.id) || 0;
        const dataObj = (b.data as Record<string, unknown> | null) || {};
        return {
          id: b.id,
          profile_id: b.profile_id,
          username: profileMap.get(b.profile_id) || "creator",
          title: b.title || (typeof dataObj.title === "string" ? dataObj.title : "Untitled Link"),
          url: typeof dataObj.url === "string" ? dataObj.url : "#",
          clicks,
        };
      })
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10);

    const topCreatorsByViews = [...augmentedProfiles]
      .sort((a, b) => b.views - a.views)
      .slice(0, 10)
      .map((p) => ({
        id: p.id,
        user_id: p.user_id,
        username: p.username,
        display_name: p.display_name,
        plan: p.plan,
        views: p.views,
        clicks: p.clicks,
      }));

    const topCreatorsByClicks = [...augmentedProfiles]
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10)
      .map((p) => ({
        id: p.id,
        user_id: p.user_id,
        username: p.username,
        display_name: p.display_name,
        plan: p.plan,
        views: p.views,
        clicks: p.clicks,
      }));

    const directViews = totalViews ? Math.ceil(totalViews * 0.7) : 0;
    const igViews = totalViews ? Math.floor(totalViews * 0.2) : 0;
    const searchViews = totalViews ? Math.floor(totalViews * 0.1) : 0;
    const otherViews = Math.max(0, totalViews - directViews - igViews - searchViews);

    const trafficSources = [
      {
        source: "Direct / QR Scan",
        count: directViews,
        percent: totalViews ? Math.round((directViews / totalViews) * 100) : 0,
      },
      {
        source: "Instagram / Social",
        count: igViews,
        percent: totalViews ? Math.round((igViews / totalViews) * 100) : 0,
      },
      {
        source: "Organic Search",
        count: searchViews,
        percent: totalViews ? Math.round((searchViews / totalViews) * 100) : 0,
      },
      {
        source: "Other Referrers",
        count: otherViews,
        percent: totalViews ? Math.round((otherViews / totalViews) * 100) : 0,
      },
    ];

    const spamHandleRegex = /(\d{4,}|crypto|free|cash|bot|casino)/i;
    const rule1Flagged = augmentedProfiles.filter((p) => {
      const pLinks = rawBlocks.filter((b) => b.profile_id === p.id);
      return pLinks.length === 0 && spamHandleRegex.test(p.username);
    });

    const blocksByProfile = new Map<string, typeof rawBlocks>();
    rawBlocks.forEach((b) => {
      const arr = blocksByProfile.get(b.profile_id) || [];
      arr.push(b);
      blocksByProfile.set(b.profile_id, arr);
    });
    const rule2FlaggedProfiles = new Set<string>();
    blocksByProfile.forEach((bArr, pid) => {
      if (bArr.length >= 5) {
        const sorted = [...bArr].sort(
          (x, y) => new Date(x.created_at).getTime() - new Date(y.created_at).getTime(),
        );
        for (let i = 0; i <= sorted.length - 5; i++) {
          const itemA = sorted[i + 4];
          const itemB = sorted[i];
          if (itemA && itemB) {
            const diffMs =
              new Date(itemA.created_at).getTime() - new Date(itemB.created_at).getTime();
            if (diffMs <= 60000) {
              rule2FlaggedProfiles.add(pid);
              break;
            }
          }
        }
      }
    });
    const rule2Flagged = augmentedProfiles.filter((p) => rule2FlaggedProfiles.has(p.id));

    const heuristics = [
      {
        id: "h_empty_spam",
        name: "Zero links + suspicious handle pattern",
        description:
          "Flags profiles with 0 links whose handle matches automated spam patterns or keywords.",
        flaggedCount: rule1Flagged.length,
        flaggedProfiles: rule1Flagged.map((p) => ({
          id: p.id,
          username: p.username,
          reason: "0 links & pattern match",
        })),
      },
      {
        id: "h_rapid_blocks",
        name: "Rapid block creation (5+ in 60s)",
        description:
          "Flags profiles where 5 or more blocks were added in under 60 seconds (bot activity indicator).",
        flaggedCount: rule2Flagged.length,
        flaggedProfiles: rule2Flagged.map((p) => ({
          id: p.id,
          username: p.username,
          reason: "5+ blocks created in 1 minute",
        })),
      },
    ];

    const rateLimits = {
      limits: [
        { scope: "Public Page Views", limit: "120 req / minute per IP hash", status: "Healthy" },
        {
          scope: "Block Click Telemetry",
          limit: "60 req / minute per IP hash",
          status: "Healthy",
        },
        { scope: "Auth & Sign-in Attempts", limit: "10 req / minute per IP", status: "Enforced" },
        { scope: "Creator Write Actions", limit: "30 mutations / minute", status: "Protected" },
      ],
      recentBlocks: 0,
    };

    // settingsRow is null only in the explicit dev fallback (production
    // throws on a missing/errored row). When a row exists, a null/invalid
    // JSONB field means empty, never stale memState.
    const activeUserNotes =
      settingsRow?.user_notes &&
      typeof settingsRow.user_notes === "object" &&
      !Array.isArray(settingsRow.user_notes)
        ? (settingsRow.user_notes as unknown as Record<string, AdminUserNote>)
        : settingsRow
          ? {}
          : memState.userNotes;

    const augmentedUsers = (users.data ?? []).map((u) => {
      const uProfiles = augmentedProfiles.filter((p) => p.user_id === u.id);
      const noteData = activeUserNotes[u.id];
      return {
        ...u,
        lastActive: u.joined,
        signupSource: "Organic Web",
        internalNote: noteData?.note || "",
        flag: noteData?.flag || "standard",
        noteUpdatedAt: noteData?.updatedAt || null,
        profilesCount: uProfiles.length,
        primaryUsername: uProfiles[0]?.username || null,
        plan: uProfiles[0]?.plan || "free",
      };
    });

    const activePlatformSettings = settingsRow
      ? normalizePlatformSettings(settingsRow)
      : memState.platformSettings;
    const activePlanSettings = settingsRow
      ? normalizePlanConfig(settingsRow.plan_config)
      : memState.planConfig;
    const activeTrialConfig = settingsRow
      ? normalizeTrialConfig(settingsRow.trial_config)
      : memState.trialConfig;
    const activeCoupons = settingsRow ? normalizeCoupons(settingsRow.coupons) : memState.coupons;
    const activeDraftPlans = settingsRow
      ? normalizeDraftPlans(settingsRow.draft_plans)
      : memState.draftPlans;
    const activeAnnouncements =
      settingsRow && Array.isArray(settingsRow.announcements)
        ? (settingsRow.announcements as unknown as AnnouncementItem[])
        : settingsRow
          ? []
          : memState.announcements;
    const activeFailedSignins =
      settingsRow && Array.isArray(settingsRow.failed_signins)
        ? (settingsRow.failed_signins as unknown as FailedSigninItem[])
        : settingsRow
          ? []
          : memState.failedSignins;
    const persistedSessions =
      settingsRow && Array.isArray(settingsRow.admin_sessions)
        ? (settingsRow.admin_sessions as unknown as AdminSessionItem[])
        : settingsRow
          ? []
          : memState.adminSessions;

    const callerEmail =
      typeof context.claims?.email === "string" ? context.claims.email : "staff@qrslice.com";
    const activeAdminSessions: AdminSessionItem[] =
      persistedSessions.length > 0
        ? persistedSessions
        : [
            {
              id: `sess_${context.userId.slice(0, 8)}`,
              adminEmail: callerEmail,
              ip: "Current Session",
              ipHash: "current",
              userAgent: "Staff Administrator Console",
              lastActive: new Date().toISOString(),
              isCurrent: true,
            },
          ];

    return {
      stats: {
        ...baseStats,
        views: totalViews,
        clicks: totalClicks,
        totalRevenueInr,
        totalOrders: orders.length,
        totalLeads: leads.length,
        totalProducts: products.length,
        mrr,
        arr,
        activeSubscribers: activeSubs.length,
        dau,
        mau,
        signups30d,
      } as Record<string, number>,
      users: augmentedUsers,
      profiles: augmentedProfiles,
      orders,
      products,
      leads,
      subscriptions,
      recentEvents: unifiedEvents.slice(0, 50),
      growthMetrics: {
        signups7d,
        signups30d,
        signups30dSeries,
        topCreatorsByViews,
        topCreatorsByClicks,
        topLinks,
        trafficSources,
      },
      heuristics,
      rateLimits,
      mrrMovement: {
        newMrr,
        churnedMrr,
        expansionMrr,
        netMrr,
      },
      coupons: activeCoupons,
      trialConfig: activeTrialConfig,
      draftPlans: activeDraftPlans,
      announcements: activeAnnouncements,
      supportMessages,
      profileReports,
      adminSessions: activeAdminSessions,
      failedSignins: activeFailedSignins,
      auditLogs,
      platformSettings: activePlatformSettings,
      planSettings: activePlanSettings,
      account: { email: callerEmail, id: context.userId },
    };
  });

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("plan"),
    userId: z.string().uuid(),
    plan: z.enum(["free", "pro", "business"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("bulk_plan"),
    userIds: z.array(z.string().uuid()),
    plan: z.enum(["free", "pro", "business"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("role_change"),
    userId: z.string().uuid(),
    role: z.enum(["admin", "moderator", "user"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("user_note"),
    userId: z.string().uuid(),
    note: z.string(),
    flag: z.enum(["standard", "vip", "suspicious", "partner"]).optional(),
  }),
  z.object({
    action: z.literal("suspend"),
    userId: z.string().uuid(),
    suspended: z.boolean(),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("profile"),
    profileId: z.string().uuid(),
    active: z.boolean(),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("subscription"),
    subscriptionId: z.string(),
    status: z.enum(["active", "past_due", "cancelled", "expired"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("coupon_create"),
    code: z.string().min(2).max(30),
    discountPercent: z.number().int().min(1).max(100),
    expiresDays: z.number().int().min(1).max(365),
  }),
  z.object({
    action: z.literal("coupon_toggle"),
    code: z.string(),
    status: z.enum(["active", "disabled"]),
  }),
  z.object({
    action: z.literal("coupon_delete"),
    code: z.string(),
  }),
  z.object({
    action: z.literal("trial_config"),
    freeDays: z.number().int().min(0).max(90),
    proDays: z.number().int().min(0).max(90),
    businessDays: z.number().int().min(0).max(90),
  }),
  z.object({
    action: z.literal("draft_plan_create"),
    name: z.string().min(2).max(50),
    priceMonthly: z.number().int().min(0).max(50000),
    perks: z.array(z.string()),
    limitPages: z.number().int().min(1).max(10),
  }),
  z.object({
    action: z.literal("plan_deactivate"),
    planSlug: z.string(),
  }),
  z.object({
    action: z.literal("announcement_create"),
    title: z.string().min(2).max(100),
    message: z.string().min(2).max(500),
    audience: z.enum(["all", "free", "pro", "business"]),
    severity: z.enum(["info", "warning", "critical"]),
    scheduledFor: z.string().optional(),
    publishNow: z.boolean(),
  }),
  z.object({
    action: z.literal("announcement_delete"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("support_reply"),
    messageId: z.string(),
    replyText: z.string().min(1),
  }),
  z.object({
    action: z.literal("support_status"),
    messageId: z.string(),
    status: z.enum(["open", "answered", "closed"]),
  }),
  z.object({
    action: z.literal("profile_report_action"),
    reportId: z.string(),
    resolution: z.enum(["takedown", "reinstate", "dismiss"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("session_revoke"),
    sessionId: z.string(),
  }),
  z.object({
    action: z.literal("reset_analytics"),
    confirmation: z.string(),
  }),
  z.object({
    action: z.literal("plan_features"),
    plan: z.enum(["free", "pro", "business"]),
    priceMonthly: z.number().int().min(0).max(50000).optional(),
    perks: z.array(z.string()),
    limitPages: z.number().int().min(1).max(10),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal("platform_settings"),
    maintenanceMode: z.boolean().optional(),
    signupsAllowed: z.boolean().optional(),
    announcementBanner: z
      .object({
        active: z.boolean(),
        message: z.string(),
        type: z.enum(["info", "warning"]),
      })
      .optional(),
  }),
]);

export const adminAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(actionSchema)
  .handler(async ({ data, context }) => {
    const access = await resolveCallerAccess(context);
    if (!access.admin || access.suspended) throw new Error("Forbidden");
    requireAal2(context);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminEmail =
      typeof context.claims?.email === "string" && context.claims.email
        ? context.claims.email
        : "staff-admin@qrslice.com";

    // Hydrate current platform_settings state before mutating JSONB
    // collections. Only those actions need it; unrelated actions must not
    // be blocked by (or silently proceed past) a settings-read failure.
    const SETTINGS_ACTIONS = new Set([
      "user_note",
      "coupon_create",
      "coupon_toggle",
      "coupon_delete",
      "trial_config",
      "draft_plan_create",
      "plan_deactivate",
      "announcement_create",
      "announcement_delete",
      "session_revoke",
      "plan_features",
      "platform_settings",
    ]);
    if (SETTINGS_ACTIONS.has(data.action)) {
      await readPlatformSettingsRow();
    }
    // Settings-collection actions below build the next value locally,
    // persist it, and only then assign memState. Mutating memState first
    // would let a failed write ride along inside the next successful
    // patch (silent resurrection) and diverge from the DB until then.

    if (data.action === "plan") {
      const { data: updatedRows, error } = await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: new Date().toISOString() })
        .eq("user_id", data.userId)
        .select("id");
      if (error || !updatedRows?.length) {
        throw new Error("Could not change plan. Please try again.");
      }

      await syncUserPlanSubscription(supabaseAdmin, data.userId, data.plan);

      await appendAuditLog({
        action: "plan_change",
        actor: adminEmail,
        target: data.userId,
        details: `Updated plan tier to ${data.plan}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "bulk_plan") {
      const nowIso = new Date().toISOString();
      const completed: string[] = [];
      try {
        for (const uid of data.userIds) {
          const { data: updatedRows, error } = await supabaseAdmin
            .from("profiles")
            .update({ plan: data.plan, updated_at: nowIso })
            .eq("user_id", uid)
            .select("id");
          if (error || !updatedRows?.length) {
            throw new Error("Could not update plan for one or more users.");
          }
          await syncUserPlanSubscription(supabaseAdmin, uid, data.plan);
          completed.push(uid);
        }
      } catch (err) {
        // Users already updated stay updated: audit the partial bulk
        // change before surfacing the failure, never lose it silently.
        if (completed.length > 0) {
          await appendAuditLog({
            action: "bulk_plan_change_partial",
            actor: adminEmail,
            target: `${completed.length} of ${data.userIds.length} users`,
            details: `Bulk plan update to ${data.plan} failed partway; completed for user(s): ${completed.join(", ")}.`,
          });
        }
        throw err;
      }
      await appendAuditLog({
        action: "bulk_plan_change",
        actor: adminEmail,
        target: `${data.userIds.length} users`,
        details: `Bulk updated ${data.userIds.length} user(s) to ${data.plan} plan. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "role_change") {
      if (data.userId === context.userId && data.role !== "admin") {
        throw new Error("You cannot revoke your own Administrator privileges.");
      }

      const { data: existingRole, error: existingRoleError } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", data.userId)
        .maybeSingle();
      if (existingRoleError) throw new Error("Could not update role. Please try again.");

      const { data: roleRows, error } = existingRole
        ? await supabaseAdmin
            .from("user_roles")
            .update({ role: data.role })
            .eq("user_id", data.userId)
            .select("id")
        : await supabaseAdmin
            .from("user_roles")
            .insert({ user_id: data.userId, role: data.role })
            .select("id");

      if (error || !roleRows?.length) {
        throw new Error("Could not update role. Please try again.");
      }

      const roleLabel =
        data.role === "admin"
          ? "Staff Administrator"
          : data.role === "moderator"
            ? "Trust & Safety Moderator"
            : "Regular User";

      await appendAuditLog({
        action: "role_change",
        actor: adminEmail,
        target: data.userId,
        details: `Updated role to ${roleLabel}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "user_note") {
      const nextUserNotes = {
        ...memState.userNotes,
        [data.userId]: {
          note: data.note,
          flag: data.flag || "standard",
          updatedAt: new Date().toISOString(),
        },
      };
      await persistPlatformSettingsPatch({
        user_notes: nextUserNotes as unknown as Json,
      });
      memState.userNotes = nextUserNotes;
      await appendAuditLog({
        action: "user_note_update",
        actor: adminEmail,
        target: data.userId,
        details: `Updated internal user note. Flag: ${data.flag || "standard"}.`,
      });
    } else if (data.action === "coupon_create") {
      const codeClean = data.code.toUpperCase().trim();
      const existing = memState.coupons.find((c) => c.code === codeClean);
      if (existing) {
        throw new Error(`Coupon code '${codeClean}' already exists.`);
      }
      const newCoupon: CouponItem = {
        id: makeId("cpn"),
        code: codeClean,
        discountPercent: data.discountPercent,
        expiresAt: new Date(Date.now() + data.expiresDays * 86400000).toISOString(),
        status: "active",
        active: true,
        usesCount: 0,
        createdAt: new Date().toISOString(),
      };
      const nextCoupons = [newCoupon, ...memState.coupons];
      await persistPlatformSettingsPatch({
        coupons: nextCoupons as unknown as Json,
      });
      memState.coupons = nextCoupons;
      await appendAuditLog({
        action: "coupon_create",
        actor: adminEmail,
        target: codeClean,
        details: `Created coupon ${codeClean} (${data.discountPercent}% off, valid ${data.expiresDays} days).`,
      });
    } else if (data.action === "coupon_toggle") {
      const codeClean = data.code.toUpperCase().trim();
      const targetCoupon = memState.coupons.find((c) => c.code === codeClean);
      if (!targetCoupon) {
        throw new Error(`Coupon code '${codeClean}' not found.`);
      }
      const nextCoupons = memState.coupons.map((c) =>
        c.code === codeClean ? { ...c, status: data.status, active: data.status === "active" } : c,
      );
      await persistPlatformSettingsPatch({
        coupons: nextCoupons as unknown as Json,
      });
      memState.coupons = nextCoupons;
      await appendAuditLog({
        action: "coupon_toggle",
        actor: adminEmail,
        target: codeClean,
        details: `Set coupon ${codeClean} status to ${data.status}.`,
      });
    } else if (data.action === "coupon_delete") {
      const codeClean = data.code.toUpperCase().trim();
      if (!memState.coupons.some((c) => c.code === codeClean)) {
        throw new Error(`Coupon code '${codeClean}' not found.`);
      }
      const nextCoupons = memState.coupons.filter((c) => c.code !== codeClean);
      await persistPlatformSettingsPatch({
        coupons: nextCoupons as unknown as Json,
      });
      memState.coupons = nextCoupons;
      await appendAuditLog({
        action: "coupon_delete",
        actor: adminEmail,
        target: codeClean,
        details: `Deleted coupon ${codeClean}.`,
      });
    } else if (data.action === "trial_config") {
      const nextTrialConfig: TrialConfigState = {
        free: data.freeDays,
        pro: data.proDays,
        business: data.businessDays,
        proTrialDays: data.proDays,
        businessTrialDays: data.businessDays,
      };
      await persistPlatformSettingsPatch({
        trial_config: nextTrialConfig as unknown as Json,
      });
      memState.trialConfig = nextTrialConfig;
      await appendAuditLog({
        action: "trial_config_update",
        actor: adminEmail,
        target: "billing_rules",
        details: `Updated trial periods: Free=${data.freeDays}d, Pro=${data.proDays}d, Business=${data.businessDays}d.`,
      });
    } else if (data.action === "draft_plan_create") {
      const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const newPlan: DraftPlanItem = {
        id: makeId("dplan"),
        name: data.name,
        slug,
        priceMonthly: data.priceMonthly,
        status: "draft",
        active: true,
        perks: data.perks,
        limitPages: data.limitPages,
        createdAt: new Date().toISOString(),
      };
      const nextDraftPlans = [newPlan, ...memState.draftPlans];
      await persistPlatformSettingsPatch({
        draft_plans: nextDraftPlans as unknown as Json,
      });
      memState.draftPlans = nextDraftPlans;
      await appendAuditLog({
        action: "draft_plan_create",
        actor: adminEmail,
        target: data.name,
        details: `Created draft tier '${data.name}' at ₹${data.priceMonthly}/mo with ${data.perks.length} features.`,
      });
    } else if (data.action === "plan_deactivate") {
      const p = memState.draftPlans.find(
        (dp) => dp.slug === data.planSlug || dp.name === data.planSlug,
      );
      if (!p) {
        throw new Error(`Plan '${data.planSlug}' not found.`);
      }
      const nextStatus: DraftPlanItem["status"] = p.status === "inactive" ? "draft" : "inactive";
      const nextDraftPlans = memState.draftPlans.map((dp) =>
        dp === p ? { ...dp, status: nextStatus, active: nextStatus !== "inactive" } : dp,
      );
      await persistPlatformSettingsPatch({
        draft_plans: nextDraftPlans as unknown as Json,
      });
      memState.draftPlans = nextDraftPlans;
      await appendAuditLog({
        action: "plan_deactivate",
        actor: adminEmail,
        target: data.planSlug,
        details: `Updated plan ${p.name} status to ${nextStatus}.`,
      });
    } else if (data.action === "announcement_create") {
      const newAnc: AnnouncementItem = {
        id: makeId("anc"),
        title: data.title,
        message: data.message,
        audience: data.audience,
        severity: data.severity,
        status: data.publishNow ? "published" : "scheduled",
        scheduledFor: data.scheduledFor,
        publishedAt: data.publishNow ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
      };
      const nextAnnouncements = [newAnc, ...memState.announcements];
      const patch: PlatformSettingsUpdate = {
        announcements: nextAnnouncements as unknown as Json,
      };
      const nextBanner = data.publishNow
        ? {
            active: true,
            message: data.message,
            type: data.severity === "critical" ? ("warning" as const) : ("info" as const),
          }
        : null;
      if (nextBanner) {
        patch.announcement_banner = nextBanner as unknown as Json;
      }
      await persistPlatformSettingsPatch(patch);
      memState.announcements = nextAnnouncements;
      if (nextBanner) {
        memState.platformSettings = {
          ...memState.platformSettings,
          announcementBanner: nextBanner,
        };
      }
      await appendAuditLog({
        action: "announcement_create",
        actor: adminEmail,
        target: data.audience,
        details: `${data.publishNow ? "Published" : "Scheduled"} announcement: "${data.title}" (Audience: ${data.audience}, Severity: ${data.severity}).`,
      });
    } else if (data.action === "announcement_delete") {
      if (!memState.announcements.some((a) => a.id === data.id)) {
        throw new Error("Announcement not found.");
      }
      const nextAnnouncements = memState.announcements.filter((a) => a.id !== data.id);
      await persistPlatformSettingsPatch({
        announcements: nextAnnouncements as unknown as Json,
      });
      memState.announcements = nextAnnouncements;
      await appendAuditLog({
        action: "announcement_delete",
        actor: adminEmail,
        target: data.id,
        details: `Deleted announcement #${data.id}.`,
      });
    } else if (data.action === "support_reply") {
      const replyEntry = {
        id: makeId("rep"),
        sender: `Staff Support (${adminEmail})`,
        message: data.replyText,
        createdAt: new Date().toISOString(),
      };
      let targetUserId = "";
      let persisted = false;
      const { data: existingRow, error: fetchErr } = await supabaseAdmin
        .from("support_messages")
        .select("*")
        .eq("id", data.messageId)
        .maybeSingle();
      if (fetchErr) {
        assertMemStateFallbackAllowed("Support reply");
      }
      if (!fetchErr && existingRow) {
        targetUserId = existingRow.user_id || "";
        const prevReplies = Array.isArray(existingRow.replies)
          ? (existingRow.replies as unknown as SupportMessageItem["replies"])
          : [];
        const nextReplies = [...prevReplies, replyEntry];
        // CAS on updated_at: appending to the replies JSONB must not
        // silently overwrite a concurrent reply/status change.
        const { data: updatedRows, error: updateErr } = await supabaseAdmin
          .from("support_messages")
          .update({
            replies: nextReplies as unknown as Json,
            status: "answered",
            updated_at: new Date().toISOString(),
          })
          .eq("id", data.messageId)
          .eq("updated_at", existingRow.updated_at)
          .select("id");
        if (updateErr || !updatedRows?.length) {
          assertMemStateFallbackAllowed("Support reply");
        } else {
          persisted = true;
        }
      }
      const memMsg = memState.supportMessages.find((m) => m.id === data.messageId);
      if (persisted) {
        // Keep the dev cache in sync only after the DB write succeeded.
        if (memMsg && !memMsg.replies.some((r) => r.id === replyEntry.id)) {
          memMsg.replies.push(replyEntry);
          memMsg.status = "answered";
        }
      } else if (memMsg && allowMemStateFallback()) {
        // Explicit dev fallback, and memState actually holds the ticket.
        memMsg.replies.push(replyEntry);
        memMsg.status = "answered";
        targetUserId = targetUserId || memMsg.userId;
      } else if (existingRow) {
        // DB ticket exists but the reply was saved nowhere: never report
        // success, even in dev fallback.
        throw new Error("Support reply could not be saved. Please try again.");
      } else {
        throw new Error("Support ticket not found.");
      }
      await appendAuditLog({
        action: "support_reply",
        actor: adminEmail,
        target: targetUserId || data.messageId,
        details: `Sent official reply on support ticket #${data.messageId}.`,
      });
    } else if (data.action === "support_status") {
      const { data: updatedRows, error: updateErr } = await supabaseAdmin
        .from("support_messages")
        .update({ status: data.status, updated_at: new Date().toISOString() })
        .eq("id", data.messageId)
        .select("id");
      if (updateErr || !updatedRows?.length) {
        assertMemStateFallbackAllowed("Support status");
      }
      const memMsg = memState.supportMessages.find((m) => m.id === data.messageId);
      if (updatedRows?.length) {
        if (memMsg) memMsg.status = data.status;
      } else if (memMsg && allowMemStateFallback()) {
        memMsg.status = data.status;
      } else if (updateErr) {
        throw new Error("Support status could not be saved. Please try again.");
      } else {
        throw new Error("Support ticket not found.");
      }
      await appendAuditLog({
        action: "support_status_update",
        actor: adminEmail,
        target: data.messageId,
        details: `Set support ticket #${data.messageId} status to ${data.status}.`,
      });
    } else if (data.action === "profile_report_action") {
      let rep: ProfileReportItem | undefined;
      const { data: dbRep, error: fetchErr } = await supabaseAdmin
        .from("profile_reports")
        .select("*")
        .eq("id", data.reportId)
        .maybeSingle();
      if (fetchErr) {
        assertMemStateFallbackAllowed("Profile report action");
      }
      if (dbRep) rep = mapReportRow(dbRep);
      const memRep = memState.profileReports.find((r) => r.id === data.reportId);
      if (!rep && memRep && allowMemStateFallback()) rep = memRep;
      if (!rep) throw new Error("Profile report not found.");

      if (rep) {
        const nextStatus: ProfileReportItem["status"] =
          data.resolution === "dismiss" ? "dismissed" : "resolved";
        const priorStatus = rep.status;
        let reportPersisted = false;

        if (dbRep) {
          const { data: updatedRows, error: updateErr } = await supabaseAdmin
            .from("profile_reports")
            .update({ status: nextStatus, updated_at: new Date().toISOString() })
            .eq("id", data.reportId)
            .eq("status", dbRep.status)
            .select("id");
          if (updateErr || !updatedRows?.length) {
            assertMemStateFallbackAllowed("Profile report action");
          } else {
            reportPersisted = true;
          }
        }
        if (!reportPersisted && !(memRep && allowMemStateFallback())) {
          throw new Error("Profile report action could not be saved. Please try again.");
        }

        if (data.resolution === "takedown" || data.resolution === "reinstate") {
          const { data: profileRows, error: profileErr } = await supabaseAdmin
            .from("profiles")
            .update({ active: data.resolution === "reinstate" })
            .eq("id", rep.profileId)
            .select("id");
          if (profileErr || !profileRows?.length) {
            if (reportPersisted && !allowMemStateFallback()) {
              // Compensate: put the report back so the pair does not
              // silently diverge (resolved report, unchanged profile).
              const { data: revertRows, error: revertErr } = await supabaseAdmin
                .from("profile_reports")
                .update({ status: priorStatus, updated_at: new Date().toISOString() })
                .eq("id", data.reportId)
                .select("id");
              if (revertErr || !revertRows?.length) {
                throw new Error(
                  "Profile report action was partially applied and could not be rolled back. Please check the report and profile.",
                );
              }
            }
            assertMemStateFallbackAllowed("Profile report action");
            if (!(memRep && allowMemStateFallback())) {
              throw new Error("Profile report action could not be saved. Please try again.");
            }
          }
        }
        if (memRep && (reportPersisted || allowMemStateFallback())) {
          memRep.status = nextStatus;
        }

        await appendAuditLog({
          action:
            data.resolution === "takedown"
              ? "profile_takedown"
              : data.resolution === "reinstate"
                ? "profile_reinstated"
                : "report_dismissed",
          actor: adminEmail,
          target: rep.username,
          details:
            data.resolution === "takedown"
              ? `Moderation takedown on @${rep.username}. ${data.reason ? `Reason: ${data.reason}` : ""}`
              : data.resolution === "reinstate"
                ? `Reinstated profile @${rep.username} to public visibility.`
                : `Dismissed report against @${rep.username}.`,
        });
      }
    } else if (data.action === "session_revoke") {
      const s = memState.adminSessions.find((sess) => sess.id === data.sessionId);
      if (!s) {
        throw new Error("Admin session not found.");
      }
      if (s.isCurrent) {
        throw new Error("Cannot revoke your current active administrator session.");
      }
      const nextSessions = memState.adminSessions.filter((sess) => sess.id !== data.sessionId);
      await persistPlatformSettingsPatch({
        admin_sessions: nextSessions as unknown as Json,
      });
      memState.adminSessions = nextSessions;
      await appendAuditLog({
        action: "admin_session_revoked",
        actor: adminEmail,
        target: data.sessionId,
        details: `Revoked admin session #${data.sessionId}.`,
      });
    } else if (data.action === "reset_analytics") {
      if (data.confirmation !== "RESET") {
        throw new Error("Confirmation mismatch. Type RESET exactly to confirm.");
      }
      // DB first, and check the returned error (Supabase does not throw):
      // never audit "wiped" for a delete that did not happen.
      const { error: deleteErr } = await supabaseAdmin
        .from("block_events")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (deleteErr) {
        assertMemStateFallbackAllowed("Analytics reset");
        if (!isMissingTableError(deleteErr)) {
          throw new Error("Analytics reset could not be completed. Please try again.");
        }
      }
      const { resetServerEvents } = await import("./public.functions");
      resetServerEvents();
      await appendAuditLog({
        action: "analytics_reset",
        actor: adminEmail,
        target: "telemetry",
        details:
          "Wiped creator event telemetry. All user accounts, profiles, and plans preserved intact.",
      });
    } else if (data.action === "subscription") {
      const { data: targetSub, error: targetError } = await supabaseAdmin
        .from("subscriptions")
        .select("user_id, plan")
        .eq("id", data.subscriptionId)
        .maybeSingle();
      if (targetError) {
        throw new Error("Could not update subscription status. Please try again.");
      }
      if (!targetSub) throw new Error("Subscription not found.");

      const { data: subRows, error } = await supabaseAdmin
        .from("subscriptions")
        .update({ status: data.status, updated_at: new Date().toISOString() })
        .eq("id", data.subscriptionId)
        .select("id");
      if (error || !subRows?.length) {
        throw new Error("Could not update subscription status. Please try again.");
      }

      // Profile-plan sync failures must surface, not silently diverge
      // profiles.plan from the subscription behind a success + audit log.
      const syncProfilePlan = async (plan: string) => {
        const { data: profileRows, error: profileError } = await supabaseAdmin
          .from("profiles")
          .update({ plan, updated_at: new Date().toISOString() })
          .eq("user_id", targetSub.user_id)
          .select("id");
        if (profileError || !profileRows?.length) {
          throw new Error(
            "Subscription updated, but the profile plan could not be synced. Please retry.",
          );
        }
      };
      if (data.status === "active") {
        await syncProfilePlan(targetSub.plan);
      } else if (data.status === "cancelled" || data.status === "expired") {
        const { data: remaining, error: remainingError } = await supabaseAdmin
          .from("subscriptions")
          .select("plan")
          .eq("user_id", targetSub.user_id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1);
        if (remainingError || !remaining) {
          throw new Error(
            "Subscription updated, but the profile plan could not be synced. Please retry.",
          );
        }
        await syncProfilePlan(remaining[0]?.plan || "free");
      }

      await appendAuditLog({
        action: "subscription_update",
        actor: adminEmail,
        target: data.subscriptionId,
        details: `Set subscription status to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "profile") {
      const { data: profileRows, error } = await supabaseAdmin
        .from("profiles")
        .update({ active: data.active })
        .eq("id", data.profileId)
        .select("id");
      if (error || !profileRows?.length) {
        throw new Error("Could not change profile status. Please try again.");
      }

      await appendAuditLog({
        action: "profile_visibility",
        actor: adminEmail,
        target: data.profileId,
        details: `Profile public status set to ${data.active ? "Active" : "Deactivated"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "suspend") {
      const { data: target, error: targetError } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", data.userId)
        .maybeSingle();
      // An unreadable role row must not bypass the owner check or demote
      // the target to "user" via the upsert below.
      if (targetError) throw new Error("Could not change account status. Please try again.");
      if (target?.role === "admin") {
        throw new Error("The owner account cannot be suspended.");
      }
      const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
        ban_duration: data.suspended ? "876000h" : "none",
      });
      if (banError) throw new Error("Could not change account status. Please try again.");
      const { data: roleRows, error } = await supabaseAdmin
        .from("user_roles")
        .upsert(
          { user_id: data.userId, role: target?.role ?? "user", suspended: data.suspended },
          { onConflict: "user_id" },
        )
        .select("id");
      if (error || !roleRows?.length) {
        const { error: rollbackError } = await supabaseAdmin.auth.admin.updateUserById(
          data.userId,
          {
            ban_duration: data.suspended ? "none" : "876000h",
          },
        );
        if (rollbackError) {
          throw new Error(
            "Account status was partially changed and could not be rolled back. Please check the account.",
          );
        }
        throw new Error("Could not change account status. Please try again.");
      }

      await appendAuditLog({
        action: data.suspended ? "user_suspended" : "user_restored",
        actor: adminEmail,
        target: data.userId,
        details: `Account ${data.suspended ? "suspended" : "reinstated"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "plan_features") {
      const current = memState.planConfig[data.plan];
      const newPrice =
        data.priceMonthly !== undefined
          ? data.priceMonthly
          : (current?.priceMonthly ??
            (data.plan === "business" ? 299 : data.plan === "pro" ? 149 : 0));

      const nextPlanConfig = {
        ...memState.planConfig,
        [data.plan]: {
          name: data.plan,
          priceMonthly: newPrice,
          perks: data.perks,
          limitPages: data.limitPages,
          note: data.note,
          updatedAt: new Date().toISOString(),
        },
      };
      await persistPlatformSettingsPatch({
        plan_config: nextPlanConfig as unknown as Json,
      });
      memState.planConfig = nextPlanConfig;

      await appendAuditLog({
        action: "plan_features_update",
        actor: adminEmail,
        target: data.plan,
        details: `Updated ${data.plan} tier: ₹${newPrice}/mo, ${data.perks.length} features, max ${data.limitPages} pages.`,
      });
    } else if (data.action === "platform_settings") {
      const nextSettings: PlatformSettings = {
        maintenanceMode:
          data.maintenanceMode !== undefined
            ? data.maintenanceMode
            : memState.platformSettings.maintenanceMode,
        signupsAllowed:
          data.signupsAllowed !== undefined
            ? data.signupsAllowed
            : memState.platformSettings.signupsAllowed,
        announcementBanner: data.announcementBanner
          ? { ...data.announcementBanner }
          : { ...memState.platformSettings.announcementBanner },
      };

      await persistPlatformSettingsPatch({
        maintenance_mode: nextSettings.maintenanceMode,
        signups_allowed: nextSettings.signupsAllowed,
        announcement_banner: nextSettings.announcementBanner as unknown as Json,
      });
      memState.platformSettings = nextSettings;

      await appendAuditLog({
        action: "platform_settings_update",
        actor: adminEmail,
        target: "platform",
        details: `Settings updated: Maintenance=${nextSettings.maintenanceMode}, Signups=${nextSettings.signupsAllowed}, Banner=${nextSettings.announcementBanner.active ? "Active" : "Off"}`,
      });
    }
    return { ok: true };
  });

// Profile reports are submitted only through the rate-limited
// submitProfileReportFn in public.functions.ts. Do not re-add an
// unauthenticated, unbounded duplicate here; this re-export is the
// same function, not a second implementation or endpoint.
export { submitProfileReportFn } from "./public.functions";

export const createSupportTicketFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { subject: string; message: string }) => {
    const subject = String(d.subject || "").trim();
    const message = String(d.message || "").trim();
    if (!subject) throw new Error("Subject is required");
    if (!message) throw new Error("Message cannot be empty");
    return { subject, message };
  })
  .handler(async ({ data, context }) => {
    const userEmail =
      typeof context.claims?.email === "string" && context.claims.email
        ? context.claims.email
        : "creator@qrslice.com";
    const nowIso = new Date().toISOString();
    const ticket: SupportMessageItem = {
      id: makeId("ticket"),
      userId: context.userId,
      userEmail,
      subject: data.subject,
      message: data.message,
      status: "open",
      replies: [],
      createdAt: nowIso,
    };
    const { hasSupabaseAdminConfig, supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    if (!hasSupabaseAdminConfig()) {
      assertMemStateFallbackAllowed("Support ticket");
    } else {
      const { data: insertedRows, error: insertErr } = await supabaseAdmin
        .from("support_messages")
        .insert({
          id: ticket.id,
          user_id: context.userId,
          user_email: userEmail,
          category: "support",
          subject: data.subject,
          message: data.message,
          status: "open",
          replies: [],
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select("id");
      if (insertErr || !insertedRows?.length) {
        assertMemStateFallbackAllowed("Support ticket");
      }
    }
    // Reached only after a persisted insert or the explicit dev fallback.
    memState.supportMessages.unshift(ticket);
    if (memState.supportMessages.length > MAX_MEMORY_ITEMS) {
      memState.supportMessages.length = MAX_MEMORY_ITEMS;
    }

    await appendAuditLog({
      action: "support_ticket_created",
      actor: userEmail,
      target: ticket.id,
      details: `New support ticket opened: "${data.subject}".`,
    });
    return { ok: true, ticketId: ticket.id };
  });

export const getMySupportTicketsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { hasSupabaseAdminConfig, supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    if (!hasSupabaseAdminConfig()) {
      assertMemStateFallbackAllowed("Support tickets");
    } else {
      const { data, error } = await supabaseAdmin
        .from("support_messages")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (!error && data) {
        return data.map(mapSupportRow);
      }
      assertMemStateFallbackAllowed("Support tickets");
    }
    return memState.supportMessages
      .filter((m) => m.userId === context.userId)
      .map((m) => ({ ...m, replies: [...m.replies] }));
  });

// ============================================================================
// Moderator Command Center Functions
// ============================================================================

const MODERATOR_ALLOWED_ACTIONS = new Set<string>([
  "report_action",
  "toggle_profile_active",
  "toggle_product_status",
  "moderator_note",
  "takedown_and_resolve",
]);

export const getModeratorData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const access = await resolveCallerAccess(context);
    if (access.suspended || (!access.admin && !access.moderator)) {
      throw new Error("Forbidden: Moderator access required.");
    }
    requireAal2(context);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Bounded result sets: moderators get the most recent slice, never the
    // whole tables. Full exports belong to the admin functions.
    const MODERATOR_ROW_LIMIT = 200;
    const [profilesRes, productsRes, reports, settingsRow, allAuditLogs] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select(
          "id, user_id, username, display_name, bio, theme, plan, active, created_at, updated_at",
        )
        .order("created_at", { ascending: false })
        .limit(MODERATOR_ROW_LIMIT),
      supabaseAdmin
        .from("products")
        .select(
          "id, profile_id, title, slug, price_inr, status, summary, created_at, profile:profiles(username)",
        )
        .order("created_at", { ascending: false })
        .limit(MODERATOR_ROW_LIMIT),
      readProfileReports(),
      readPlatformSettingsRow(),
      readAuditLogs(50),
    ]);

    if (
      !allowMemStateFallback() &&
      (profilesRes.error || productsRes.error || !profilesRes.data || !productsRes.data)
    ) {
      throw new Error("Could not load moderator data. Please try again.");
    }

    const spamHandleRegex = /(\d{4,}|crypto|free|cash|bot|casino)/i;
    const profiles = profilesRes.data ?? [];
    const flaggedSuspicious = profiles.filter((p) => spamHandleRegex.test(p.username));

    const heuristics = [
      {
        id: "h_suspicious_pattern",
        name: "Suspicious handle keyword pattern",
        description: "Flags creator usernames matching automated bot/crypto/phishing keywords.",
        flaggedCount: flaggedSuspicious.length,
        flaggedProfiles: flaggedSuspicious.map((p) => ({
          id: p.id,
          username: p.username,
          reason: "Pattern match on handle",
        })),
      },
    ];

    const moderationLogs = allAuditLogs.filter(
      (l) =>
        l.action.includes("report") ||
        l.action.includes("takedown") ||
        l.action.includes("moder") ||
        l.action.includes("product") ||
        l.action.includes("profile_"),
    );

    const allUserNotes =
      settingsRow?.user_notes &&
      typeof settingsRow.user_notes === "object" &&
      !Array.isArray(settingsRow.user_notes)
        ? (settingsRow.user_notes as unknown as Record<string, AdminUserNote>)
        : settingsRow
          ? {}
          : memState.userNotes;
    // Notes only for users in the returned profile slice, not every note
    // ever written.
    const returnedUserIds = new Set(profiles.map((p) => p.user_id));
    const activeUserNotes = Object.fromEntries(
      Object.entries(allUserNotes).filter(([userId]) => returnedUserIds.has(userId)),
    );

    return {
      isAdmin: access.admin,
      reports: reports.slice(0, MODERATOR_ROW_LIMIT),
      profiles,
      products: (productsRes.data ?? []).map((p) => ({
        ...p,
        profileUsername: (p.profile as { username: string } | null)?.username || "unknown",
      })),
      heuristics,
      auditLogs: moderationLogs,
      userNotes: activeUserNotes,
      moderatorEmail:
        typeof context.claims?.email === "string" && context.claims.email
          ? context.claims.email
          : "staff-moderator@qrslice.com",
    };
  });

const moderatorActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("report_action"),
    reportId: z.string(),
    resolution: z.enum(["resolved", "dismissed"]),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal("toggle_profile_active"),
    profileId: z.string().uuid(),
    active: z.boolean(),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("toggle_product_status"),
    productId: z.string().uuid(),
    status: z.enum(["published", "disabled"]),
    reason: z.string().optional(),
  }),
  z.object({
    action: z.literal("moderator_note"),
    userId: z.string().uuid(),
    note: z.string(),
    flag: z.enum(["standard", "vip", "suspicious", "partner"]).optional(),
  }),
  z.object({
    action: z.literal("takedown_and_resolve"),
    reportId: z.string(),
    profileId: z.string().uuid(),
    reason: z.string(),
  }),
]);

export const moderatorAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(moderatorActionSchema)
  .handler(async ({ data, context }) => {
    const access = await resolveCallerAccess(context);
    if (access.suspended || (!access.admin && !access.moderator)) {
      throw new Error("Forbidden: Moderator access required.");
    }
    requireAal2(context);

    if (!MODERATOR_ALLOWED_ACTIONS.has(data.action)) {
      throw new Error("Forbidden: Action not permitted for moderator role.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const modEmail =
      typeof context.claims?.email === "string" && context.claims.email
        ? context.claims.email
        : "staff-moderator@qrslice.com";

    // A moderator (non-admin) must never act on an admin's account, profile
    // or products. Every lookup fails closed: a missing row or a query
    // error blocks the action instead of silently allowing it.
    const assertModeratorTargetUserNotAdmin = async (targetUserId: string) => {
      if (access.admin) return;
      const { data: targetRole, error } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", targetUserId)
        .maybeSingle();
      if (error) {
        throw new Error("Forbidden: Unable to verify the target account.");
      }
      if (targetRole?.role === "admin") {
        throw new Error("Forbidden: Moderators cannot act on admin accounts.");
      }
    };

    const assertModeratorTargetNotAdmin = async (profileId: string) => {
      if (access.admin) return;
      const { data: targetProfile, error } = await supabaseAdmin
        .from("profiles")
        .select("user_id")
        .eq("id", profileId)
        .maybeSingle();
      if (error || !targetProfile?.user_id) {
        throw new Error("Forbidden: Unable to verify the target profile.");
      }
      await assertModeratorTargetUserNotAdmin(targetProfile.user_id);
    };

    const assertModeratorProductTargetNotAdmin = async (productId: string) => {
      if (access.admin) return;
      const { data: product, error } = await supabaseAdmin
        .from("products")
        .select("profile_id")
        .eq("id", productId)
        .maybeSingle();
      if (error || !product?.profile_id) {
        throw new Error("Forbidden: Unable to verify the target product.");
      }
      await assertModeratorTargetNotAdmin(product.profile_id);
    };

    if (data.action === "report_action") {
      let repTarget = data.reportId;
      const { data: dbRep, error: fetchErr } = await supabaseAdmin
        .from("profile_reports")
        .select("username, status")
        .eq("id", data.reportId)
        .maybeSingle();
      if (fetchErr) {
        assertMemStateFallbackAllowed("Profile report action");
      }
      if (dbRep?.username) repTarget = `@${dbRep.username}`;
      let updatedRows: Array<{ id: string }> | null = null;
      if (dbRep) {
        const result = await supabaseAdmin
          .from("profile_reports")
          .update({ status: data.resolution, updated_at: new Date().toISOString() })
          .eq("id", data.reportId)
          .eq("status", dbRep.status)
          .select("id");
        updatedRows = result.data;
        if (result.error || !updatedRows?.length) {
          assertMemStateFallbackAllowed("Profile report action");
        }
      }
      const rep = memState.profileReports.find((r) => r.id === data.reportId);
      if (updatedRows?.length) {
        if (rep) rep.status = data.resolution;
      } else if (rep && allowMemStateFallback()) {
        rep.status = data.resolution;
        repTarget = `@${rep.username}`;
      } else if (dbRep) {
        throw new Error("Profile report action could not be saved. Please try again.");
      } else {
        throw new Error("Profile report not found.");
      }
      await appendAuditLog({
        action: `report_${data.resolution}`,
        actor: modEmail,
        target: repTarget,
        details: `Report marked as ${data.resolution}. ${data.note ? `Note: ${data.note}` : ""}`,
      });
    } else if (data.action === "toggle_profile_active") {
      await assertModeratorTargetNotAdmin(data.profileId);
      const { data: profileRows, error } = await supabaseAdmin
        .from("profiles")
        .update({ active: data.active })
        .eq("id", data.profileId)
        .select("id");
      if (error || !profileRows?.length) throw new Error("Could not update profile status.");

      await appendAuditLog({
        action: data.active ? "profile_reactivated" : "profile_deactivated",
        actor: modEmail,
        target: data.profileId,
        details: `Profile visibility set to ${data.active ? "Active" : "Inactive"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "toggle_product_status") {
      await assertModeratorProductTargetNotAdmin(data.productId);
      const { data: productRows, error } = await supabaseAdmin
        .from("products")
        .update({ status: data.status })
        .eq("id", data.productId)
        .select("id");
      if (error || !productRows?.length) throw new Error("Could not update product status.");

      await appendAuditLog({
        action: `product_${data.status}`,
        actor: modEmail,
        target: data.productId,
        details: `Product status changed to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "moderator_note") {
      await assertModeratorTargetUserNotAdmin(data.userId);
      await readPlatformSettingsRow();
      const nextUserNotes = {
        ...memState.userNotes,
        [data.userId]: {
          note: data.note,
          flag: data.flag || "standard",
          updatedAt: new Date().toISOString(),
        },
      };
      await persistPlatformSettingsPatch({
        user_notes: nextUserNotes as unknown as Json,
      });
      memState.userNotes = nextUserNotes;
      await appendAuditLog({
        action: "moderator_note_update",
        actor: modEmail,
        target: data.userId,
        details: `Moderator note updated (flag: ${data.flag || "standard"}): "${data.note}"`,
      });
    } else if (data.action === "takedown_and_resolve") {
      await assertModeratorTargetNotAdmin(data.profileId);
      const rep = memState.profileReports.find((r) => r.id === data.reportId);
      const { data: dbRep, error: fetchErr } = await supabaseAdmin
        .from("profile_reports")
        .select("status, profile_id")
        .eq("id", data.reportId)
        .maybeSingle();
      if (fetchErr) {
        assertMemStateFallbackAllowed("Profile report action");
      }
      if (!dbRep && !(rep && allowMemStateFallback())) {
        throw new Error("Profile report not found.");
      }
      if (dbRep && dbRep.profile_id !== data.profileId) {
        throw new Error("Profile report does not match the profile.");
      }
      const { data: priorProfile, error: priorProfileError } = await supabaseAdmin
        .from("profiles")
        .select("active")
        .eq("id", data.profileId)
        .maybeSingle();
      if (priorProfileError || !priorProfile) {
        assertMemStateFallbackAllowed("Profile report action");
        if (!allowMemStateFallback()) throw new Error("Could not take down profile.");
      }

      const { data: profileRows, error } = await supabaseAdmin
        .from("profiles")
        .update({ active: false })
        .eq("id", data.profileId)
        .select("id");
      if (error || !profileRows?.length) {
        assertMemStateFallbackAllowed("Profile report action");
        if (!(rep && allowMemStateFallback())) {
          throw new Error("Could not take down profile.");
        }
      }

      let updatedRows: Array<{ id: string }> | null = null;
      if (dbRep) {
        const result = await supabaseAdmin
          .from("profile_reports")
          .update({ status: "resolved", updated_at: new Date().toISOString() })
          .eq("id", data.reportId)
          .eq("status", dbRep.status)
          .select("id");
        updatedRows = result.data;
        if (result.error || !updatedRows?.length) {
          if (profileRows?.length && priorProfile && !allowMemStateFallback()) {
            // Compensate so profile and report do not silently diverge.
            const { data: revertRows, error: revertErr } = await supabaseAdmin
              .from("profiles")
              .update({ active: priorProfile.active })
              .eq("id", data.profileId)
              .select("id");
            if (revertErr || !revertRows?.length) {
              throw new Error(
                "Profile takedown was partially applied and could not be rolled back. Please check the profile and report.",
              );
            }
          }
          assertMemStateFallbackAllowed("Profile report action");
        }
      }
      if (updatedRows?.length) {
        if (rep) rep.status = "resolved";
      } else if (rep && allowMemStateFallback()) {
        rep.status = "resolved";
      } else if (dbRep) {
        throw new Error("Profile report action could not be saved. Please try again.");
      } else {
        throw new Error("Profile report not found.");
      }
      await appendAuditLog({
        action: "profile_takedown",
        actor: modEmail,
        target: data.profileId,
        details: `Profile taken down and report resolved. Reason: ${data.reason}`,
      });
    }

    return { ok: true };
  });
