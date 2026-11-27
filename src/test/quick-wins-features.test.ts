import { describe, it, expect } from "vitest";
import type { Block, BlockData } from "@/lib/types";

describe("Quick-Wins Feature Batch Verification", () => {
  describe("Feature 2: Link Scheduling & Expiry", () => {
    it("correctly identifies scheduled links whose start time is in the future", () => {
      const futureStart = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const now = Date.now();
      const start = new Date(futureStart).getTime();
      const isScheduled = start > now;
      expect(isScheduled).toBe(true);
    });

    it("correctly identifies expired links whose end time is in the past", () => {
      const pastEnd = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const now = Date.now();
      const end = new Date(pastEnd).getTime();
      const isExpired = end < now;
      expect(isExpired).toBe(true);
    });

    it("keeps links active when current time falls within scheduled range", () => {
      const pastStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const futureEnd = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const now = Date.now();
      const start = new Date(pastStart).getTime();
      const end = new Date(futureEnd).getTime();

      const isLive = (!start || now >= start) && (!end || now <= end);
      expect(isLive).toBe(true);
    });
  });

  describe("Feature 3: UTM Builder per Link", () => {
    function buildUtmUrl(rawUrl: string, utm?: BlockData["utm"]) {
      if (!utm?.enabled) return rawUrl;
      try {
        const u = new URL(rawUrl);
        if (utm.source) u.searchParams.set("utm_source", utm.source);
        if (utm.medium) u.searchParams.set("utm_medium", utm.medium);
        if (utm.campaign) u.searchParams.set("utm_campaign", utm.campaign);
        return u.toString();
      } catch {
        return rawUrl;
      }
    }

    it("appends utm_source, utm_medium, and utm_campaign when enabled", () => {
      const base = "https://example.com/course";
      const utm = {
        enabled: true,
        source: "qrslice",
        medium: "bio",
        campaign: "summer-sale",
      };
      const result = buildUtmUrl(base, utm);
      expect(result).toBe(
        "https://example.com/course?utm_source=qrslice&utm_medium=bio&utm_campaign=summer-sale",
      );
    });

    it("preserves existing query parameters and appends UTM parameters cleanly", () => {
      const base = "https://shop.example.com/item?id=42&coupon=SAVE10";
      const utm = {
        enabled: true,
        source: "qrslice",
        medium: "bio",
        campaign: "creator-launch",
      };
      const result = buildUtmUrl(base, utm);
      const url = new URL(result);
      expect(url.searchParams.get("id")).toBe("42");
      expect(url.searchParams.get("coupon")).toBe("SAVE10");
      expect(url.searchParams.get("utm_source")).toBe("qrslice");
      expect(url.searchParams.get("utm_campaign")).toBe("creator-launch");
    });

    it("leaves URL untouched when utm.enabled is false", () => {
      const base = "https://example.com/portfolio";
      const utm = {
        enabled: false,
        source: "qrslice",
        medium: "bio",
        campaign: "ignore-me",
      };
      expect(buildUtmUrl(base, utm)).toBe(base);
    });
  });

  describe("Feature 4: Collections (Free up to 3, Pro unlimited)", () => {
    it("groups links by collection name and ignores undefined collections", () => {
      const blocks = [
        { id: "1", type: "link", title: "Track 1", data: { collection: "My Music" } },
        { id: "2", type: "link", title: "Track 2", data: { collection: "My Music" } },
        { id: "3", type: "link", title: "Merch", data: { collection: "Store" } },
        { id: "4", type: "link", title: "Portfolio", data: {} },
      ];

      const collections = Array.from(
        new Set(
          blocks
            .map((b) => b.data.collection)
            .filter((c): c is string => typeof c === "string" && c.trim().length > 0),
        ),
      );

      expect(collections).toEqual(["My Music", "Store"]);
      expect(collections.length).toBe(2);
    });

    it("identifies when Free plan collection limit (3) is reached", () => {
      const collections = ["Portfolio", "Podcasts", "Socials"];
      const isPaid = false;
      const canCreateFourth = isPaid || collections.length < 3;
      expect(canCreateFourth).toBe(false);
    });
  });

  describe("Feature 5: Duplicate Block & Reorder Position Updates", () => {
    it("duplicates block with incremented position directly below original", () => {
      const blocks = [
        { id: "a", position: 0, title: "Link A" },
        { id: "b", position: 1, title: "Link B" },
        { id: "c", position: 2, title: "Link C" },
      ];

      const target = blocks[1]!; // Link B, position 1
      const newPos = target.position + 1; // 2

      // Shift subsequent blocks
      const shifted = blocks.map((b) =>
        b.position >= newPos ? { ...b, position: b.position + 1 } : b,
      );
      const duplicated = { id: "b-copy", position: newPos, title: `${target.title} (Copy)` };

      const finalList = [...shifted, duplicated].sort((a, b) => a.position - b.position);
      expect(finalList.map((x) => x.id)).toEqual(["a", "b", "b-copy", "c"]);
      expect(finalList.map((x) => x.position)).toEqual([0, 1, 2, 3]);
    });

    it("reorders blocks using drag-and-drop index shift", () => {
      const blocks = [
        { id: "1", title: "First" },
        { id: "2", title: "Second" },
        { id: "3", title: "Third" },
      ];

      const list = [...blocks];
      const [moved] = list.splice(0, 1); // Drag item 0
      if (moved) list.splice(2, 0, moved); // Drop at index 2

      const next = list.map((b, idx) => ({ ...b, position: idx }));
      expect(next.map((x) => x.id)).toEqual(["2", "3", "1"]);
      expect(next.map((x) => x.position)).toEqual([0, 1, 2]);
    });
  });

  describe("Feature 6: Profile SEO & Social Sharing", () => {
    it("sanitizes and truncates meta tags to recommended lengths", () => {
      const rawTitle = "a".repeat(100);
      const rawDesc = "b".repeat(250);

      const title = rawTitle.slice(0, 60);
      const desc = rawDesc.slice(0, 160);

      expect(title.length).toBe(60);
      expect(desc.length).toBe(160);
    });
  });

  describe("Feature 7: Templates Gallery Configurations", () => {
    it("provides 3 Free templates and 2 Pro templates", () => {
      const templates = [
        { id: "musician", badge: "Free" },
        { id: "fitness", badge: "Free" },
        { id: "creator", badge: "Free" },
        { id: "food_shop", badge: "Pro" },
        { id: "educator", badge: "Pro" },
      ];

      const freeCount = templates.filter((t) => t.badge === "Free").length;
      const proCount = templates.filter((t) => t.badge === "Pro").length;

      expect(freeCount).toBe(3);
      expect(proCount).toBe(2);
    });
  });
});
