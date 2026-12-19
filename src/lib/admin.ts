import { queryOptions } from "@tanstack/react-query";
import { getAdminData } from "./admin.functions";
import { supabase } from "@/integrations/supabase/client";

export type AccountAccess = {
  admin: boolean;
  moderator: boolean;
  suspended: boolean;
};

export async function checkAccess(): Promise<AccountAccess> {
  try {
    const { getAccess } = await import("./admin.functions");
    return await getAccess();
  } catch {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { admin: false, moderator: false, suspended: false };
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", user.id)
      .maybeSingle();
    const suspended = Boolean(roleRow?.suspended);
    const role = roleRow?.role ?? "user";
    const admin = !suspended && role === "admin";
    const moderator = !suspended && (role === "admin" || role === "moderator");
    return {
      admin,
      moderator,
      suspended,
    };
  }
}

export async function fetchAdminData() {
  try {
    return await getAdminData();
  } catch {
    // Client-side fallback using direct Supabase RPCs (accessible by authenticated admins)
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const [statsRes, usersRes, profilesRes] = await Promise.all([
      supabase.rpc("admin_overview"),
      supabase.rpc("admin_user_rows"),
      supabase.rpc("admin_profile_rows"),
    ]);

    if (statsRes.error || usersRes.error || profilesRes.error) {
      throw new Error("Could not load admin data. Check your permissions and connection.");
    }

    const stats = (statsRes.data ?? {}) as Record<string, number>;
    const users = (usersRes.data ?? []) as any[];
    const profiles = (profilesRes.data ?? []) as any[];

    return {
      stats: {
        ...stats,
        totalRevenueInr: 0,
        totalOrders: Number(stats.orders || 0),
        totalLeads: 0,
        totalProducts: Number(stats.products || 0),
        mrr: 0,
        arr: 0,
        activeSubscribers: 0,
        dau: users.length ? 1 : 0,
        mau: users.length ? 1 : 0,
        signups30d: users.length,
      } as Record<string, number>,
      users,
      profiles,
      orders: [],
      products: [],
      leads: [],
      subscriptions: [],
      recentEvents: [],
      growthMetrics: {
        signups7d: [],
        signups30d: users.length,
        signups30dSeries: [],
        topCreatorsByViews: [],
        topCreatorsByClicks: [],
        topLinks: [],
        trafficSources: [],
      },
      heuristics: [],
      rateLimits: {
        limits: [],
        recentBlocks: 0,
      },
      mrrMovement: {
        newMrr: 0,
        churnedMrr: 0,
        expansionMrr: 0,
        netMrr: 0,
      },
      coupons: [],
      trialConfig: { free: 0, pro: 7, business: 14, proTrialDays: 7, businessTrialDays: 14 },
      draftPlans: [],
      announcements: [],
      supportMessages: [],
      profileReports: [],
      adminSessions: [],
      failedSignins: [],
      auditLogs: [],
      platformSettings: {
        maintenanceMode: false,
        signupsAllowed: true,
        announcementBanner: { active: false, message: "", type: "info" as const },
      },
      planSettings: {
        free: {
          name: "free" as const,
          priceMonthly: 0,
          perks: [
            "1 Link Page (max 100 links)",
            "Basic Analytics",
            "3 Core Themes",
            "Page QR Code + PNG download",
            "UPI Payment Block + WhatsApp Button",
            "QRslice Branding",
          ],
          limitPages: 1,
          note: "Free forever, ₹0 platform fees",
          updatedAt: new Date().toISOString(),
        },
        pro: {
          name: "pro" as const,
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
          note: "Active Pro plan — ₹149/mo or ₹1,430/yr with 0% store fees.",
          updatedAt: new Date().toISOString(),
        },
        business: {
          name: "business" as const,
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
          note: "Active Business plan — ₹299/mo or ₹2,870/yr for agencies & high-volume creators.",
          updatedAt: new Date().toISOString(),
        },
      },
      account: { email: user.email ?? "", id: user.id },
    };
  }
}

export const adminQuery = queryOptions({
  queryKey: ["admin-data"],
  queryFn: () => fetchAdminData(),
  staleTime: 0,
});
export type AdminData = Awaited<ReturnType<typeof fetchAdminData>>;
export const userPlan = (data: AdminData, userId: string) =>
  data.profiles.find((p) => p.user_id === userId)?.plan ?? "free";
export const planCounts = (data: AdminData) =>
  ["free", "pro", "business"].map((plan) => ({
    plan,
    count: data.users.filter((u) => userPlan(data, u.id) === plan).length,
  }));
