import { describe, expect, it } from "vitest";
import {
  parseOperatingSystem,
  parseDeviceCategory,
  parseReferrerChannel,
  scanToClickRate,
  formatRelativeTime,
  checkScanAnalyticsEntitlement,
  aggregateScanData,
  hourKeys,
} from "@/lib/qr.functions";
import type { Database } from "@/integrations/supabase/types";

type DynamicQrScanRow = Database["public"]["Tables"]["dynamic_qr_scans"]["Row"];

describe("QR Scan Analytics & Entitlements Suite", () => {
  describe("1. Operating System Detection", () => {
    it("detects iOS devices accurately", () => {
      const iphoneUA =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
      const ipadUA =
        "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
      expect(parseOperatingSystem(iphoneUA)).toBe("iOS");
      expect(parseOperatingSystem(ipadUA)).toBe("iOS");
    });

    it("detects Android devices accurately", () => {
      const androidUA =
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.230 Mobile Safari/537.36";
      const androidTabletUA =
        "Mozilla/5.0 (Linux; Android 13; SM-X900) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36";
      expect(parseOperatingSystem(androidUA)).toBe("Android");
      expect(parseOperatingSystem(androidTabletUA)).toBe("Android");
    });

    it("detects macOS desktop accurately", () => {
      const macUA =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36";
      expect(parseOperatingSystem(macUA)).toBe("macOS");
    });

    it("detects Windows desktop accurately", () => {
      const winUA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36";
      expect(parseOperatingSystem(winUA)).toBe("Windows");
    });

    it("detects Linux desktop accurately without misclassifying Android", () => {
      const linuxUA =
        "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0";
      expect(parseOperatingSystem(linuxUA)).toBe("Linux");
    });

    it("returns Other for missing, empty, or unknown user agents", () => {
      expect(parseOperatingSystem("")).toBe("Other");
      expect(parseOperatingSystem(null)).toBe("Other");
      expect(parseOperatingSystem(undefined)).toBe("Other");
      expect(parseOperatingSystem("CustomBot/1.0")).toBe("Other");
    });
  });

  describe("2. Device Category Parsing", () => {
    it("identifies mobile devices correctly", () => {
      const iphoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0)";
      expect(parseDeviceCategory(iphoneUA)).toBe("mobile");
      expect(parseDeviceCategory(null, "mobile")).toBe("mobile");
    });

    it("identifies tablets correctly", () => {
      const ipadUA = "Mozilla/5.0 (iPad; CPU OS 15_0)";
      const androidTabUA = "Mozilla/5.0 (Linux; Android 12; SM-T870)";
      expect(parseDeviceCategory(ipadUA)).toBe("tablet");
      expect(parseDeviceCategory(androidTabUA)).toBe("tablet");
      expect(parseDeviceCategory(null, "tablet")).toBe("tablet");
    });

    it("identifies desktop devices correctly", () => {
      const macUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
      expect(parseDeviceCategory(macUA)).toBe("desktop");
      expect(parseDeviceCategory(null, "desktop")).toBe("desktop");
    });

    it("defaults to desktop when user agent is absent and deviceType is unspecified", () => {
      expect(parseDeviceCategory(null, null)).toBe("desktop");
    });
  });

  describe("3. Referrer & Channel Channel Distribution", () => {
    it("classifies empty or missing referrer as Direct / Camera Scan", () => {
      expect(parseReferrerChannel("")).toBe("Direct / Camera Scan");
      expect(parseReferrerChannel(null)).toBe("Direct / Camera Scan");
      expect(parseReferrerChannel(undefined)).toBe("Direct / Camera Scan");
      expect(parseReferrerChannel("   ")).toBe("Direct / Camera Scan");
    });

    it("classifies major social platforms correctly", () => {
      expect(parseReferrerChannel("https://l.instagram.com/")).toBe("Instagram");
      expect(parseReferrerChannel("https://www.tiktok.com/")).toBe("TikTok");
      expect(parseReferrerChannel("https://youtu.be/xyz")).toBe("YouTube");
      expect(parseReferrerChannel("https://t.co/abc")).toBe("X / Twitter");
      expect(parseReferrerChannel("https://x.com/post/1")).toBe("X / Twitter");
      expect(parseReferrerChannel("https://twitter.com/")).toBe("X / Twitter");
      expect(parseReferrerChannel("https://www.facebook.com/")).toBe("Facebook");
      expect(parseReferrerChannel("https://www.linkedin.com/feed/")).toBe("LinkedIn");
      expect(parseReferrerChannel("https://www.reddit.com/r/webdev")).toBe("Reddit");
    });

    it("extracts hostname for general web referrers", () => {
      expect(parseReferrerChannel("https://techcrunch.com/article/123")).toBe("techcrunch.com");
      expect(parseReferrerChannel("https://news.ycombinator.com/")).toBe("news.ycombinator.com");
    });
  });

  describe("4. Metric Calculations & Time Formatting", () => {
    it("calculates scan-to-click conversion rate accurately", () => {
      expect(scanToClickRate(0, 0)).toBe("0.0%");
      expect(scanToClickRate(25, 100)).toBe("25.0%");
      expect(scanToClickRate(7, 21)).toBe("33.3%");
      expect(scanToClickRate(10, 0)).toBe("0.0%");
    });

    it("formats relative timestamps gracefully", () => {
      expect(formatRelativeTime(null)).toBe("Never scanned");
      expect(formatRelativeTime(undefined)).toBe("Never scanned");

      const now = new Date();
      expect(formatRelativeTime(new Date(now.getTime() - 10 * 1000).toISOString())).toBe(
        "Just now",
      );
      expect(formatRelativeTime(new Date(now.getTime() - 15 * 60 * 1000).toISOString())).toBe(
        "15m ago",
      );
      expect(formatRelativeTime(new Date(now.getTime() - 4 * 3600 * 1000).toISOString())).toBe(
        "4h ago",
      );
      expect(formatRelativeTime(new Date(now.getTime() - 3 * 86400 * 1000).toISOString())).toBe(
        "3d ago",
      );
    });
  });

  describe("5. Free vs Pro Entitlements Enforcement", () => {
    it("restricts Free creators to 7 days, locking OS breakdown and CSV export", () => {
      const free7 = checkScanAnalyticsEntitlement("free", 7);
      expect(free7.allowedDays).toBe(7);
      expect(free7.isLockedTimeframe).toBe(false);
      expect(free7.canAccessOsBreakdown).toBe(false);
      expect(free7.canExportCsv).toBe(false);
      expect(free7.isPaidPlan).toBe(false);

      const free30 = checkScanAnalyticsEntitlement("free", 30);
      expect(free30.allowedDays).toBe(7);
      expect(free30.isLockedTimeframe).toBe(true);

      const free90 = checkScanAnalyticsEntitlement("free", 90);
      expect(free90.allowedDays).toBe(7);
      expect(free90.isLockedTimeframe).toBe(true);
    });

    it("unlocks 30/90 days, OS breakdown, and CSV export for Pro and Business creators", () => {
      for (const plan of ["pro", "business"]) {
        const check30 = checkScanAnalyticsEntitlement(plan, 30);
        expect(check30.allowedDays).toBe(30);
        expect(check30.isLockedTimeframe).toBe(false);
        expect(check30.canAccessOsBreakdown).toBe(true);
        expect(check30.canExportCsv).toBe(true);
        expect(check30.isPaidPlan).toBe(true);

        const check90 = checkScanAnalyticsEntitlement(plan, 90);
        expect(check90.allowedDays).toBe(90);
        expect(check90.isLockedTimeframe).toBe(false);
      }
    });
  });

  describe("6. Scan Analytics Aggregation Engine", () => {
    const fixedNow = new Date("2026-11-17T12:00:00Z");

    it("generates 24 hourly keys accurately for hourly granularity", () => {
      const keys = hourKeys(24, fixedNow);
      expect(keys).toHaveLength(24);
      expect(keys[keys.length - 1]).toBe("2026-11-17 12:00");
      expect(keys[0]).toBe("2026-11-16 13:00");
    });

    it("handles empty scans list cleanly with zeroed structures and timeline points", () => {
      const result = aggregateScanData([], 7, false, [], fixedNow);
      expect(result.totalScans).toBe(0);
      expect(result.uniqueScanners).toBe(0);
      expect(result.timeline).toHaveLength(7);
      expect(result.timeline.every((t) => t.scans === 0 && t.uniqueScanners === 0)).toBe(true);
      expect(result.osDistribution).toEqual([]); // Protected server-side for Free
      expect(result.deviceDistribution).toEqual([]);
      expect(result.referrerDistribution).toEqual([]);
      expect(result.perQrStats).toEqual([]);
      expect(result.scanLogs).toEqual([]);
    });

    it("aggregates total scans, unique IP hashes, timeline, and OS distribution correctly", () => {
      const mockScans: DynamicQrScanRow[] = [
        {
          id: "scan-1",
          qr_id: "qr-alpha",
          profile_id: "profile-1",
          code: "alpha-promo",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
          referrer: "",
          ip_hash: "hash-ip-1",
          scanned_at: "2026-11-17T10:00:00Z",
        },
        {
          id: "scan-2",
          qr_id: "qr-alpha",
          profile_id: "profile-1",
          code: "alpha-promo",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
          referrer: "https://l.instagram.com/",
          ip_hash: "hash-ip-1", // duplicate IP scanner
          scanned_at: "2026-11-17T11:00:00Z",
        },
        {
          id: "scan-3",
          qr_id: "qr-beta",
          profile_id: "profile-1",
          code: "beta-menu",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (Linux; Android 14; Pixel 8)",
          referrer: null,
          ip_hash: "hash-ip-2",
          scanned_at: "2026-11-16T15:30:00Z",
        },
        {
          id: "scan-4",
          qr_id: "qr-alpha",
          profile_id: "profile-1",
          code: "alpha-promo",
          device_type: "desktop",
          user_agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
          referrer: "https://news.ycombinator.com/",
          ip_hash: "hash-ip-3",
          scanned_at: "2026-11-15T09:00:00Z",
        },
      ];

      const qrsMeta = [
        {
          id: "qr-alpha",
          code: "alpha-promo",
          title: "Alpha Flyer",
          destination_url: "https://example.com/alpha",
        },
        {
          id: "qr-beta",
          code: "beta-menu",
          title: "Beta Table Tent",
          destination_url: "https://example.com/beta",
        },
      ];

      const result = aggregateScanData(mockScans, 7, true, qrsMeta, fixedNow);

      // Total scans & unique scanners
      expect(result.totalScans).toBe(4);
      expect(result.uniqueScanners).toBe(3); // hash-ip-1, hash-ip-2, hash-ip-3

      // Timeline verification
      const today = result.timeline.find((t) => t.date === "2026-11-17");
      expect(today?.scans).toBe(2);
      expect(today?.uniqueScanners).toBe(1); // 2 scans from same hash-ip-1

      const yesterday = result.timeline.find((t) => t.date === "2026-11-16");
      expect(yesterday?.scans).toBe(1);
      expect(yesterday?.uniqueScanners).toBe(1);

      // OS Breakdown verification
      const ios = result.osDistribution.find((o) => o.name === "iOS");
      const android = result.osDistribution.find((o) => o.name === "Android");
      const mac = result.osDistribution.find((o) => o.name === "macOS");
      expect(ios?.count).toBe(2);
      expect(ios?.percentage).toBe(50);
      expect(android?.count).toBe(1);
      expect(android?.percentage).toBe(25);
      expect(mac?.count).toBe(1);
      expect(mac?.percentage).toBe(25);

      // Device category verification
      const mobileDev = result.deviceDistribution.find((d) => d.name === "mobile");
      const desktopDev = result.deviceDistribution.find((d) => d.name === "desktop");
      expect(mobileDev?.count).toBe(3);
      expect(desktopDev?.count).toBe(1);

      // Referrer distribution verification
      const directRef = result.referrerDistribution.find((r) => r.name === "Direct / Camera Scan");
      const igRef = result.referrerDistribution.find((r) => r.name === "Instagram");
      expect(directRef?.count).toBe(2);
      expect(igRef?.count).toBe(1);

      // Per-QR ranking verification
      expect(result.perQrStats).toHaveLength(2);
      expect(result.perQrStats[0]?.code).toBe("alpha-promo");
      expect(result.perQrStats[0]?.totalScans).toBe(3);
      expect(result.perQrStats[0]?.uniqueScanners).toBe(2);
      expect(result.perQrStats[1]?.code).toBe("beta-menu");
      expect(result.perQrStats[1]?.totalScans).toBe(1);

      // Scan logs populated for paid plan
      expect(result.scanLogs).toHaveLength(4);
      expect(result.scanLogs[0]?.os).toBe("iOS");
      expect(result.scanLogs[2]?.os).toBe("Android");
    });

    it("aggregates scans by hour when granularity is hour", () => {
      const mockScans: DynamicQrScanRow[] = [
        {
          id: "scan-h1",
          qr_id: "qr-1",
          profile_id: "p-1",
          code: "quick-code",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone)",
          referrer: "",
          ip_hash: "ip-1",
          scanned_at: "2026-11-17T11:15:00Z",
        },
        {
          id: "scan-h2",
          qr_id: "qr-1",
          profile_id: "p-1",
          code: "quick-code",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone)",
          referrer: "",
          ip_hash: "ip-2",
          scanned_at: "2026-11-17T11:45:00Z",
        },
        {
          id: "scan-h3",
          qr_id: "qr-1",
          profile_id: "p-1",
          code: "quick-code",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (Android)",
          referrer: "",
          ip_hash: "ip-3",
          scanned_at: "2026-11-17T10:05:00Z",
        },
      ];

      const result = aggregateScanData(mockScans, 1, true, [], fixedNow, "hour");
      expect(result.granularity).toBe("hour");
      expect(result.timeline).toHaveLength(24);

      const h11 = result.timeline.find((t) => t.date === "2026-11-17 11:00");
      expect(h11?.scans).toBe(2);
      expect(h11?.uniqueScanners).toBe(2);

      const h10 = result.timeline.find((t) => t.date === "2026-11-17 10:00");
      expect(h10?.scans).toBe(1);
    });

    it("merges scans with qr_id and scans with code-only for the same dynamic QR without creating duplicate records", () => {
      const mockScans: DynamicQrScanRow[] = [
        {
          id: "s1",
          qr_id: "qr-uuid-1",
          profile_id: "p-1",
          code: "summer-sale",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone)",
          referrer: "",
          ip_hash: "ip-1",
          scanned_at: "2026-11-17T09:00:00Z",
        },
        {
          id: "s2",
          qr_id: null, // scan recorded without qr_id (only code)
          profile_id: "p-1",
          code: "summer-sale",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone)",
          referrer: "",
          ip_hash: "ip-2",
          scanned_at: "2026-11-17T09:30:00Z",
        },
      ];

      const meta = [
        {
          id: "qr-uuid-1",
          code: "summer-sale",
          title: "Summer Sale Campaign",
          destination_url: "https://example.com/sale",
        },
      ];

      const result = aggregateScanData(mockScans, 7, true, meta, fixedNow);
      expect(result.perQrStats).toHaveLength(1); // exactly one merged item
      expect(result.perQrStats[0]?.qrId).toBe("qr-uuid-1");
      expect(result.perQrStats[0]?.title).toBe("Summer Sale Campaign");
      expect(result.perQrStats[0]?.destinationUrl).toBe("https://example.com/sale");
      expect(result.perQrStats[0]?.totalScans).toBe(2);
      expect(result.perQrStats[0]?.uniqueScanners).toBe(2);
    });

    it("omits scanLogs, osDistribution, and deviceDistribution when creator is on Free plan (database/server-side enforcement)", () => {
      const mockScans: DynamicQrScanRow[] = [
        {
          id: "scan-1",
          qr_id: "qr-1",
          profile_id: "p-1",
          code: "my-code",
          device_type: "mobile",
          user_agent: "Mozilla/5.0 (iPhone)",
          referrer: "",
          ip_hash: "ip-1",
          scanned_at: "2026-11-17T08:00:00Z",
        },
      ];

      const freeResult = aggregateScanData(mockScans, 7, false, [], fixedNow);
      expect(freeResult.totalScans).toBe(1);
      expect(freeResult.uniqueScanners).toBe(1);
      expect(freeResult.timeline).toHaveLength(7);
      expect(freeResult.osDistribution).toEqual([]); // Strictly blocked on server
      expect(freeResult.deviceDistribution).toEqual([]);
      expect(freeResult.referrerDistribution).toEqual([]);
      expect(freeResult.scanLogs).toHaveLength(0); // Protected / locked for Free
    });
  });
});
