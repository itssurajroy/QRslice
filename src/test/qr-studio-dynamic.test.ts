import { describe, expect, it } from "vitest";
import {
  validateQrSlug,
  generateRandomSlug,
  resolveDynamicQrCore,
  validateCreateDynamicQrInput,
  validateUpdateDynamicQrInput,
  recordScanTelemetry,
} from "@/lib/qr.functions";
import {
  renderCompositeQrSvg,
  renderCompositeQrPng,
  downloadQrPng,
  downloadQrSvg,
} from "@/lib/qr-engine";

describe("Dynamic QR & Creator Studio Foundations Suite", () => {
  describe("1. Slug Validation & Auto-generation", () => {
    it("rejects empty or whitespace-only slugs", () => {
      expect(validateQrSlug("").ok).toBe(false);
      expect(validateQrSlug("   ").ok).toBe(false);
      expect(validateQrSlug("").message).toMatch(/cannot be empty/i);
    });

    it("rejects reserved system route slugs", () => {
      const reserved = [
        "admin",
        "dashboard",
        "sign-in",
        "sign-up",
        "api",
        "tools",
        "settings",
        "r",
      ];
      for (const slug of reserved) {
        const res = validateQrSlug(slug);
        expect(res.ok).toBe(false);
        expect(res.message).toMatch(/reserved/i);
      }
    });

    it("rejects slugs that are too short (< 3 characters)", () => {
      expect(validateQrSlug("a").ok).toBe(false);
      expect(validateQrSlug("ab").ok).toBe(false);
      expect(validateQrSlug("ab").message).toMatch(/at least 3 characters/i);
    });

    it("rejects slugs exceeding 64 characters", () => {
      const longSlug = "a".repeat(65);
      expect(validateQrSlug(longSlug).ok).toBe(false);
      expect(validateQrSlug(longSlug).message).toMatch(/64 characters or fewer/i);
    });

    it("rejects slugs containing invalid punctuation or whitespace", () => {
      expect(validateQrSlug("hello world").ok).toBe(false);
      expect(validateQrSlug("hello/world").ok).toBe(false);
      expect(validateQrSlug("promo!sale").ok).toBe(false);
      expect(validateQrSlug("user@domain").ok).toBe(false);
      expect(validateQrSlug("qr$code").ok).toBe(false);
    });

    it("accepts valid alphanumeric, hyphenated, and underscored slugs", () => {
      expect(validateQrSlug("summer-sale").ok).toBe(true);
      expect(validateQrSlug("vip_launch_2026").ok).toBe(true);
      expect(validateQrSlug("menu-v2").ok).toBe(true);
      expect(validateQrSlug("MyCoolQr123").ok).toBe(true);
      expect(validateQrSlug("abc").ok).toBe(true);
    });

    it("generates random alphanumeric slug of requested length", () => {
      const slug7 = generateRandomSlug(7);
      expect(slug7).toHaveLength(7);
      expect(validateQrSlug(slug7).ok).toBe(true);

      const slug10 = generateRandomSlug(10);
      expect(slug10).toHaveLength(10);
      expect(validateQrSlug(slug10).ok).toBe(true);
    });
  });

  describe("2. Canvas 2D & Vector SVG Composite QR Engine", () => {
    const payload = "https://qrslice.com/r/demo-slug";

    it("renders genuine vector composite SVG with raw QR when no frame or logo is requested", async () => {
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        darkColor: "#2E1065",
        lightColor: "#FFFFFF",
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain("viewBox=");
    });

    it("renders composite SVG with top CTA frame banner and brand attribution", async () => {
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        frameLabel: "SCAN ME",
        frameStyle: "banner-top",
        darkColor: "#5738F5",
        watermark: true,
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain("SCAN ME");
      // Free-plan attribution is opt-in via `watermark`.
      expect(svg).toContain("Made with QRslice");
      expect(svg).toContain('fill="#5738F5"');
    });

    it("renders composite SVG with bottom CTA frame banner", async () => {
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        frameLabel: "VISIT WEBSITE",
        frameStyle: "banner-bottom",
        darkColor: "#065F46",
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain("VISIT WEBSITE");
      // No watermark requested, so no attribution caption is rendered.
      expect(svg).not.toContain("Made with QRslice");
      expect(svg).toContain('fill="#065F46"');
    });

    it("renders composite SVG with card frame style", async () => {
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        frameLabel: "FOLLOW ME",
        frameStyle: "card",
        darkColor: "#0F172A",
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain('stroke="#0F172A"');
      expect(svg).toContain("FOLLOW ME");
    });

    it("renders composite SVG with centered logo badge and border halo", async () => {
      const logoUrl = "https://example.com/brand-logo.png";
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        customLogoUrl: logoUrl,
        logoHaloShape: "circle",
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain(`href="${logoUrl}"`);
      expect(svg).toContain('fill="#FFFFFF"');
      expect(svg).toContain("<clipPath");
      expect(svg).toContain("<circle");
    });

    it("renders composite SVG with square logo halo shape", async () => {
      const logoUrl = "https://example.com/square-logo.png";
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        customLogoUrl: logoUrl,
        logoHaloShape: "square",
      });

      expect(svg).toContain("<svg");
      expect(svg).toContain(`href="${logoUrl}"`);
      expect(svg).toContain("<clipPath");
      expect(svg).toContain("<rect");
    });

    it("safely escapes XML special characters in frame label", async () => {
      const svg = await renderCompositeQrSvg({
        payload,
        width: 512,
        frameLabel: "BUY & SAVE <NOW>",
      });

      expect(svg).toContain("BUY &amp; SAVE &lt;NOW&gt;");
      expect(svg).not.toContain("BUY & SAVE <NOW>");
    });

    it("renders composite PNG returning a valid base64 data URL with top banner", async () => {
      const pngUrl = await renderCompositeQrPng({
        payload,
        width: 512,
        frameLabel: "FOLLOW US",
        frameStyle: "banner-top",
        darkColor: "#0F172A",
      });

      expect(typeof pngUrl).toBe("string");
      expect(pngUrl).toMatch(/^data:image\/png;base64,/);
    });

    it("renders composite PNG with bottom banner and centered logo badge", async () => {
      const pngUrl = await renderCompositeQrPng({
        payload,
        width: 512,
        frameLabel: "SCAN ME",
        frameStyle: "banner-bottom",
        darkColor: "#5738F5",
        customLogoUrl: "https://example.com/emblem.png",
        logoHaloShape: "square",
      });

      expect(typeof pngUrl).toBe("string");
      expect(pngUrl).toMatch(/^data:image\/png;base64,/);
    });

    it("renders composite PNG without frame when custom logo is specified", async () => {
      const pngUrl = await renderCompositeQrPng({
        payload,
        width: 512,
        frameStyle: "none",
        customLogoUrl: "https://example.com/emblem.png",
      });

      expect(typeof pngUrl).toBe("string");
      expect(pngUrl).toMatch(/^data:image\/png;base64,/);
    });

    it("provides callable downloadQrPng and downloadQrSvg exports", () => {
      expect(typeof downloadQrPng).toBe("function");
      expect(typeof downloadQrSvg).toBe("function");
    });
  });

  describe("3. Dynamic QR Resolution & Input Validation", () => {
    it("resolveDynamicQrCore returns inactive/unfound structure when code is empty", async () => {
      const result = await resolveDynamicQrCore("");
      expect(result.found).toBe(false);
      expect(result.isActive).toBe(false);
      expect(result.destinationUrl).toBeNull();
    });

    it("resolveDynamicQrCore returns not found for non-existent code", async () => {
      const result = await resolveDynamicQrCore("non-existent-qr-slug-999");
      expect(result.found).toBe(false);
      expect(result.isActive).toBe(false);
      expect(result.destinationUrl).toBeNull();
    });

    it("recordScanTelemetry executes non-blockingly without throwing error", async () => {
      await expect(
        recordScanTelemetry({
          code: "test-code",
          qrId: "00000000-0000-0000-0000-000000000001",
          profileId: "00000000-0000-0000-0000-000000000002",
          userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5)",
          deviceType: "mobile",
          referrer: "https://instagram.com",
          timestamp: new Date().toISOString(),
        }),
      ).resolves.not.toThrow();
    });

    it("validateCreateDynamicQrInput validates destination URL, slug format, and qrStyle", () => {
      const valid = validateCreateDynamicQrInput({
        profileId: "00000000-0000-0000-0000-000000000001",
        code: "promo-code",
        destinationUrl: "https://mybrand.com/special",
        title: "Summer Promo",
        qrStyle: {
          darkColor: "#5738F5",
          frameStyle: "banner-bottom",
          frameLabel: "SCAN ME",
        },
      });
      expect(valid.code).toBe("promo-code");
      expect(valid.destinationUrl).toBe("https://mybrand.com/special");
      expect(valid.title).toBe("Summer Promo");
      expect(valid.qrStyle).toEqual({
        darkColor: "#5738F5",
        frameStyle: "banner-bottom",
        frameLabel: "SCAN ME",
      });

      // Invalid slug throws
      expect(() =>
        validateCreateDynamicQrInput({
          profileId: "00000000-0000-0000-0000-000000000001",
          code: "invalid slug with spaces",
          destinationUrl: "https://mybrand.com",
        }),
      ).toThrow();

      // Invalid destination URL throws
      expect(() =>
        validateCreateDynamicQrInput({
          profileId: "00000000-0000-0000-0000-000000000001",
          code: "valid-slug",
          destinationUrl: "not-a-valid-url",
        }),
      ).toThrow(/valid public destination url/i);
    });

    it("validateUpdateDynamicQrInput validates destination URL format when updated", () => {
      const valid = validateUpdateDynamicQrInput({
        id: "qr-1",
        profileId: "p-1",
        destinationUrl: "https://new-destination.com",
        isActive: false,
        qrStyle: { frameStyle: "banner-bottom" },
      });
      expect(valid.destinationUrl).toBe("https://new-destination.com");
      expect(valid.isActive).toBe(false);
      expect(valid.qrStyle).toEqual({ frameStyle: "banner-bottom" });

      // Invalid destination URL throws
      expect(() =>
        validateUpdateDynamicQrInput({
          id: "qr-1",
          profileId: "p-1",
          destinationUrl: "ftp://invalid-protocol",
        }),
      ).toThrow(/valid public destination url/i);
    });
  });
});
