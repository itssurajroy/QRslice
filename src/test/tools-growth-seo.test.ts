import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  ALL_TOOLS,
  TOOL_CATEGORIES,
  getToolById,
  getRelatedTools,
  searchTools,
  generateToolJsonLd,
  buildToolHead,
} from "@/lib/tools-catalog";
import { ToolsDirectoryPage } from "@/routes/tools/index";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { QrFallbackView } from "@/routes/r/$code";
import type { Profile } from "@/lib/types";

// Mock @tanstack/react-router
vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    Link: ({
      to,
      children,
      activeProps: _activeProps,
      ...props
    }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
      to?: string;
      activeProps?: unknown;
    }) => React.createElement("a", { href: to, ...props }, children),
    useNavigate: () => vi.fn(),
    createFileRoute: () => () => (comp: unknown) => comp,
  };
});

// Mock qrcode
vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockQrCodeDataUrl"),
  },
}));

const baseProfile: Omit<Profile, "user_id"> = {
  id: "test-profile-id",
  username: "testcreator",
  display_name: "Test Creator",
  bio: "Creator bio here",
  avatar_url: null,
  theme: "violet",
  background: null,
  upi_id: "testcreator@okhdfc",
  instagram: null,
  youtube: null,
  x_url: null,
  linkedin: null,
  plan: "free",
  custom_domain: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  active: true,
  remove_branding: false,
  qr_color: "#2E1065",
  verified_badge: "none",
  verified_at: null,
  verified_category: null,
};

describe("Phase 6: Free QR Tools, SEO & Growth Engine Suite", () => {
  // ==========================================
  // 1. Unified 14-Tool Directory Catalog
  // ==========================================
  describe("1. Unified 14-Tool Directory Catalog", () => {
    it("indexes exactly 14 free tools across QR and creator growth suites", () => {
      expect(ALL_TOOLS.length).toBe(14);

      const expectedToolIds = [
        "url-qr-generator",
        "upi-qr-generator",
        "wifi-qr-generator",
        "whatsapp-qr-generator",
        "vcard-qr-generator",
        "custom-qr-generator",
        "link-in-bio-qr-generator",
        "qr-code-scanner",
        "qr-generator",
        "utm-builder",
        "bio-generator",
        "income-calculator",
        "invoice-generator",
        "rate-calculator",
      ];

      expectedToolIds.forEach((id) => {
        const found = getToolById(id);
        expect(found, `Tool ${id} must exist in catalog`).toBeDefined();
        expect(found!.href.startsWith("/tools/")).toBe(true);
        expect(found!.name.length).toBeGreaterThan(0);
        expect(found!.description.length).toBeGreaterThan(0);
        expect(found!.features.length).toBeGreaterThan(0);
        expect(found!.keywords.length).toBeGreaterThan(0);
      });
    });

    it("verifies accurate category memberships across all 14 tools", () => {
      const qrSuite = ALL_TOOLS.filter((t) => t.categories.includes("qr-suite"));
      expect(qrSuite.length).toBe(8);
      expect(qrSuite.map((t) => t.id)).toEqual(
        expect.arrayContaining([
          "url-qr-generator",
          "upi-qr-generator",
          "wifi-qr-generator",
          "whatsapp-qr-generator",
          "vcard-qr-generator",
          "custom-qr-generator",
          "link-in-bio-qr-generator",
          "qr-generator",
        ]),
      );

      const scanner = ALL_TOOLS.filter((t) => t.categories.includes("scanner"));
      expect(scanner.length).toBe(1);
      expect(scanner[0]!.id).toBe("qr-code-scanner");

      const monetization = ALL_TOOLS.filter((t) => t.categories.includes("monetization"));
      expect(monetization.length).toBe(2);
      expect(monetization.map((t) => t.id)).toEqual(
        expect.arrayContaining(["upi-qr-generator", "invoice-generator"]),
      );

      const audience = ALL_TOOLS.filter((t) => t.categories.includes("audience"));
      expect(audience.length).toBe(4);
      expect(audience.map((t) => t.id)).toEqual(
        expect.arrayContaining([
          "bio-generator",
          "link-in-bio-qr-generator",
          "whatsapp-qr-generator",
          "vcard-qr-generator",
        ]),
      );

      const marketing = ALL_TOOLS.filter((t) => t.categories.includes("marketing"));
      expect(marketing.length).toBe(3);
      expect(marketing.map((t) => t.id)).toEqual(
        expect.arrayContaining(["utm-builder", "income-calculator", "rate-calculator"]),
      );
    });
  });

  // ==========================================
  // 2. Search & Filter Engine
  // ==========================================
  describe("2. Search & Category Filter Engine", () => {
    it("filters tools correctly by active category", () => {
      expect(searchTools(ALL_TOOLS, "all", "").length).toBe(14);
      expect(searchTools(ALL_TOOLS, "qr-suite", "").length).toBe(8);
      expect(searchTools(ALL_TOOLS, "scanner", "").length).toBe(1);
      expect(searchTools(ALL_TOOLS, "monetization", "").length).toBe(2);
      expect(searchTools(ALL_TOOLS, "audience", "").length).toBe(4);
      expect(searchTools(ALL_TOOLS, "marketing", "").length).toBe(3);
    });

    it("matches query against tool name, tagline, description, and keywords", () => {
      // By name
      const byName = searchTools(ALL_TOOLS, "all", "wifi");
      expect(byName.length).toBe(1);
      expect(byName[0]!.id).toBe("wifi-qr-generator");

      // By keyword: "gpay" -> UPI QR
      const byKeyword = searchTools(ALL_TOOLS, "all", "gpay");
      expect(byKeyword.some((t) => t.id === "upi-qr-generator")).toBe(true);

      // By keyword: "camera" -> Scanner
      const byCamera = searchTools(ALL_TOOLS, "all", "camera");
      expect(byCamera.some((t) => t.id === "qr-code-scanner")).toBe(true);

      // By keyword: "invoice" / "gst" -> Invoice Generator
      const byGst = searchTools(ALL_TOOLS, "all", "gst");
      expect(byGst.some((t) => t.id === "invoice-generator")).toBe(true);

      // Combined category + search query
      const combined = searchTools(ALL_TOOLS, "marketing", "utm");
      expect(combined.length).toBe(1);
      expect(combined[0]!.id).toBe("utm-builder");

      // Multi-word and tokenized query
      const multiTerm = searchTools(ALL_TOOLS, "all", "wifi qr");
      expect(multiTerm.some((t) => t.id === "wifi-qr-generator")).toBe(true);

      // Whitespace and case insensitivity
      const padded = searchTools(ALL_TOOLS, "all", "   SCANNER   ");
      expect(padded.some((t) => t.id === "qr-code-scanner")).toBe(true);

      // Special characters in query should not crash
      const special = searchTools(ALL_TOOLS, "all", "(*+?)[]");
      expect(Array.isArray(special)).toBe(true);

      // Non-existent search query
      const empty = searchTools(ALL_TOOLS, "all", "nonexistentquery_xyz");
      expect(empty.length).toBe(0);
    });
  });

  // ==========================================
  // 3. SEO Metadata & Schema.org JSON-LD
  // ==========================================
  describe("3. SEO Metadata & Schema.org JSON-LD", () => {
    it("generates Schema.org SoftwareApplication JSON-LD for every tool", () => {
      ALL_TOOLS.forEach((tool) => {
        const jsonLd = generateToolJsonLd(tool, "https://qrslice.com") as Record<string, unknown>;
        expect(jsonLd["@context"]).toBe("https://schema.org");
        expect(jsonLd["@type"]).toBe("SoftwareApplication");
        expect(jsonLd["name"]).toBe(tool.name);
        expect(jsonLd["url"]).toBe(`https://qrslice.com${tool.href}`);
        expect(jsonLd["operatingSystem"]).toBe("All");
        expect(jsonLd["applicationCategory"]).toBeDefined();

        const offers = jsonLd["offers"] as Record<string, unknown>;
        expect(offers).toBeDefined();
        expect(offers["price"]).toBe("0");
        expect(offers["priceCurrency"]).toBe("USD");
      });
    });

    it("builds indexable SEO head with canonical URL, OpenGraph, and JSON-LD script", () => {
      ALL_TOOLS.forEach((tool) => {
        const head = buildToolHead(tool.id, "qrslice.com");
        expect(head.meta.length).toBeGreaterThan(5);

        // Title and description
        const titleMeta = head.meta.find((m) => "title" in m);
        expect(titleMeta?.title).toBe(tool.seoTitle);

        const descMeta = head.meta.find((m) => m.name === "description");
        expect(descMeta?.content).toBe(tool.seoDescription);

        // OpenGraph
        const ogTitle = head.meta.find((m) => m.property === "og:title");
        expect(ogTitle?.content).toBe(tool.seoTitle);

        const ogUrl = head.meta.find((m) => m.property === "og:url");
        expect(ogUrl?.content).toBe(`https://qrslice.com${tool.href}`);

        // Canonical link
        expect(head.links).toEqual(
          expect.arrayContaining([{ rel: "canonical", href: `https://qrslice.com${tool.href}` }]),
        );

        // JSON-LD script
        expect(head.scripts.length).toBe(1);
        expect(head.scripts[0]!.type).toBe("application/ld+json");
        const parsed = JSON.parse(head.scripts[0]!.children);
        expect(parsed["@type"]).toBe("SoftwareApplication");
      });
    });

    it("returns safe fallback head for unknown tool id", () => {
      const fallback = buildToolHead("unknown-tool-id");
      expect(fallback.meta.length).toBeGreaterThan(0);
      expect(fallback.links.length).toBe(0);
    });
  });

  // ==========================================
  // 4. Related Tools Cross-Linking
  // ==========================================
  describe("4. Related Tools Cross-Linking", () => {
    it("returns 3 complementary tools excluding the current tool", () => {
      ALL_TOOLS.forEach((tool) => {
        const related = getRelatedTools(tool.id, 3);
        expect(related.length).toBe(3);
        expect(related.some((r) => r.id === tool.id)).toBe(false);

        // All related tools must have valid hrefs and names
        related.forEach((r) => {
          expect(r.href).toBeDefined();
          expect(r.name).toBeDefined();
        });
      });
    });
  });

  // ==========================================
  // 5. Viral Attribution Badge Visibility
  // ==========================================
  describe("5. Viral Growth Engine & Attribution Badge Visibility", () => {
    it("renders footer attribution badge on Free profile linking to /sign-up?ref=creator_footer", () => {
      render(
        React.createElement(PublicPageView, {
          profile: { ...baseProfile, plan: "free" },
          blocks: [],
          products: [],
          preview: true,
        }),
      );

      const badge = screen.getByRole("link", {
        name: /Create your free QR & Link in Bio • QRslice/i,
      });
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveAttribute("href", "/sign-up?ref=creator_footer");
    });

    it("renders footer attribution badge on Pro plan when remove_branding is false", () => {
      render(
        React.createElement(PublicPageView, {
          profile: { ...baseProfile, plan: "pro", remove_branding: false },
          blocks: [],
          products: [],
          preview: true,
        }),
      );

      const badge = screen.getByRole("link", {
        name: /Create your free QR & Link in Bio • QRslice/i,
      });
      expect(badge).toBeInTheDocument();
    });

    it("hides footer attribution badge on Pro plan when remove_branding is true", () => {
      render(
        React.createElement(PublicPageView, {
          profile: { ...baseProfile, plan: "pro", remove_branding: true },
          blocks: [],
          products: [],
          preview: true,
        }),
      );

      expect(
        screen.queryByRole("link", {
          name: /Create your free QR & Link in Bio • QRslice/i,
        }),
      ).toBeNull();
    });

    it("hides footer attribution badge on Business plan when remove_branding is true", () => {
      render(
        React.createElement(PublicPageView, {
          profile: { ...baseProfile, plan: "business", remove_branding: true },
          blocks: [],
          products: [],
          preview: true,
        }),
      );

      expect(
        screen.queryByRole("link", {
          name: /Create your free QR & Link in Bio • QRslice/i,
        }),
      ).toBeNull();
    });

    it("renders branded fallback page with CTA when dynamic QR is inactive or paused", () => {
      render(
        React.createElement(QrFallbackView, {
          qr: { found: true, isActive: false, destinationUrl: "https://example.com" },
          code: "pausedcode123",
        }),
      );

      expect(screen.getByText("This QR Code is Currently Paused")).toBeInTheDocument();
      expect(screen.getByText(/temporarily paused redirection/i)).toBeInTheDocument();
      expect(screen.getByText("qrslice.com/r/pausedcode123")).toBeInTheDocument();

      const cta = screen.getByRole("link", {
        name: /Claim Your Username & Build a QR Page/i,
      });
      expect(cta).toBeInTheDocument();
      expect(cta).toHaveAttribute("href", "/sign-up?ref=qr_fallback");
    });

    it("renders branded fallback page with CTA when dynamic QR is missing or expired", () => {
      render(
        React.createElement(QrFallbackView, {
          qr: { found: false, isActive: false },
          code: "expiredcode456",
        }),
      );

      expect(screen.getByText("QR Code Unavailable")).toBeInTheDocument();
      expect(
        screen.getByText(/does not exist, has expired, or may have been deleted/i),
      ).toBeInTheDocument();
      expect(screen.getByText("qrslice.com/r/expiredcode456")).toBeInTheDocument();

      const cta = screen.getByRole("link", {
        name: /Claim Your Username & Build a QR Page/i,
      });
      expect(cta).toBeInTheDocument();
      expect(cta).toHaveAttribute("href", "/sign-up?ref=qr_fallback");
    });
  });

  // ==========================================
  // 6. Tools Directory UI Component
  // ==========================================
  describe("6. Master Tools Hub UI Component (/tools/)", () => {
    it("renders all 14 tools and category tabs with badges", () => {
      render(React.createElement(ToolsDirectoryPage));

      // Verify category buttons exist with accurate labels
      TOOL_CATEGORIES.forEach((cat) => {
        expect(screen.getByRole("button", { name: cat.label })).toBeInTheDocument();
      });

      // Verify all 14 tool cards are rendered as headings
      ALL_TOOLS.forEach((tool) => {
        expect(screen.getByRole("heading", { name: tool.name })).toBeInTheDocument();
      });
    }, 15000);

    it("switches categories and updates displayed cards dynamically", () => {
      render(React.createElement(ToolsDirectoryPage));

      // Switch to Monetization & Invoicing (2 tools: UPI QR and Invoice Generator)
      const monetizationBtn = screen.getByRole("button", { name: "Monetization & Invoicing" });
      fireEvent.click(monetizationBtn);

      expect(screen.getByRole("heading", { name: "UPI QR Code Generator" })).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Creator Invoice Generator" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "WiFi QR Code Generator" })).toBeNull();
      expect(screen.queryByRole("heading", { name: "URL QR Code Generator" })).toBeNull();

      // Switch to Marketing & Growth (3 tools: UTM Builder, Rate Calculator, Income Calculator)
      const marketingBtn = screen.getByRole("button", { name: "Marketing & Growth" });
      fireEvent.click(marketingBtn);

      expect(screen.getByRole("heading", { name: "UTM Campaign Builder" })).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Creator Income Calculator" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Sponsorship Rate Calculator" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "UPI QR Code Generator" })).toBeNull();
    });

    it("filters tools interactively via search input and resets on empty state", () => {
      render(React.createElement(ToolsDirectoryPage));

      const searchInput = screen.getByPlaceholderText(/Search tools/i);
      fireEvent.change(searchInput, { target: { value: "sponsorship" } });

      expect(
        screen.getByRole("heading", { name: "Sponsorship Rate Calculator" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "WiFi QR Code Generator" })).toBeNull();

      // Non-existent search query shows empty state
      fireEvent.change(searchInput, { target: { value: "unmatchedterm123" } });
      expect(screen.getByText(/No matching QR tools found/i)).toBeInTheDocument();

      // Click Reset Search button
      const resetBtn = screen.getByRole("button", { name: /Reset Search/i });
      fireEvent.click(resetBtn);

      // All 14 tools restored
      expect(screen.getByRole("heading", { name: "WiFi QR Code Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "URL QR Code Generator" })).toBeInTheDocument();
    });
  });
});
