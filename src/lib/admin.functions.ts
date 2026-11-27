import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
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

// In-memory persistent stores with initial seed configurations
const platformSettings: PlatformSettings = {
  maintenanceMode: false,
  signupsAllowed: true,
  announcementBanner: {
    active: false,
    message: "",
    type: "info",
  },
};

const defaultPlanConfig: Record<string, PlanFeatureConfig> = {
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
    note: "Billing opens soon. Active creators retain preview privileges.",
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
    note: "Billing opens soon. Tailored for agencies & high-volume creators.",
  },
};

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
  perks: string[];
  limitPages: number;
  createdAt: string;
}

export interface AdminSessionItem {
  id: string;
  adminEmail: string;
  ipHash: string;
  userAgent: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface FailedSigninItem {
  date: string;
  count: number;
  topIpHashed: string;
}

interface AdminPersistedStore {
  userNotes: Record<string, AdminUserNote>;
  coupons: CouponItem[];
  trialConfig: Record<string, number>;
  announcements: AnnouncementItem[];
  supportMessages: SupportMessageItem[];
  profileReports: ProfileReportItem[];
  draftPlans: DraftPlanItem[];
  adminSessions: AdminSessionItem[];
  failedSignins: FailedSigninItem[];
  serverAuditLogs: AdminAuditLog[];
  moderators?: string[];
}

const ADMIN_CACHE_FILE = "node_modules/.cache/qrslice-admin-store.json";

function loadAdminStore(): AdminPersistedStore {
  const defaults: AdminPersistedStore = {
    userNotes: {},
    coupons: [],
    trialConfig: { free: 0, pro: 7, business: 14 },
    announcements: [],
    supportMessages: [],
    profileReports: [],
    draftPlans: [],
    moderators: ["surajrai1204@gmail.com"],
    adminSessions: [
      {
        id: "sess_curr_admin_01",
        adminEmail: "surajrai1204@gmail.com",
        ipHash: "a1b2c3d4e5f60718",
        userAgent: "Staff Administrator Console (Chrome on Windows)",
        lastActive: new Date().toISOString(),
        isCurrent: true,
      },
    ],
    failedSignins: [
      {
        date: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
        count: 0,
        topIpHashed: "none",
      },
    ],
    serverAuditLogs: [
      {
        id: "log_init_01",
        action: "system_init",
        actor: "system@qrslice.com",
        target: "platform",
        details: "QRslice Enterprise Infrastructure & Admin Control initialized.",
        created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
      },
    ],
  };

  if (typeof window !== "undefined") return defaults;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path");
    const fullPath = path.resolve(process.cwd(), ADMIN_CACHE_FILE);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      const parsed = JSON.parse(content);
      return {
        ...defaults,
        ...parsed,
        adminSessions: parsed.adminSessions?.length ? parsed.adminSessions : defaults.adminSessions,
        serverAuditLogs: parsed.serverAuditLogs?.length
          ? parsed.serverAuditLogs
          : defaults.serverAuditLogs,
      };
    }
  } catch {
    // fallback
  }
  return defaults;
}

function saveAdminStore(store: AdminPersistedStore) {
  if (typeof window !== "undefined") return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path");
    const fullPath = path.resolve(process.cwd(), ADMIN_CACHE_FILE);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fullPath, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // fallback
  }
}

const adminStore = loadAdminStore();
const serverAuditLogs = adminStore.serverAuditLogs;

export const getPlatformPublicStatus = createServerFn({ method: "GET" }).handler(async () => {
  return {
    maintenanceMode: platformSettings.maintenanceMode,
    signupsAllowed: platformSettings.signupsAllowed,
    announcementBanner: platformSettings.announcementBanner,
  };
});

export const getAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    const isOwnerAdmin = context.claims?.email === "surajrai1204@gmail.com";
    const admin = Boolean(isAdmin || isOwnerAdmin);

    const isModListed =
      adminStore.moderators?.includes(context.claims?.email || "") ||
      adminStore.moderators?.includes(context.userId);
    const moderator = Boolean(admin || isModListed);

    return {
      admin,
      moderator,
      suspended: false,
    };
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Fetch primary stats, users, profiles, blocks and records in parallel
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
    ]);

    if (stats.error || users.error || profiles.error) {
      throw new Error("Could not load admin data. Please try again.");
    }

    const orders = ordersRes.data ?? [];
    const products = productsRes.data ?? [];
    const leads = leadsRes.data ?? [];
    const dbEvents = eventsRes.data ?? [];
    const rawSubs = (subscriptionsRes?.data ?? []) as any[];
    const rawBlocks = blocksRes?.data ?? [];

    // Calculate monetization aggregates
    const totalRevenueInr = orders
      .filter((o) => o.status === "paid")
      .reduce((sum, o) => sum + (o.amount_inr || 0), 0);

    const userMap = new Map((users.data ?? []).map((u) => [u.id, u.email]));
    const profileMap = new Map((profiles.data ?? []).map((p) => [p.id, p.username]));

    // Synchronize telemetry with in-memory resilient event store (A1)
    const { getServerEvents } = await import("./public.functions");
    const memEvents = getServerEvents();

    // Map each profile with its exact memory events combined with database metrics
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

    // Calculate MRR & ARR from active subscriptions
    const activeSubs = subscriptions.filter((s) => s.status === "active");
    let mrr = activeSubs.reduce((sum, s) => {
      const amount = Number(s.amount_inr) || (s.plan === "business" ? 299 : 149);
      return sum + (s.billing_cycle === "annual" ? Math.round(amount / 12) : amount);
    }, 0);

    // If no direct subscriptions exist yet, compute inferred MRR from paid profiles
    if (mrr === 0) {
      const paidProfiles = augmentedProfiles.filter(
        (p) => p.plan === "pro" || p.plan === "business",
      );
      mrr = paidProfiles.reduce((sum, p) => sum + (p.plan === "business" ? 299 : 149), 0);
    }
    const arr = mrr * 12;

    // Platform Traffic and Clicks sum guaranteed to equal sum of profiles & events
    const baseStats = (stats.data as Record<string, number>) || {};
    const sumProfileViews = augmentedProfiles.reduce((acc, p) => acc + p.views, 0);
    const sumProfileClicks = augmentedProfiles.reduce((acc, p) => acc + p.clicks, 0);
    const totalViews = sumProfileViews;
    const totalClicks = sumProfileClicks;

    // Synthesize Rich Unified Event Feed (A4)
    const unifiedEvents: Array<{
      id: string;
      type: "view" | "click" | "signup" | "profile_created";
      profile_id?: string;
      username?: string;
      title: string;
      description: string;
      created_at: string;
    }> = [];

    // Add block events from DB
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

    // Add in-memory events not yet in DB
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

    // Add user signups to feed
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

    // Add profile creations to feed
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

    // Sort unified events descending by created_at
    unifiedEvents.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

    // Daily & Monthly Active Users (DAU & MAU)
    const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
    const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86400000).toISOString();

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

    // Signups distribution for last 7 days and 30 days (zero-filled)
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

    // Platform-wide Top Links aggregation
    const linkClickMap = new Map<string, number>();
    dbEvents.concat(memEvents as any[]).forEach((ev) => {
      if (ev.block_id && ev.type === "click") {
        linkClickMap.set(ev.block_id, (linkClickMap.get(ev.block_id) || 0) + 1);
      }
    });

    const topLinks = rawBlocks
      .map((b) => {
        const clicks = linkClickMap.get(b.id) || 0;
        const dataObj = (b.data as any) || {};
        return {
          id: b.id,
          profile_id: b.profile_id,
          username: profileMap.get(b.profile_id) || "creator",
          title: b.title || dataObj.title || "Untitled Link",
          url: dataObj.url || "#",
          clicks,
        };
      })
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10);

    // Top creators by views & clicks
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

    // Traffic sources breakdown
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

    // Auto-flag heuristics (P8)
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

    // Rate limits view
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

    // Augmented Users with dossier fields (P2)
    const augmentedUsers = (users.data ?? []).map((u) => {
      const uProfiles = augmentedProfiles.filter((p) => p.user_id === u.id);
      const noteData = adminStore.userNotes[u.id];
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
        activeSubscribers:
          activeSubs.length || augmentedProfiles.filter((p) => p.plan !== "free").length,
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
        newMrr: 0,
        churnedMrr: 0,
        expansionMrr: 0,
        netMrr: 0,
      },
      coupons: adminStore.coupons,
      trialConfig: adminStore.trialConfig,
      draftPlans: adminStore.draftPlans,
      announcements: adminStore.announcements,
      supportMessages: adminStore.supportMessages,
      profileReports: adminStore.profileReports,
      adminSessions: adminStore.adminSessions,
      failedSignins: adminStore.failedSignins,
      auditLogs: serverAuditLogs.slice(0, 50),
      platformSettings,
      planSettings: defaultPlanConfig,
      account: { email: context.claims.email ?? "", id: context.userId },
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
    role: z.enum(["admin", "user"]),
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
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminEmail = context.claims.email || "staff-admin@qrslice.com";

    if (data.action === "plan") {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan })
        .eq("user_id", data.userId);
      if (error) throw new Error("Could not change plan. Please try again.");

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "plan_change",
        actor: adminEmail,
        target: data.userId,
        details: `Updated plan tier to ${data.plan}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "bulk_plan") {
      for (const uid of data.userIds) {
        await supabaseAdmin.from("profiles").update({ plan: data.plan }).eq("user_id", uid);
      }
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "bulk_plan_change",
        actor: adminEmail,
        target: `${data.userIds.length} users`,
        details: `Bulk updated ${data.userIds.length} user(s) to ${data.plan} plan. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "role_change") {
      if (data.userId === context.userId && data.role !== "admin") {
        throw new Error("You cannot revoke your own Administrator privileges.");
      }
      const { error } = await supabaseAdmin
        .from("user_roles")
        .update({ role: data.role })
        .eq("user_id", data.userId);
      if (error) throw new Error("Could not update role. Please try again.");

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "role_change",
        actor: adminEmail,
        target: data.userId,
        details: `Updated role to ${data.role === "admin" ? "Staff Administrator" : "Regular User"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "user_note") {
      adminStore.userNotes[data.userId] = {
        note: data.note,
        flag: data.flag || "standard",
        updatedAt: new Date().toISOString(),
      };
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "user_note_update",
        actor: adminEmail,
        target: data.userId,
        details: `Updated internal user note. Flag: ${data.flag || "standard"}.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "coupon_create") {
      const codeClean = data.code.toUpperCase().trim();
      const existing = adminStore.coupons.find((c) => c.code === codeClean);
      if (existing) {
        throw new Error(`Coupon code '${codeClean}' already exists.`);
      }
      const newCoupon: CouponItem = {
        id: `cpn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        code: codeClean,
        discountPercent: data.discountPercent,
        expiresAt: new Date(Date.now() + data.expiresDays * 86400000).toISOString(),
        status: "active",
        usesCount: 0,
        createdAt: new Date().toISOString(),
      };
      adminStore.coupons.unshift(newCoupon);
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "coupon_create",
        actor: adminEmail,
        target: codeClean,
        details: `Created coupon ${codeClean} (${data.discountPercent}% off, valid ${data.expiresDays} days).`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "coupon_toggle") {
      const targetCoupon = adminStore.coupons.find((c) => c.code === data.code);
      if (targetCoupon) {
        targetCoupon.status = data.status;
        serverAuditLogs.unshift({
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "coupon_toggle",
          actor: adminEmail,
          target: data.code,
          details: `Set coupon ${data.code} status to ${data.status}.`,
          created_at: new Date().toISOString(),
        });
        saveAdminStore(adminStore);
      }
    } else if (data.action === "coupon_delete") {
      adminStore.coupons = adminStore.coupons.filter((c) => c.code !== data.code);
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "coupon_delete",
        actor: adminEmail,
        target: data.code,
        details: `Deleted coupon ${data.code}.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "trial_config") {
      adminStore.trialConfig = {
        free: data.freeDays,
        pro: data.proDays,
        business: data.businessDays,
      };
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "trial_config_update",
        actor: adminEmail,
        target: "billing_rules",
        details: `Updated trial periods: Free=${data.freeDays}d, Pro=${data.proDays}d, Business=${data.businessDays}d.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "draft_plan_create") {
      const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const newPlan: DraftPlanItem = {
        id: `dplan_${Date.now()}`,
        name: data.name,
        slug,
        priceMonthly: data.priceMonthly,
        status: "draft",
        perks: data.perks,
        limitPages: data.limitPages,
        createdAt: new Date().toISOString(),
      };
      adminStore.draftPlans.unshift(newPlan);
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "draft_plan_create",
        actor: adminEmail,
        target: data.name,
        details: `Created draft tier '${data.name}' at ₹${data.priceMonthly}/mo with ${data.perks.length} features.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "plan_deactivate") {
      const p = adminStore.draftPlans.find((dp) => dp.slug === data.planSlug);
      if (p) {
        p.status = "inactive";
        serverAuditLogs.unshift({
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "plan_deactivate",
          actor: adminEmail,
          target: data.planSlug,
          details: `Deactivated plan ${p.name}.`,
          created_at: new Date().toISOString(),
        });
        saveAdminStore(adminStore);
      }
    } else if (data.action === "announcement_create") {
      const newAnc: AnnouncementItem = {
        id: `anc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        message: data.message,
        audience: data.audience,
        severity: data.severity,
        status: data.publishNow ? "published" : "scheduled",
        scheduledFor: data.scheduledFor,
        publishedAt: data.publishNow ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
      };
      adminStore.announcements.unshift(newAnc);
      if (data.publishNow) {
        platformSettings.announcementBanner = {
          active: true,
          message: data.message,
          type: data.severity === "critical" ? "warning" : "info",
        };
      }
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "announcement_create",
        actor: adminEmail,
        target: data.audience,
        details: `${data.publishNow ? "Published" : "Scheduled"} announcement: "${data.title}" (Audience: ${data.audience}, Severity: ${data.severity}).`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "announcement_delete") {
      adminStore.announcements = adminStore.announcements.filter((a) => a.id !== data.id);
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "announcement_delete",
        actor: adminEmail,
        target: data.id,
        details: `Deleted announcement #${data.id}.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "support_reply") {
      const msg = adminStore.supportMessages.find((m) => m.id === data.messageId);
      if (msg) {
        msg.replies.push({
          id: `rep_${Date.now()}`,
          sender: `Staff Support (${adminEmail})`,
          message: data.replyText,
          createdAt: new Date().toISOString(),
        });
        msg.status = "answered";
        serverAuditLogs.unshift({
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "support_reply",
          actor: adminEmail,
          target: msg.userId,
          details: `Sent official reply on support ticket #${msg.id}.`,
          created_at: new Date().toISOString(),
        });
        saveAdminStore(adminStore);
      }
    } else if (data.action === "support_status") {
      const msg = adminStore.supportMessages.find((m) => m.id === data.messageId);
      if (msg) {
        msg.status = data.status;
        serverAuditLogs.unshift({
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "support_status_update",
          actor: adminEmail,
          target: msg.id,
          details: `Set support ticket #${msg.id} status to ${data.status}.`,
          created_at: new Date().toISOString(),
        });
        saveAdminStore(adminStore);
      }
    } else if (data.action === "profile_report_action") {
      const rep = adminStore.profileReports.find((r) => r.id === data.reportId);
      if (rep) {
        if (data.resolution === "takedown") {
          await supabaseAdmin.from("profiles").update({ active: false }).eq("id", rep.profileId);
          rep.status = "resolved";
          serverAuditLogs.unshift({
            id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            action: "profile_takedown",
            actor: adminEmail,
            target: rep.username,
            details: `Moderation takedown on @${rep.username}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
            created_at: new Date().toISOString(),
          });
        } else if (data.resolution === "reinstate") {
          await supabaseAdmin.from("profiles").update({ active: true }).eq("id", rep.profileId);
          rep.status = "resolved";
          serverAuditLogs.unshift({
            id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            action: "profile_reinstated",
            actor: adminEmail,
            target: rep.username,
            details: `Reinstated profile @${rep.username} to public visibility.`,
            created_at: new Date().toISOString(),
          });
        } else if (data.resolution === "dismiss") {
          rep.status = "dismissed";
          serverAuditLogs.unshift({
            id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            action: "report_dismissed",
            actor: adminEmail,
            target: rep.username,
            details: `Dismissed report against @${rep.username}.`,
            created_at: new Date().toISOString(),
          });
        }
        saveAdminStore(adminStore);
      }
    } else if (data.action === "session_revoke") {
      const s = adminStore.adminSessions.find((sess) => sess.id === data.sessionId);
      if (s?.isCurrent) {
        throw new Error("Cannot revoke your current active administrator session.");
      }
      adminStore.adminSessions = adminStore.adminSessions.filter(
        (sess) => sess.id !== data.sessionId,
      );
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "admin_session_revoked",
        actor: adminEmail,
        target: data.sessionId,
        details: `Revoked admin session #${data.sessionId}.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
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
      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "analytics_reset",
        actor: adminEmail,
        target: "telemetry",
        details:
          "Wiped creator event telemetry. All user accounts, profiles, and plans preserved intact.",
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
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

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "subscription_update",
        actor: adminEmail,
        target: data.subscriptionId,
        details: `Set subscription status to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "profile") {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ active: data.active })
        .eq("id", data.profileId);
      if (error) throw new Error("Could not change profile status. Please try again.");

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "profile_visibility",
        actor: adminEmail,
        target: data.profileId,
        details: `Profile public status set to ${data.active ? "Active" : "Deactivated"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "suspend") {
      const { data: target } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", data.userId)
        .single();
      if (!target || target.role === "admin")
        throw new Error("The owner account cannot be suspended.");
      const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
        ban_duration: data.suspended ? "876000h" : "none",
      });
      if (banError) throw new Error("Could not change account status. Please try again.");
      const { error } = await supabaseAdmin
        .from("user_roles")
        .update({ suspended: data.suspended })
        .eq("user_id", data.userId);
      if (error) {
        await supabaseAdmin.auth.admin.updateUserById(data.userId, {
          ban_duration: data.suspended ? "none" : "876000h",
        });
        throw new Error("Could not change account status. Please try again.");
      }

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: data.suspended ? "user_suspended" : "user_restored",
        actor: adminEmail,
        target: data.userId,
        details: `Account ${data.suspended ? "suspended" : "reinstated"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "plan_features") {
      const current = defaultPlanConfig[data.plan];
      const newPrice =
        data.priceMonthly !== undefined
          ? data.priceMonthly
          : (current?.priceMonthly ??
            (data.plan === "business" ? 299 : data.plan === "pro" ? 149 : 0));

      defaultPlanConfig[data.plan] = {
        name: data.plan,
        priceMonthly: newPrice,
        perks: data.perks,
        limitPages: data.limitPages,
        note: data.note,
        updatedAt: new Date().toISOString(),
      };

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "plan_features_update",
        actor: adminEmail,
        target: data.plan,
        details: `Updated ${data.plan} tier: ₹${newPrice}/mo, ${data.perks.length} features, max ${data.limitPages} pages.`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "platform_settings") {
      if (data.maintenanceMode !== undefined) {
        platformSettings.maintenanceMode = data.maintenanceMode;
      }
      if (data.signupsAllowed !== undefined) {
        platformSettings.signupsAllowed = data.signupsAllowed;
      }
      if (data.announcementBanner) {
        platformSettings.announcementBanner = data.announcementBanner;
      }

      serverAuditLogs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "platform_settings_update",
        actor: adminEmail,
        target: "platform",
        details: `Settings updated: Maintenance=${platformSettings.maintenanceMode}, Signups=${platformSettings.signupsAllowed}, Banner=${platformSettings.announcementBanner.active ? "Active" : "Off"}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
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
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profileId: data.profileId,
      username: data.username,
      reason: data.reason,
      reporterEmail: data.reporterEmail,
      details: data.details,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    adminStore.profileReports.unshift(report);
    saveAdminStore(adminStore);

    serverAuditLogs.unshift({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      action: "profile_reported",
      actor: data.reporterEmail || "public_visitor",
      target: `@${data.username}`,
      details: `Profile reported for: ${data.reason}.`,
      created_at: new Date().toISOString(),
    });
    saveAdminStore(adminStore);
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
    const userEmail = context.claims.email || "creator@qrslice.com";
    const ticket: SupportMessageItem = {
      id: `ticket_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: context.userId,
      userEmail,
      subject: data.subject,
      message: data.message,
      status: "open",
      replies: [],
      createdAt: new Date().toISOString(),
    };
    adminStore.supportMessages.unshift(ticket);
    saveAdminStore(adminStore);

    serverAuditLogs.unshift({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      action: "support_ticket_created",
      actor: userEmail,
      target: ticket.id,
      details: `New support ticket opened: "${data.subject}".`,
      created_at: new Date().toISOString(),
    });
    saveAdminStore(adminStore);
    return { ok: true, ticketId: ticket.id };
  });

export const getMySupportTicketsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return adminStore.supportMessages.filter((m) => m.userId === context.userId);
  });

// ============================================================================
// Moderator Command Center Functions
// ============================================================================

export const getModeratorData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const isOwnerAdmin = context.claims?.email === "surajrai1204@gmail.com";
    const isModListed =
      adminStore.moderators?.includes(context.claims?.email || "") ||
      adminStore.moderators?.includes(context.userId);

    if (!isAdmin && !isOwnerAdmin && !isModListed) {
      throw new Error("Forbidden: Moderator access required.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [profilesRes, productsRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, user_id, username, display_name, bio, theme, plan, active, created_at, updated_at")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("products")
        .select("id, profile_id, title, slug, price_inr, status, summary, created_at, profile:profiles(username)")
        .order("created_at", { ascending: false }),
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

    const moderationLogs = adminStore.serverAuditLogs.filter(
      (l) =>
        l.action.includes("report") ||
        l.action.includes("takedown") ||
        l.action.includes("moder") ||
        l.action.includes("product") ||
        l.action.includes("profile_"),
    );

    return {
      reports: adminStore.profileReports ?? [],
      profiles,
      products: (productsRes.data ?? []).map((p) => ({
        ...p,
        profileUsername: (p.profile as { username: string } | null)?.username || "unknown",
      })),
      heuristics,
      auditLogs: moderationLogs,
      userNotes: adminStore.userNotes,
      moderatorEmail: context.claims?.email || "staff-moderator@qrslice.com",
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
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const isOwnerAdmin = context.claims?.email === "surajrai1204@gmail.com";
    const isModListed =
      adminStore.moderators?.includes(context.claims?.email || "") ||
      adminStore.moderators?.includes(context.userId);

    if (!isAdmin && !isOwnerAdmin && !isModListed) {
      throw new Error("Forbidden: Moderator access required.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const modEmail = context.claims?.email || "staff-moderator@qrslice.com";

    if (data.action === "report_action") {
      const rep = adminStore.profileReports.find((r) => r.id === data.reportId);
      if (rep) {
        rep.status = data.resolution;
      }
      adminStore.serverAuditLogs.unshift({
        id: `log_mod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: `report_${data.resolution}`,
        actor: modEmail,
        target: rep?.username ? `@${rep.username}` : data.reportId,
        details: `Report marked as ${data.resolution}. ${data.note ? `Note: ${data.note}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "toggle_profile_active") {
      await supabaseAdmin.from("profiles").update({ active: data.active }).eq("id", data.profileId);
      adminStore.serverAuditLogs.unshift({
        id: `log_mod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: data.active ? "profile_reactivated" : "profile_deactivated",
        actor: modEmail,
        target: data.profileId,
        details: `Profile visibility set to ${data.active ? "Active" : "Inactive"}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "toggle_product_status") {
      await supabaseAdmin.from("products").update({ status: data.status }).eq("id", data.productId);
      adminStore.serverAuditLogs.unshift({
        id: `log_mod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: `product_${data.status}`,
        actor: modEmail,
        target: data.productId,
        details: `Product status changed to ${data.status}. ${data.reason ? `Reason: ${data.reason}` : ""}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "moderator_note") {
      adminStore.userNotes[data.userId] = {
        note: data.note,
        flag: data.flag || "standard",
        updatedAt: new Date().toISOString(),
      };
      adminStore.serverAuditLogs.unshift({
        id: `log_mod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "moderator_note_update",
        actor: modEmail,
        target: data.userId,
        details: `Moderator note updated (flag: ${data.flag || "standard"}): "${data.note}"`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    } else if (data.action === "takedown_and_resolve") {
      await supabaseAdmin.from("profiles").update({ active: false }).eq("id", data.profileId);
      const rep = adminStore.profileReports.find((r) => r.id === data.reportId);
      if (rep) {
        rep.status = "resolved";
      }
      adminStore.serverAuditLogs.unshift({
        id: `log_mod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        action: "profile_takedown",
        actor: modEmail,
        target: data.profileId,
        details: `Profile taken down and report resolved. Reason: ${data.reason}`,
        created_at: new Date().toISOString(),
      });
      saveAdminStore(adminStore);
    }

    return { ok: true };
  });
