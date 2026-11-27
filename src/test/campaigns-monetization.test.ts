import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import {
  injectUtmParameters,
  generateCampaignSlug,
  aggregateCampaignMetrics,
  calculateCampaignAggregations,
  type CampaignUtmParams,
} from "@/lib/campaigns";
import { generateDownloadToken, verifyDownloadToken } from "@/lib/monetization.functions";
import type { Campaign, DynamicQr } from "@/lib/types";

describe("Phase 4: Campaigns, Monetization and Business Tools Suite", () => {
  describe("1. Campaign UTM Parameter Injection Engine", () => {
    it("returns unchanged URL when campaign is null or undefined", () => {
      const url = "https://example.com/product";
      expect(injectUtmParameters(url, null)).toBe(url);
      expect(injectUtmParameters(url, undefined)).toBe(url);
    });

    it("appends standard UTM parameters to a simple URL", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "qr",
        utm_campaign: "summer-launch",
      };
      const result = injectUtmParameters("https://brand.com/landing", campaign);
      const parsed = new URL(result);
      expect(parsed.origin).toBe("https://brand.com");
      expect(parsed.pathname).toBe("/landing");
      expect(parsed.searchParams.get("utm_source")).toBe("qrslice");
      expect(parsed.searchParams.get("utm_medium")).toBe("qr");
      expect(parsed.searchParams.get("utm_campaign")).toBe("summer-launch");
    });

    it("preserves existing query parameters on destination URL", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "flyer-print",
        utm_medium: "qr-physical",
        utm_campaign: "in-store-promo",
      };
      const result = injectUtmParameters(
        "https://mystore.in/shop?category=apparel&discount=20",
        campaign,
      );
      const parsed = new URL(result);
      expect(parsed.searchParams.get("category")).toBe("apparel");
      expect(parsed.searchParams.get("discount")).toBe("20");
      expect(parsed.searchParams.get("utm_source")).toBe("flyer-print");
      expect(parsed.searchParams.get("utm_medium")).toBe("qr-physical");
      expect(parsed.searchParams.get("utm_campaign")).toBe("in-store-promo");
    });

    it("preserves URL hash / fragment anchors after query string", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "qr",
        utm_campaign: "conference2026",
      };
      const result = injectUtmParameters("https://meetup.com/event#schedule", campaign);
      expect(result).toContain("#schedule");
      const [beforeHash, hash] = result.split("#");
      expect(hash).toBe("schedule");
      expect(beforeHash).toContain("utm_campaign=conference2026");
    });

    it("handles all 5 standard UTM parameters: source, medium, campaign, term, content", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "print",
        utm_campaign: "black-friday",
        utm_term: "table-tent",
        utm_content: "header-qr",
      };
      const result = injectUtmParameters("https://deals.com", campaign);
      const parsed = new URL(result);
      expect(parsed.searchParams.get("utm_source")).toBe("qrslice");
      expect(parsed.searchParams.get("utm_medium")).toBe("print");
      expect(parsed.searchParams.get("utm_campaign")).toBe("black-friday");
      expect(parsed.searchParams.get("utm_term")).toBe("table-tent");
      expect(parsed.searchParams.get("utm_content")).toBe("header-qr");
    });

    it("handles schemeless URLs gracefully", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "qr",
        utm_campaign: "promo",
      };
      const result = injectUtmParameters("brand.com/sale", campaign);
      expect(result).toContain("utm_source=qrslice");
      expect(result).toContain("utm_campaign=promo");
    });

    it("handles protocol-relative URLs cleanly", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "qr",
        utm_campaign: "cdn-launch",
      };
      const result = injectUtmParameters("//cdn.example.com/asset", campaign);
      expect(result.startsWith("//cdn.example.com/asset?")).toBe(true);
      expect(result).toContain("utm_campaign=cdn-launch");
    });

    it("preserves multiple hash fragments in SPA routes", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "qr",
        utm_campaign: "spa-route",
      };
      const result = injectUtmParameters("https://app.com/#/dashboard#overview", campaign);
      expect(result).toContain("#/dashboard#overview");
      expect(result).toContain("utm_campaign=spa-route");
    });

    it("ignores blank or whitespace-only UTM fields", () => {
      const campaign: CampaignUtmParams = {
        utm_source: "qrslice",
        utm_medium: "   ",
        utm_campaign: "",
        utm_term: null,
      };
      const result = injectUtmParameters("https://example.com", campaign);
      expect(result).toContain("utm_source=qrslice");
      expect(result).not.toContain("utm_medium");
      expect(result).not.toContain("utm_campaign");
      expect(result).not.toContain("utm_term");
    });

    it("generates clean URL slugs from arbitrary campaign titles", () => {
      expect(generateCampaignSlug("Summer Festival 2026!")).toBe("summer-festival-2026");
      expect(generateCampaignSlug("  Coffee & Treats - 50% OFF  ")).toBe("coffee-treats-50-off");
      expect(generateCampaignSlug("special___characters@@@here")).toBe("special-characters-here");
    });
  });

  describe("2. Campaign Analytics & Aggregations", () => {
    const mockCampaign: Campaign = {
      id: "camp-001",
      profile_id: "prof-123",
      name: "Diwali 2026 Mega Sale",
      slug: "diwali-2026",
      description: "Packaging and poster campaign",
      utm_source: "qrslice",
      utm_medium: "qr",
      utm_campaign: "diwali-2026",
      utm_term: null,
      utm_content: null,
      is_active: true,
      created_at: new Date().toISOString(),
    };

    const mockQrs = [
      {
        id: "qr-1",
        campaign_id: "camp-001",
        total_scans: 120,
        is_active: true,
      },
      {
        id: "qr-2",
        campaign_id: "camp-001",
        total_scans: 85,
        is_active: true,
      },
      {
        id: "qr-3",
        campaign_id: "camp-001",
        total_scans: 15,
        is_active: false,
      },
      {
        id: "qr-4",
        campaign_id: "camp-OTHER",
        total_scans: 500,
        is_active: true,
      },
    ];

    it("aggregates total scans across matching dynamic QRs for a campaign", () => {
      const metrics = aggregateCampaignMetrics(mockCampaign, mockQrs);
      // 120 + 85 + 15 = 220
      expect(metrics.totalScans).toBe(220);
      expect(metrics.qrCount).toBe(3);
      expect(metrics.activeQrCount).toBe(2);
    });

    it("returns zero metrics when no QRs are linked to campaign", () => {
      const emptyCampaign: Campaign = {
        ...mockCampaign,
        id: "camp-empty",
      };
      const metrics = aggregateCampaignMetrics(emptyCampaign, mockQrs);
      expect(metrics.totalScans).toBe(0);
      expect(metrics.qrCount).toBe(0);
      expect(metrics.activeQrCount).toBe(0);
    });

    it("calculateCampaignAggregations computes correct stats across multiple campaigns", () => {
      const camp2: Campaign = {
        ...mockCampaign,
        id: "camp-OTHER",
        name: "Other Campaign",
      };
      const results = calculateCampaignAggregations([mockCampaign, camp2], mockQrs);
      expect(results).toHaveLength(2);
      expect(results[0]!.totalScans).toBe(220);
      expect(results[0]!.qrCount).toBe(3);
      expect(results[1]!.totalScans).toBe(500);
      expect(results[1]!.qrCount).toBe(1);
    });
  });

  describe("3. Cryptographic Digital Product Download Token Security", () => {
    const testSecret = "super-secret-key-for-testing-purposes-32c";
    const orderId = "order-uuid-987654";
    const productId = "product-uuid-123456";
    const buyerEmail = "buyer@example.com";

    it("generates a two-part base64url signed token", () => {
      const token = generateDownloadToken(
        orderId,
        productId,
        buyerEmail,
        15 * 60 * 1000,
        testSecret,
      );
      expect(typeof token).toBe("string");
      const parts = token.split(".");
      expect(parts).toHaveLength(2);
      expect(parts[0]!.length).toBeGreaterThan(10);
      expect(parts[1]!.length).toBeGreaterThan(10);
    });

    it("successfully verifies a valid, unexpired token and parses payload", () => {
      const token = generateDownloadToken(
        orderId,
        productId,
        buyerEmail,
        15 * 60 * 1000,
        testSecret,
      );
      const result = verifyDownloadToken(token, testSecret);
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.payload.orderId).toBe(orderId);
        expect(result.payload.productId).toBe(productId);
        expect(result.payload.buyerEmail).toBe("buyer@example.com");
        expect(result.payload.exp).toBeGreaterThan(Date.now());
      }
    });

    it("normalizes buyer email to lowercase during generation", () => {
      const token = generateDownloadToken(
        orderId,
        productId,
        "   BUYER.Upper@Example.COM  ",
        900000,
        testSecret,
      );
      const result = verifyDownloadToken(token, testSecret);
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.payload.buyerEmail).toBe("buyer.upper@example.com");
      }
    });

    it("rejects token tampered with modified payload", () => {
      const token = generateDownloadToken(orderId, productId, buyerEmail, 900000, testSecret);
      const [encodedPayload, signature] = token.split(".");

      // Tamper payload to point to a different product
      const rawPayload = JSON.parse(Buffer.from(encodedPayload!, "base64url").toString());
      rawPayload.productId = "hacked-product-id";
      const tamperedPayload = Buffer.from(JSON.stringify(rawPayload)).toString("base64url");

      const tamperedToken = `${tamperedPayload}.${signature}`;
      const result = verifyDownloadToken(tamperedToken, testSecret);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("Invalid token signature");
      }
    });

    it("rejects token signed with an unauthorized secret key", () => {
      const wrongSecret = "wrong-secret-key-another-value-32c";
      const token = generateDownloadToken(orderId, productId, buyerEmail, 900000, wrongSecret);
      const result = verifyDownloadToken(token, testSecret);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("Invalid token signature");
      }
    });

    it("rejects expired tokens (exceeded 15-minute validity window)", () => {
      // Generate token expired 1 second ago
      const expiredToken = generateDownloadToken(orderId, productId, buyerEmail, -1000, testSecret);
      const result = verifyDownloadToken(expiredToken, testSecret);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("expired");
      }
    });

    it("rejects malformed or empty tokens", () => {
      expect(verifyDownloadToken("", testSecret).valid).toBe(false);
      expect(verifyDownloadToken("invalid-token-no-dot", testSecret).valid).toBe(false);
      expect(verifyDownloadToken("part1.part2.part3", testSecret).valid).toBe(false);
      expect(verifyDownloadToken(null as any, testSecret).valid).toBe(false);
    });

    it("rejects non-object or JSON primitive payloads", () => {
      // Craft tokens signed with valid secret but carrying non-object JSON
      for (const invalidPayload of ["null", "123", "true", '"string"', "[]"]) {
        const enc = Buffer.from(invalidPayload).toString("base64url");
        const sig = crypto.createHmac("sha256", testSecret).update(enc).digest("base64url");
        const res = verifyDownloadToken(`${enc}.${sig}`, testSecret);
        expect(res.valid).toBe(false);
      }
    });

    it("rejects tokens with non-finite or string exp to prevent bypass", () => {
      // String exp bypass attempt: Date.now() > "infinite" is false in JS
      const payload1 = {
        orderId: "ord-1",
        productId: "prod-1",
        buyerEmail: "test@example.com",
        exp: "infinite",
      };
      const enc1 = Buffer.from(JSON.stringify(payload1)).toString("base64url");
      const sig1 = crypto.createHmac("sha256", testSecret).update(enc1).digest("base64url");
      expect(verifyDownloadToken(`${enc1}.${sig1}`, testSecret).valid).toBe(false);

      // NaN exp bypass attempt
      const payload2 = {
        orderId: "ord-1",
        productId: "prod-1",
        buyerEmail: "test@example.com",
        exp: null,
      };
      const enc2 = Buffer.from(JSON.stringify(payload2)).toString("base64url");
      const sig2 = crypto.createHmac("sha256", testSecret).update(enc2).digest("base64url");
      expect(verifyDownloadToken(`${enc2}.${sig2}`, testSecret).valid).toBe(false);
    });

    it("rejects tokens with prototype pollution or missing identifiers", () => {
      const payload = {
        orderId: "   ", // whitespace only
        productId: "prod-1",
        buyerEmail: "test@example.com",
        exp: Date.now() + 100000,
        __proto__: { admin: true },
      };
      const enc = Buffer.from(JSON.stringify(payload)).toString("base64url");
      const sig = crypto.createHmac("sha256", testSecret).update(enc).digest("base64url");
      const res = verifyDownloadToken(`${enc}.${sig}`, testSecret);
      expect(res.valid).toBe(false);
    });
  });
});
