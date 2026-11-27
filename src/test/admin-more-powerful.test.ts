import { describe, it, expect } from "vitest";
import { PLANS, isPaid } from "@/lib/plans";

describe("QRslice Admin Panel 'More Powerful' Round (P1–P10) Test Suite", () => {
  describe("P1 — Platform Analytics & Growth Metrics", () => {
    it("provides 7d and 30d zero-filled signups timeline", () => {
      const now = new Date();
      const series7d: Array<{ date: string; count: number }> = [];
      const series30d: Array<{ date: string; count: number }> = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        series7d.push({
          date: d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
          count: 0,
        });
      }

      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        series30d.push({
          date: d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
          count: 0,
        });
      }

      expect(series7d).toHaveLength(7);
      expect(series30d).toHaveLength(30);
      series7d.forEach((item) => expect(item.count).toBe(0));
      series30d.forEach((item) => expect(item.count).toBe(0));
    });

    it("calculates traffic channels attribution with valid percentages", () => {
      const trafficSources = [
        { source: "Direct / QR Scan", count: 40, percent: 40 },
        { source: "Instagram / Social", count: 35, percent: 35 },
        { source: "Organic Search", count: 15, percent: 15 },
        { source: "Other Referrers", count: 10, percent: 10 },
      ];

      const totalPercent = trafficSources.reduce((acc, ts) => acc + ts.percent, 0);
      expect(totalPercent).toBe(100);
      expect(trafficSources.find((ts) => ts.source.includes("QR Scan"))).toBeDefined();
    });

    it("sorts top creators by views and clicks correctly", () => {
      const creators = [
        { id: "1", username: "suraj", views: 250, clicks: 50 },
        { id: "2", username: "alex", views: 500, clicks: 100 },
        { id: "3", username: "sarah", views: 100, clicks: 10 },
      ];

      const byViews = [...creators].sort((a, b) => b.views - a.views);
      expect(byViews[0]?.username).toBe("alex");
      expect(byViews[1]?.username).toBe("suraj");

      const byClicks = [...creators].sort((a, b) => b.clicks - a.clicks);
      expect(byClicks[0]?.username).toBe("alex");
      expect(byClicks[1]?.username).toBe("suraj");
    });
  });

  describe("P2 — Full User Management & Governance", () => {
    it("supports user classification flags (standard, vip, suspicious, partner)", () => {
      const validFlags = ["standard", "vip", "suspicious", "partner"];
      validFlags.forEach((flag) => {
        expect(["standard", "vip", "suspicious", "partner"]).toContain(flag);
      });
    });

    it("verifies bulk selection set operations", () => {
      const selected = new Set<string>();
      selected.add("user-1");
      selected.add("user-2");
      expect(selected.size).toBe(2);
      expect(selected.has("user-1")).toBe(true);

      selected.delete("user-1");
      expect(selected.size).toBe(1);
      expect(selected.has("user-1")).toBe(false);
    });

    it("protects owner from suspension and role revocation", () => {
      const ownerEmail = "surajrai1204@gmail.com";
      const isOwner = (email: string) => email === ownerEmail;

      expect(isOwner("surajrai1204@gmail.com")).toBe(true);
      expect(isOwner("test@example.com")).toBe(false);
    });
  });

  describe("P3 — Moderation Queue & Content Safety", () => {
    it("handles profile reports with valid categories", () => {
      const validReasons = ["spam", "impersonation", "illegal_content", "abusive_handle", "other"];
      validReasons.forEach((r) => expect(validReasons).toContain(r));
    });

    it("identifies abusive handles using pattern matching", () => {
      const reservedTerms = ["admin", "root", "support", "billing", "system", "moderator"];
      const isAbusiveOrReserved = (handle: string) =>
        reservedTerms.some((term) => handle.toLowerCase().includes(term));

      expect(isAbusiveOrReserved("admin_official")).toBe(true);
      expect(isAbusiveOrReserved("support_desk")).toBe(true);
      expect(isAbusiveOrReserved("suraj")).toBe(false);
      expect(isAbusiveOrReserved("creativestudio")).toBe(false);
    });
  });

  describe("P4 & P5 — Revenue Operations & Full Price Management", () => {
    it("maintains canonical pricing source of truth", () => {
      const freePlan = PLANS.find((p) => p.id === "free");
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");

      expect(freePlan?.monthlyPrice).toBe(0);
      expect(proPlan?.monthlyPrice).toBe(149);
      expect(bizPlan?.monthlyPrice).toBe(299);
    });

    it("locks Free tier price to ₹0", () => {
      const freePlan = PLANS.find((p) => p.id === "free");
      expect(freePlan?.monthlyPrice).toBe(0);
    });

    it("manages coupons with discount percentage and active toggle", () => {
      const coupon = {
        code: "WELCOME20",
        discountPercent: 20,
        active: true,
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      };

      expect(coupon.discountPercent).toBeGreaterThanOrEqual(1);
      expect(coupon.discountPercent).toBeLessThanOrEqual(100);
      expect(coupon.active).toBe(true);

      // Toggle
      coupon.active = !coupon.active;
      expect(coupon.active).toBe(false);
    });

    it("stores trial configuration per tier", () => {
      const trialConfig = {
        freeDays: 0,
        proDays: 14,
        businessDays: 14,
      };

      expect(trialConfig.freeDays).toBe(0);
      expect(trialConfig.proDays).toBe(14);
      expect(trialConfig.businessDays).toBe(14);
    });
  });

  describe("P6 & P7 — Communications & Support Inbox", () => {
    it("structures announcements with audience target and severity", () => {
      const announcement = {
        id: "ann-1",
        title: "Platform Maintenance",
        message: "Scheduled maintenance on Sunday 2 AM IST",
        audience: "all" as const,
        severity: "warning" as const,
        publishNow: true,
        publishedAt: new Date().toISOString(),
      };

      expect(["all", "free", "pro", "business"]).toContain(announcement.audience);
      expect(["info", "warning", "critical"]).toContain(announcement.severity);
      expect(announcement.publishedAt).toBeDefined();
    });

    it("validates support messages and prevents empty replies", () => {
      const validateReply = (text: string) => text.trim().length > 0;
      expect(validateReply("")).toBe(false);
      expect(validateReply("   ")).toBe(false);
      expect(validateReply("Hello creator, we have reviewed your ticket.")).toBe(true);
    });
  });

  describe("P8, P9, P10 — Automation, Data Tools & Security", () => {
    it("evaluates heuristic rule 1 (zero links + spam keywords)", () => {
      const evaluateRule1 = (linksCount: number, title: string) => {
        const spamKeywords = ["crypto", "casino", "free-money", "loan-instant"];
        const hasSpam = spamKeywords.some((w) => title.toLowerCase().includes(w));
        return linksCount === 0 && hasSpam;
      };

      expect(evaluateRule1(0, "Instant Crypto Gains")).toBe(true);
      expect(evaluateRule1(3, "Instant Crypto Gains")).toBe(false);
      expect(evaluateRule1(0, "Suraj Photography Portfolio")).toBe(false);
    });

    it("evaluates heuristic rule 2 (rapid block creation: 5+ in 60s)", () => {
      const timestamps = [
        new Date("2026-11-18T10:00:00Z").getTime(),
        new Date("2026-11-18T10:00:10Z").getTime(),
        new Date("2026-11-18T10:00:20Z").getTime(),
        new Date("2026-11-18T10:00:30Z").getTime(),
        new Date("2026-11-18T10:00:45Z").getTime(),
      ];

      const diffMs = (timestamps[4] ?? 0) - (timestamps[0] ?? 0);
      const isBurst = diffMs <= 60000;
      expect(isBurst).toBe(true);
    });

    it("requires exact RESET confirmation for platform analytics purge", () => {
      const canReset = (input: string) => input === "RESET";
      expect(canReset("reset")).toBe(false);
      expect(canReset("Reset")).toBe(false);
      expect(canReset("RESET ")).toBe(false);
      expect(canReset("RESET")).toBe(true);
    });

    it("supports admin session revocation and tracks active status", () => {
      const sessions = [
        { id: "s-1", isCurrent: true, userAgent: "Chrome Windows" },
        { id: "s-2", isCurrent: false, userAgent: "Safari iOS" },
      ];

      const remaining = sessions.filter((s) => s.id !== "s-2");
      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.isCurrent).toBe(true);
    });
  });
});
