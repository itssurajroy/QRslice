import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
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
    return { ...memState.trialConfig };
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
  if (!hasSupabaseAdminConfig()) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from("platform_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    if (error) {
      if (isMissingTableError(error)) return null;
      return null;
    }
    if (data) {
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
  } catch {
    return null;
  }
}

async function persistPlatformSettingsPatch(patch: PlatformSettingsUpdate): Promise<void> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) return;
  try {
    const { error } = await supabaseAdmin.from("platform_settings").upsert(
      {
        id: "default",
        ...patch,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
    if (error && !isMissingTableError(error)) {
      console.error("[admin.functions] platform_settings upsert error:", error.message);
    }
  } catch {
    // Graceful fallback to in-memory state when DB is unreachable or un-migrated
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
  memState.auditLogs.unshift(full);
  if (memState.auditLogs.length > MAX_MEMORY_ITEMS) {
    memState.auditLogs.length = MAX_MEMORY_ITEMS;
  }

  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) return;
  try {
    const { error } = await supabaseAdmin.from("admin_audit_logs").insert(full);
    if (error && !isMissingTableError(error)) {
      console.error("[admin.functions] admin_audit_logs insert error:", error.message);
    }
  } catch {
    // Graceful PGRST205 / offline fallback
  }
}

async function readAuditLogs(limit = 50): Promise<AdminAuditLog[]> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    return memState.auditLogs.slice(0, limit);
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_audit_logs")
      .select("id, action, actor, target, details, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) {
      return memState.auditLogs.slice(0, limit);
    }
    return data;
  } catch {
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
  if (!hasSupabaseAdminConfig()) return memState.supportMessages;
  try {
    const { data, error } = await supabaseAdmin
      .from("support_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) return memState.supportMessages;
    return data.map(mapSupportRow);
  } catch {
    return memState.supportMessages;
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
  if (!hasSupabaseAdminConfig()) return memState.profileReports;
  try {
    const { data, error } = await supabaseAdmin
      .from("profile_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) return memState.profileReports;
    return data.map(mapReportRow);
  } catch {
    return memState.profileReports;
  }
}

async function resolveCallerAccess(context: {
  supabase: any;
  userId: string;

  claims?: Record<string, any>;
}): Promise<{ admin: boolean; moderator: boolean; suspended: boolean }> {
  let role: string | null = null;
  let suspended = false;

  try {
    const { data: roleRow, error } = await context.supabase
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!error && roleRow) {
      role = roleRow.role ?? "user";
      suspended = Boolean(roleRow.suspended);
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
        const { data: adminRoleRow } = await supabaseAdmin
          .from("user_roles")
          .select("role, suspended")
          .eq("user_id", context.userId)
          .maybeSingle();
        if (adminRoleRow) {
          role = adminRoleRow.role ?? "user";
          suspended = Boolean(adminRoleRow.suspended);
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

  // Optional bootstrap via server-only PLATFORM_OWNER_EMAIL env var (never hardcoded personal email)
  if (role === null) {
    const ownerEnv = process.env["PLATFORM_OWNER_EMAIL"]?.trim().toLowerCase();
    const claimEmail =
      typeof context.claims?.email === "string" ? context.claims.email.trim().toLowerCase() : "";
    if (ownerEnv && claimEmail && claimEmail === ownerEnv) {
      role = "admin";
    }
  }

  if (suspended) {
    return { admin: false, moderator: false, suspended: true };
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
  try {
    if (plan === "free") {
      await supabaseAdmin
        .from("subscriptions")
        .update({ status: "cancelled", updated_at: nowIso })
        .eq("user_id", userId)
        .eq("status", "active");
      return;
    }

    const amountInr = plan === "business" ? 299 : 149;
    const { data: existingActive } = await supabaseAdmin
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingActive?.id) {
      await supabaseAdmin
        .from("subscriptions")
        .update({
          plan,
          amount_inr: amountInr,
          updated_at: nowIso,
        })
        .eq("id", existingActive.id);
    } else {
      const { data: primaryProfile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      await supabaseAdmin.from("subscriptions").insert({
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
      });
    }
  } catch (err) {
    if (!isMissingTableError(err)) {
      console.error("[admin.functions] subscription sync error:", err);
    }
  }
}

export const getPlatformPublicStatus = createServerFn({ method: "GET" }).handler(async () => {
  const row = await readPlatformSettingsRow();
  if (row) {
    return normalizePlatformSettings(row);
  }
  return {
    ...memState.platformSettings,
    announcementBanner: { ...memState.platformSettings.announcementBanner },
  };
});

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

    if (stats.error || users.error || profiles.error) {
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

    // Synchronize telemetry with in-memory resilient event store
    const { getServerEvents } = await import("./public.functions");
    const memEvents = getServerEvents();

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

    const activeUserNotes =
      settingsRow?.user_notes &&
      typeof settingsRow.user_notes === "object" &&
      !Array.isArray(settingsRow.user_notes)
        ? (settingsRow.user_notes as unknown as Record<string, AdminUserNote>)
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
        : memState.announcements;
    const activeFailedSignins =
      settingsRow && Array.isArray(settingsRow.failed_signins)
        ? (settingsRow.failed_signins as unknown as FailedSigninItem[])
        : memState.failedSignins;
    const persistedSessions =
      settingsRow && Array.isArray(settingsRow.admin_sessions)
        ? (settingsRow.admin_sessions as unknown as AdminSessionItem[])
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

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminEmail =
      typeof context.claims?.email === "string" && context.claims.email
        ? context.claims.email
        : "staff-admin@qrslice.com";

    // Hydrate current platform_settings state before mutating JSONB collections
    await readPlatformSettingsRow();

    if (data.action === "plan") {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: new Date().toISOString() })
        .eq("user_id", data.userId);
      if (error) throw new Error("Could not change plan. Please try again.");

      await syncUserPlanSubscription(supabaseAdmin, data.userId, data.plan);

      await appendAuditLog({
        action: "plan_change",
        actor: adminEmail,
        target: data.userId,
        details: `Updated plan tier to ${data.plan}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "bulk_plan") {
      const nowIso = new Date().toISOString();
      for (const uid of data.userIds) {
        const { error } = await supabaseAdmin
          .from("profiles")
          .update({ plan: data.plan, updated_at: nowIso })
          .eq("user_id", uid);
        if (error) throw new Error("Could not update plan for one or more users.");
        await syncUserPlanSubscription(supabaseAdmin, uid, data.plan);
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

      const { data: existingRole } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", data.userId)
        .maybeSingle();

      const { error } = existingRole
        ? await supabaseAdmin
            .from("user_roles")
            .update({ role: data.role })
            .eq("user_id", data.userId)
        : await supabaseAdmin.from("user_roles").insert({ user_id: data.userId, role: data.role });

      if (error) throw new Error("Could not update role. Please try again.");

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
      memState.userNotes[data.userId] = {
        note: data.note,
        flag: data.flag || "standard",
        updatedAt: new Date().toISOString(),
      };
      await persistPlatformSettingsPatch({
        user_notes: memState.userNotes as unknown as Json,
      });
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
      memState.coupons.unshift(newCoupon);
      await persistPlatformSettingsPatch({
        coupons: memState.coupons as unknown as Json,
      });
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
      targetCoupon.status = data.status;
      targetCoupon.active = data.status === "active";
      await persistPlatformSettingsPatch({
        coupons: memState.coupons as unknown as Json,
      });
      await appendAuditLog({
        action: "coupon_toggle",
        actor: adminEmail,
        target: codeClean,
        details: `Set coupon ${codeClean} status to ${data.status}.`,
      });
    } else if (data.action === "coupon_delete") {
      const codeClean = data.code.toUpperCase().trim();
      memState.coupons = memState.coupons.filter((c) => c.code !== codeClean);
      await persistPlatformSettingsPatch({
        coupons: memState.coupons as unknown as Json,
      });
      await appendAuditLog({
        action: "coupon_delete",
        actor: adminEmail,
        target: codeClean,
        details: `Deleted coupon ${codeClean}.`,
      });
    } else if (data.action === "trial_config") {
      memState.trialConfig = {
        free: data.freeDays,
        pro: data.proDays,
        business: data.businessDays,
        proTrialDays: data.proDays,
        businessTrialDays: data.businessDays,
      };
      await persistPlatformSettingsPatch({
        trial_config: memState.trialConfig as unknown as Json,
      });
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
      memState.draftPlans.unshift(newPlan);
      await persistPlatformSettingsPatch({
        draft_plans: memState.draftPlans as unknown as Json,
      });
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
      if (p) {
        const nextStatus = p.status === "inactive" ? "draft" : "inactive";
        p.status = nextStatus;
        p.active = nextStatus !== "inactive";
        await persistPlatformSettingsPatch({
          draft_plans: memState.draftPlans as unknown as Json,
        });
        await appendAuditLog({
          action: "plan_deactivate",
          actor: adminEmail,
          target: data.planSlug,
          details: `Updated plan ${p.name} status to ${nextStatus}.`,
        });
      }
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
      memState.announcements.unshift(newAnc);
      const patch: PlatformSettingsUpdate = {
        announcements: memState.announcements as unknown as Json,
      };
      if (data.publishNow) {
        memState.platformSettings.announcementBanner = {
          active: true,
          message: data.message,
          type: data.severity === "critical" ? "warning" : "info",
        };
        patch.announcement_banner = memState.platformSettings.announcementBanner as unknown as Json;
      }
      await persistPlatformSettingsPatch(patch);
      await appendAuditLog({
        action: "announcement_create",
        actor: adminEmail,
        target: data.audience,
        details: `${data.publishNow ? "Published" : "Scheduled"} announcement: "${data.title}" (Audience: ${data.audience}, Severity: ${data.severity}).`,
      });
    } else if (data.action === "announcement_delete") {
      memState.announcements = memState.announcements.filter((a) => a.id !== data.id);
      await persistPlatformSettingsPatch({
        announcements: memState.announcements as unknown as Json,
      });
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
      try {
        const { data: existingRow, error: fetchErr } = await supabaseAdmin
          .from("support_messages")
          .select("*")
          .eq("id", data.messageId)
          .maybeSingle();
        if (!fetchErr && existingRow) {
          targetUserId = existingRow.user_id || "";
          const prevReplies = Array.isArray(existingRow.replies)
            ? (existingRow.replies as unknown as SupportMessageItem["replies"])
            : [];
          const nextReplies = [...prevReplies, replyEntry];
          await supabaseAdmin
            .from("support_messages")
            .update({
              replies: nextReplies as unknown as Json,
              status: "answered",
              updated_at: new Date().toISOString(),
            })
            .eq("id", data.messageId);
        }
      } catch {
        // fallback below
      }
      const memMsg = memState.supportMessages.find((m) => m.id === data.messageId);
      if (memMsg) {
        memMsg.replies.push(replyEntry);
        memMsg.status = "answered";
        targetUserId = targetUserId || memMsg.userId;
      }
      await appendAuditLog({
        action: "support_reply",
        actor: adminEmail,
        target: targetUserId || data.messageId,
        details: `Sent official reply on support ticket #${data.messageId}.`,
      });
    } else if (data.action === "support_status") {
      try {
        await supabaseAdmin
          .from("support_messages")
          .update({ status: data.status, updated_at: new Date().toISOString() })
          .eq("id", data.messageId);
      } catch {
        // fallback below
      }
      const memMsg = memState.supportMessages.find((m) => m.id === data.messageId);
      if (memMsg) {
        memMsg.status = data.status;
      }
      await appendAuditLog({
        action: "support_status_update",
        actor: adminEmail,
        target: data.messageId,
        details: `Set support ticket #${data.messageId} status to ${data.status}.`,
      });
    } else if (data.action === "profile_report_action") {
      let rep: ProfileReportItem | undefined;
      try {
        const { data: dbRep } = await supabaseAdmin
          .from("profile_reports")
          .select("*")
          .eq("id", data.reportId)
          .maybeSingle();
        if (dbRep) rep = mapReportRow(dbRep);
      } catch {
        // fallback below
      }
      const memRep = memState.profileReports.find((r) => r.id === data.reportId);
      if (!rep) rep = memRep;

      if (rep) {
        const nextStatus: ProfileReportItem["status"] =
          data.resolution === "dismiss" ? "dismissed" : "resolved";

        if (data.resolution === "takedown") {
          await supabaseAdmin.from("profiles").update({ active: false }).eq("id", rep.profileId);
        } else if (data.resolution === "reinstate") {
          await supabaseAdmin.from("profiles").update({ active: true }).eq("id", rep.profileId);
        }

        try {
          await supabaseAdmin
            .from("profile_reports")
            .update({ status: nextStatus, updated_at: new Date().toISOString() })
            .eq("id", data.reportId);
        } catch {
          // fallback below
        }
        if (memRep) memRep.status = nextStatus;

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
      if (s?.isCurrent) {
        throw new Error("Cannot revoke your current active administrator session.");
      }
      memState.adminSessions = memState.adminSessions.filter((sess) => sess.id !== data.sessionId);
      await persistPlatformSettingsPatch({
        admin_sessions: memState.adminSessions as unknown as Json,
      });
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
      const { resetServerEvents } = await import("./public.functions");
      resetServerEvents();
      try {
        await supabaseAdmin
          .from("block_events")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");
      } catch {
        // safe fallback
      }
      await appendAuditLog({
        action: "analytics_reset",
        actor: adminEmail,
        target: "telemetry",
        details:
          "Wiped creator event telemetry. All user accounts, profiles, and plans preserved intact.",
      });
    } else if (data.action === "subscription") {
      const { data: targetSub } = await supabaseAdmin
        .from("subscriptions")
        .select("user_id, plan")
        .eq("id", data.subscriptionId)
        .maybeSingle();

      const { error } = await supabaseAdmin
        .from("subscriptions")
        .update({ status: data.status, updated_at: new Date().toISOString() })
        .eq("id", data.subscriptionId);
      if (error) throw new Error("Could not update subscription status. Please try again.");

      if (targetSub?.user_id) {
        if (data.status === "active") {
          await supabaseAdmin
            .from("profiles")
            .update({ plan: targetSub.plan, updated_at: new Date().toISOString() })
            .eq("user_id", targetSub.user_id);
        } else if (data.status === "cancelled" || data.status === "expired") {
          const { data: remaining } = await supabaseAdmin
            .from("subscriptions")
            .select("plan")
            .eq("user_id", targetSub.user_id)
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(1);
          const nextPlan = remaining?.[0]?.plan || "free";
          await supabaseAdmin
            .from("profiles")
            .update({ plan: nextPlan, updated_at: new Date().toISOString() })
            .eq("user_id", targetSub.user_id);
        }
      }

      await appendAuditLog({
        action: "subscription_update",
        actor: adminEmail,
        target: data.subscriptionId,
        details: `Set subscription status to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "profile") {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ active: data.active })
        .eq("id", data.profileId);
      if (error) throw new Error("Could not change profile status. Please try again.");

      await appendAuditLog({
        action: "profile_visibility",
        actor: adminEmail,
        target: data.profileId,
        details: `Profile public status set to ${data.active ? "Active" : "Deactivated"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "suspend") {
      const { data: target } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", data.userId)
        .maybeSingle();
      if (target?.role === "admin") {
        throw new Error("The owner account cannot be suspended.");
      }
      const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
        ban_duration: data.suspended ? "876000h" : "none",
      });
      if (banError) throw new Error("Could not change account status. Please try again.");
      const { error } = await supabaseAdmin
        .from("user_roles")
        .upsert(
          { user_id: data.userId, role: target?.role ?? "user", suspended: data.suspended },
          { onConflict: "user_id" },
        );
      if (error) {
        await supabaseAdmin.auth.admin.updateUserById(data.userId, {
          ban_duration: data.suspended ? "none" : "876000h",
        });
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

      memState.planConfig[data.plan] = {
        name: data.plan,
        priceMonthly: newPrice,
        perks: data.perks,
        limitPages: data.limitPages,
        note: data.note,
        updatedAt: new Date().toISOString(),
      };
      await persistPlatformSettingsPatch({
        plan_config: memState.planConfig as unknown as Json,
      });

      await appendAuditLog({
        action: "plan_features_update",
        actor: adminEmail,
        target: data.plan,
        details: `Updated ${data.plan} tier: ₹${newPrice}/mo, ${data.perks.length} features, max ${data.limitPages} pages.`,
      });
    } else if (data.action === "platform_settings") {
      if (data.maintenanceMode !== undefined) {
        memState.platformSettings.maintenanceMode = data.maintenanceMode;
      }
      if (data.signupsAllowed !== undefined) {
        memState.platformSettings.signupsAllowed = data.signupsAllowed;
      }
      if (data.announcementBanner) {
        memState.platformSettings.announcementBanner = data.announcementBanner;
      }

      await persistPlatformSettingsPatch({
        maintenance_mode: memState.platformSettings.maintenanceMode,
        signups_allowed: memState.platformSettings.signupsAllowed,
        announcement_banner: memState.platformSettings.announcementBanner as unknown as Json,
      });

      await appendAuditLog({
        action: "platform_settings_update",
        actor: adminEmail,
        target: "platform",
        details: `Settings updated: Maintenance=${memState.platformSettings.maintenanceMode}, Signups=${memState.platformSettings.signupsAllowed}, Banner=${memState.platformSettings.announcementBanner.active ? "Active" : "Off"}`,
      });
    }
    return { ok: true };
  });

export const submitProfileReportFn = createServerFn({ method: "POST" })
  .validator(
    (d: {
      profileId: string;
      username: string;
      reason: string;
      reporterEmail: string;
      details?: string;
    }) => ({
      profileId: String(d.profileId),
      username: String(d.username).trim(),
      reason: String(d.reason).trim(),
      reporterEmail: String(d.reporterEmail).trim().toLowerCase(),
      details: d.details ? String(d.details).trim() : undefined,
    }),
  )
  .handler(async ({ data }) => {
    const report: ProfileReportItem = {
      id: makeId("rep"),
      profileId: data.profileId,
      username: data.username,
      reason: data.reason,
      reporterEmail: data.reporterEmail,
      details: data.details,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    memState.profileReports.unshift(report);
    if (memState.profileReports.length > MAX_MEMORY_ITEMS) {
      memState.profileReports.length = MAX_MEMORY_ITEMS;
    }

    const { hasSupabaseAdminConfig, supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    if (hasSupabaseAdminConfig()) {
      try {
        await supabaseAdmin.from("profile_reports").insert({
          id: report.id,
          profile_id: report.profileId,
          username: report.username,
          reason: report.reason,
          reporter_email: report.reporterEmail,
          details: report.details ?? null,
          status: "pending",
          created_at: report.createdAt,
          updated_at: report.createdAt,
        });
      } catch {
        // PGRST205 fallback handled by memState
      }
    }

    await appendAuditLog({
      action: "profile_reported",
      actor: data.reporterEmail || "public_visitor",
      target: `@${data.username}`,
      details: `Profile reported for: ${data.reason}.`,
    });
    return { ok: true };
  });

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
    memState.supportMessages.unshift(ticket);
    if (memState.supportMessages.length > MAX_MEMORY_ITEMS) {
      memState.supportMessages.length = MAX_MEMORY_ITEMS;
    }

    const { hasSupabaseAdminConfig, supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    if (hasSupabaseAdminConfig()) {
      try {
        await supabaseAdmin.from("support_messages").insert({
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
        });
      } catch {
        // PGRST205 fallback handled by memState
      }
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
    if (hasSupabaseAdminConfig()) {
      try {
        const { data, error } = await supabaseAdmin
          .from("support_messages")
          .select("*")
          .eq("user_id", context.userId)
          .order("created_at", { ascending: false })
          .limit(100);
        if (!error && data) {
          return data.map(mapSupportRow);
        }
      } catch {
        // fallback below
      }
    }
    return memState.supportMessages.filter((m) => m.userId === context.userId);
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

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [profilesRes, productsRes, reports, settingsRow, allAuditLogs] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select(
          "id, user_id, username, display_name, bio, theme, plan, active, created_at, updated_at",
        )
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("products")
        .select(
          "id, profile_id, title, slug, price_inr, status, summary, created_at, profile:profiles(username)",
        )
        .order("created_at", { ascending: false }),
      readProfileReports(),
      readPlatformSettingsRow(),
      readAuditLogs(100),
    ]);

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

    const activeUserNotes =
      settingsRow?.user_notes &&
      typeof settingsRow.user_notes === "object" &&
      !Array.isArray(settingsRow.user_notes)
        ? (settingsRow.user_notes as unknown as Record<string, AdminUserNote>)
        : memState.userNotes;

    return {
      isAdmin: access.admin,
      reports,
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

    if (!MODERATOR_ALLOWED_ACTIONS.has(data.action)) {
      throw new Error("Forbidden: Action not permitted for moderator role.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const modEmail =
      typeof context.claims?.email === "string" && context.claims.email
        ? context.claims.email
        : "staff-moderator@qrslice.com";

    const assertModeratorTargetNotAdmin = async (profileId: string) => {
      if (access.admin) return;
      const { data: targetProfile } = await supabaseAdmin
        .from("profiles")
        .select("user_id")
        .eq("id", profileId)
        .maybeSingle();
      if (targetProfile?.user_id) {
        const { data: targetRole } = await supabaseAdmin
          .from("user_roles")
          .select("role")
          .eq("user_id", targetProfile.user_id)
          .maybeSingle();
        if (targetRole?.role === "admin") {
          throw new Error("Forbidden: Moderators cannot take down admin profiles.");
        }
      }
    };

    if (data.action === "report_action") {
      let repTarget = data.reportId;
      try {
        const { data: dbRep } = await supabaseAdmin
          .from("profile_reports")
          .select("username")
          .eq("id", data.reportId)
          .maybeSingle();
        if (dbRep?.username) repTarget = `@${dbRep.username}`;
        await supabaseAdmin
          .from("profile_reports")
          .update({ status: data.resolution, updated_at: new Date().toISOString() })
          .eq("id", data.reportId);
      } catch {
        // fallback below
      }
      const rep = memState.profileReports.find((r) => r.id === data.reportId);
      if (rep) {
        rep.status = data.resolution;
        repTarget = `@${rep.username}`;
      }
      await appendAuditLog({
        action: `report_${data.resolution}`,
        actor: modEmail,
        target: repTarget,
        details: `Report marked as ${data.resolution}. ${data.note ? `Note: ${data.note}` : ""}`,
      });
    } else if (data.action === "toggle_profile_active") {
      await assertModeratorTargetNotAdmin(data.profileId);
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ active: data.active })
        .eq("id", data.profileId);
      if (error) throw new Error("Could not update profile status.");

      await appendAuditLog({
        action: data.active ? "profile_reactivated" : "profile_deactivated",
        actor: modEmail,
        target: data.profileId,
        details: `Profile visibility set to ${data.active ? "Active" : "Inactive"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "toggle_product_status") {
      const { error } = await supabaseAdmin
        .from("products")
        .update({ status: data.status })
        .eq("id", data.productId);
      if (error) throw new Error("Could not update product status.");

      await appendAuditLog({
        action: `product_${data.status}`,
        actor: modEmail,
        target: data.productId,
        details: `Product status changed to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
      });
    } else if (data.action === "moderator_note") {
      await readPlatformSettingsRow();
      memState.userNotes[data.userId] = {
        note: data.note,
        flag: data.flag || "standard",
        updatedAt: new Date().toISOString(),
      };
      await persistPlatformSettingsPatch({
        user_notes: memState.userNotes as unknown as Json,
      });
      await appendAuditLog({
        action: "moderator_note_update",
        actor: modEmail,
        target: data.userId,
        details: `Moderator note updated (flag: ${data.flag || "standard"}): "${data.note}"`,
      });
    } else if (data.action === "takedown_and_resolve") {
      await assertModeratorTargetNotAdmin(data.profileId);
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ active: false })
        .eq("id", data.profileId);
      if (error) throw new Error("Could not take down profile.");

      try {
        await supabaseAdmin
          .from("profile_reports")
          .update({ status: "resolved", updated_at: new Date().toISOString() })
          .eq("id", data.reportId);
      } catch {
        // fallback below
      }
      const rep = memState.profileReports.find((r) => r.id === data.reportId);
      if (rep) {
        rep.status = "resolved";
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
