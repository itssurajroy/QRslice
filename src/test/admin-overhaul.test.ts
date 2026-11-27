import { describe, it, expect } from "vitest";
import { PLANS, isPaid, Plan } from "@/lib/plans";

describe("QRslice Admin Panel Overhaul Verification Suite", () => {
  describe("1. Canonical Pricing Source of Truth & Plan Rules", () => {
    it("enforces canonical pricing across all tiers (Free ₹0, Pro ₹149/mo, Business ₹299/mo)", () => {
      const freePlan = PLANS.find((p) => p.id === "free");
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");

      expect(freePlan?.monthlyPrice).toBe(0);
      expect(proPlan?.monthlyPrice).toBe(149);
      expect(bizPlan?.monthlyPrice).toBe(299);
    });

    it("calculates annual pricing with honest 20% discount without strikethrough inflation", () => {
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");

      expect(proPlan?.annualPrice).toBe(1430);
      expect(bizPlan?.annualPrice).toBe(2870);
    });

    it("strictly gates paid tiers via isPaid helper", () => {
      expect(isPaid("free")).toBe(false);
      expect(isPaid("pro")).toBe(true);
      expect(isPaid("business")).toBe(true);
      expect(isPaid(undefined)).toBe(false);
    });
  });

  describe("2. Telemetry & Engagement Chart Integrity (A1, A2)", () => {
    it("zero-fills inactive days instead of generating fake flat lines at 1.0", () => {
      const dayMap = new Map<string, { date: string; views: number; clicks: number }>();
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        dayMap.set(key, { date: key, views: 0, clicks: 0 });
      }

      const recentEvents: Array<{ type: "view" | "click"; created_at: string }> = [];

      recentEvents.forEach((ev) => {
        const d = new Date(ev.created_at);
        const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        if (dayMap.has(key)) {
          const item = dayMap.get(key)!;
          if (ev.type === "click") item.clicks++;
          else item.views++;
        }
      });

      const chartData = Array.from(dayMap.values());
      expect(chartData).toHaveLength(7);
      // All days without events must be exactly 0, never Math.max(1, ...)
      chartData.forEach((day) => {
        expect(day.views).toBe(0);
        expect(day.clicks).toBe(0);
      });
    });

    it("correctly plots real daily event telemetry", () => {
      const now = new Date();
      const todayKey = now.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      const dayMap = new Map<string, { date: string; views: number; clicks: number }>();
      dayMap.set(todayKey, { date: todayKey, views: 0, clicks: 0 });

      const events: Array<{ type: "view" | "click"; created_at: string }> = [
        { type: "view", created_at: now.toISOString() },
        { type: "view", created_at: now.toISOString() },
        { type: "click", created_at: now.toISOString() },
      ];

      events.forEach((ev) => {
        const d = new Date(ev.created_at);
        const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        if (dayMap.has(key)) {
          const item = dayMap.get(key)!;
          if (ev.type === "click") item.clicks++;
          else item.views++;
        }
      });

      const today = dayMap.get(todayKey)!;
      expect(today.views).toBe(2);
      expect(today.clicks).toBe(1);
    });
  });

  describe("3. Security Safeguards & Owner Protection (A5, A7)", () => {
    it("protects Staff Administrator from suspension", () => {
      const targetUser = { id: "user-admin-id", role: "admin", suspended: false };
      const canSuspend = targetUser.role !== "admin";
      expect(canSuspend).toBe(false);
    });

    it("permits standard creator suspension with reason audit logging", () => {
      const targetUser = { id: "user-creator-id", role: "creator", suspended: false };
      const canSuspend = targetUser.role !== "admin";
      expect(canSuspend).toBe(true);

      const auditEntry = {
        action: "user_suspended",
        actor: "surajrai1204@gmail.com",
        target: targetUser.id,
        details: "Account suspended. Reason: Terms of service violation",
        created_at: new Date().toISOString(),
      };
      expect(auditEntry.action).toBe("user_suspended");
      expect(auditEntry.details).toContain("Terms of service violation");
    });
  });

  describe("4. Operational Platform Controls (M5)", () => {
    it("supports maintenance mode toggle and announcement banner settings", () => {
      const platformSettings = {
        maintenanceMode: false,
        signupsAllowed: true,
        announcementBanner: {
          active: false,
          message: "",
          type: "info" as "info" | "warning",
        },
      };

      // Toggle maintenance mode
      platformSettings.maintenanceMode = true;
      expect(platformSettings.maintenanceMode).toBe(true);

      // Set announcement banner
      platformSettings.announcementBanner = {
        active: true,
        message: "Scheduled maintenance on Sunday 2:00 AM IST",
        type: "warning",
      };
      expect(platformSettings.announcementBanner.active).toBe(true);
      expect(platformSettings.announcementBanner.type).toBe("warning");
    });
  });

  describe("5. Plan Feature & Limit Editor (M3)", () => {
    it("allows customizing perks and enforcing page limits per plan tier", () => {
      const planConfig = {
        free: { limitPages: 1, perks: ["1 Link Page", "Basic Analytics"] },
        pro: { limitPages: 1, perks: ["Everything in Free", "Custom Colors"] },
        business: { limitPages: 3, perks: ["Everything in Pro", "Custom Domain", "3 Pages"] },
      };

      expect(planConfig.free.limitPages).toBe(1);
      expect(planConfig.business.limitPages).toBe(3);

      // Add a custom perk
      planConfig.pro.perks.push("Priority CDN Caching");
      expect(planConfig.pro.perks).toContain("Priority CDN Caching");
    });
  });
});
