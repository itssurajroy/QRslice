import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_SETTINGS } from "@/lib/site-settings";

// Pages now read site settings / ad slots via react-query (provided by the
// app root in production), so tests render inside a QueryClientProvider.
function render(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  // Seed the public site-settings query with the built-in defaults (the
  // same fallback useSiteSettings renders while loading) so no server
  // function runs in tests.
  queryClient.setQueryData(["public-site-settings"], {
    integrations: DEFAULT_SETTINGS.integrations,
    site: DEFAULT_SETTINGS.site,
    plans: DEFAULT_SETTINGS.plans,
  });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return rtlRender(ui, { wrapper });
}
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

// Mock Supabase client: public pages check auth state in the header /
// tool shell. Tests run signed out, with no .env configured.
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

// JSDOM lacks element scrolling APIs the category rail uses.
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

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
  // 1. Unified 88-Tool Directory Catalog
  // ==========================================
  describe("1. Unified 88-Tool Directory Catalog", () => {
    it("indexes exactly 88 free tools across QR and creator growth suites", () => {
      expect(ALL_TOOLS.length).toBe(88);
      // Slugs are unique and every tool is fully described for SEO/cards.
      expect(new Set(ALL_TOOLS.map((t) => t.id)).size).toBe(88);
      ALL_TOOLS.forEach((tool) => {
        expect(tool.href).toBe(`/tools/${tool.id}`);
        expect(tool.name.length).toBeGreaterThan(0);
        expect(tool.description.length).toBeGreaterThan(0);
        expect(tool.features.length).toBeGreaterThan(0);
        expect(tool.keywords.length).toBeGreaterThan(0);
        expect(tool.categories.length).toBeGreaterThan(0);
      });

      // The original 14 tools are all still in the catalog.
      const originalToolIds = [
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
      originalToolIds.forEach((id) => {
        expect(getToolById(id), `Tool ${id} must exist in catalog`).toBeDefined();
      });
    });

    it("verifies accurate category memberships across all 88 tools", () => {
      // Current taxonomy: 9 by-use categories (+ "all"). Counts include
      // secondary memberships, so they sum to more than 88.
      expect(TOOL_CATEGORIES.map((c) => c.id)).toEqual([
        "all",
        "link-content",
        "social-messaging",
        "music-streaming",
        "google-suite",
        "business-productivity",
        "ecommerce-payments",
        "hospitality",
        "apps-code",
        "fun-creator",
      ]);
      const counts = Object.fromEntries(
        TOOL_CATEGORIES.filter((c) => c.id !== "all").map((c) => [
          c.id,
          ALL_TOOLS.filter((t) => t.categories.includes(c.id)).length,
        ]),
      );
      expect(counts).toEqual({
        "link-content": 16,
        "social-messaging": 26,
        "music-streaming": 5,
        "google-suite": 9,
        "business-productivity": 47,
        "ecommerce-payments": 16,
        hospitality: 12,
        "apps-code": 6,
        "fun-creator": 25,
      });

      // Primary categories partition the catalog exactly.
      const primaryTotal = TOOL_CATEGORIES.filter((c) => c.id !== "all").reduce(
        (sum, c) => sum + ALL_TOOLS.filter((t) => t.categories[0] === c.id).length,
        0,
      );
      expect(primaryTotal).toBe(88);

      // Spot-check memberships that drive the directory grouping.
      expect(getToolById("qr-code-scanner")!.categories).toEqual(["apps-code"]);
      expect(getToolById("upi-qr-generator")!.categories[0]).toBe("ecommerce-payments");
      expect(getToolById("wifi-qr-generator")!.categories[0]).toBe("hospitality");
      expect(getToolById("bio-generator")!.categories[0]).toBe("fun-creator");
      expect(getToolById("utm-builder")!.categories[0]).toBe("business-productivity");
      expect(getToolById("google-review-qr-generator")!.categories[0]).toBe("google-suite");
      expect(getToolById("spotify-qr-generator")!.categories[0]).toBe("music-streaming");
      expect(getToolById("instagram-qr-generator")!.categories[0]).toBe("social-messaging");
      expect(getToolById("url-qr-generator")!.categories).toEqual(["link-content"]);
    });
  });

  // ==========================================
  // 2. Search & Filter Engine
  // ==========================================
  describe("2. Search & Category Filter Engine", () => {
    it("filters tools correctly by active category", () => {
      expect(searchTools(ALL_TOOLS, "all", "").length).toBe(88);
      // Current categories (secondary memberships included).
      expect(searchTools(ALL_TOOLS, "link-content", "").length).toBe(16);
      expect(searchTools(ALL_TOOLS, "social-messaging", "").length).toBe(26);
      expect(searchTools(ALL_TOOLS, "music-streaming", "").length).toBe(5);
      expect(searchTools(ALL_TOOLS, "google-suite", "").length).toBe(9);
      expect(searchTools(ALL_TOOLS, "business-productivity", "").length).toBe(47);
      expect(searchTools(ALL_TOOLS, "ecommerce-payments", "").length).toBe(16);
      expect(searchTools(ALL_TOOLS, "hospitality", "").length).toBe(12);
      expect(searchTools(ALL_TOOLS, "apps-code", "").length).toBe(6);
      expect(searchTools(ALL_TOOLS, "fun-creator", "").length).toBe(25);
      // Legacy category ids still resolve onto the current taxonomy.
      expect(searchTools(ALL_TOOLS, "qr-suite", "").length).toBe(16);
      expect(searchTools(ALL_TOOLS, "scanner", "").length).toBe(6);
      expect(searchTools(ALL_TOOLS, "monetization", "").length).toBe(56);
      expect(searchTools(ALL_TOOLS, "audience", "").length).toBe(38);
      expect(searchTools(ALL_TOOLS, "marketing", "").length).toBe(47);
    });

    it("matches query against tool name, tagline, description, and keywords", () => {
      // By name (other hospitality tools may also mention WiFi)
      const byName = searchTools(ALL_TOOLS, "all", "wifi");
      expect(byName.some((t) => t.id === "wifi-qr-generator")).toBe(true);

      // By keyword: "gpay" -> UPI QR
      const byKeyword = searchTools(ALL_TOOLS, "all", "gpay");
      expect(byKeyword.some((t) => t.id === "upi-qr-generator")).toBe(true);

      // By keyword: "camera" -> Scanner
      const byCamera = searchTools(ALL_TOOLS, "all", "camera");
      expect(byCamera.some((t) => t.id === "qr-code-scanner")).toBe(true);

      // By keyword: "invoice" / "gst" -> Invoice Generator
      const byGst = searchTools(ALL_TOOLS, "all", "gst");
      expect(byGst.some((t) => t.id === "invoice-generator")).toBe(true);

      // Combined category + search query ("marketing" is the legacy
      // alias for business-productivity)
      const combined = searchTools(ALL_TOOLS, "marketing", "utm");
      expect(combined.some((t) => t.id === "utm-builder")).toBe(true);
      expect(combined.every((t) => t.categories.includes("business-productivity"))).toBe(true);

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
        expect(offers["priceCurrency"]).toBe("INR");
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

        // JSON-LD scripts: SoftwareApplication, BreadcrumbList, plus HowTo/FAQ
        expect(head.scripts.length).toBe(3);
        expect(head.scripts[0]!.type).toBe("application/ld+json");
        const parsed = JSON.parse(head.scripts[0]!.children);
        expect(parsed["@type"]).toBe("SoftwareApplication");
        const breadcrumb = JSON.parse(head.scripts[1]!.children);
        expect(breadcrumb["@type"]).toBe("BreadcrumbList");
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
        name: /Create your free QR & link in bio QRslice/i,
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
        name: /Create your free QR & link in bio QRslice/i,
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
          name: /Create your free QR & link in bio QRslice/i,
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
          name: /Create your free QR & link in bio QRslice/i,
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

      expect(screen.getByText("This QR code is paused")).toBeInTheDocument();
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

      expect(screen.getByText("QR code not found")).toBeInTheDocument();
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
    it("renders all 84 tools and category tabs with badges", () => {
      render(React.createElement(ToolsDirectoryPage));

      // Category filter chips carry their exact labels as aria-labels.
      TOOL_CATEGORIES.forEach((cat) => {
        expect(screen.getByRole("button", { name: cat.label })).toBeInTheDocument();
      });

      // Every tool card is rendered (popular tools repeat in their
      // category section, so collect heading names once).
      const headingNames = new Set(
        screen.getAllByRole("heading").map((h) => h.textContent?.trim()),
      );
      ALL_TOOLS.forEach((tool) => {
        expect(headingNames.has(tool.name), `Missing card for ${tool.name}`).toBe(true);
      });
    }, 20000);

    it("switches categories and updates displayed cards dynamically", () => {
      render(React.createElement(ToolsDirectoryPage));

      // Music & Streaming: Spotify/Apple Music in, WiFi/URL out.
      fireEvent.click(screen.getByRole("button", { name: "Music & Streaming" }));
      expect(screen.getByRole("heading", { name: "Spotify QR Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Apple Music QR Generator" })).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "WiFi QR Code Generator" })).toBeNull();
      expect(screen.queryByRole("heading", { name: "URL QR Code Generator" })).toBeNull();

      // Google Suite: Google Review in, Spotify out.
      fireEvent.click(screen.getByRole("button", { name: "Google Suite" }));
      expect(
        screen.getByRole("heading", { name: "Google Review QR Generator" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Spotify QR Generator" })).toBeNull();
    }, 20000);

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
      expect(screen.getByText(/No matching tools found/i)).toBeInTheDocument();

      // Click Reset Search button
      const resetBtn = screen.getByRole("button", { name: /Reset search/i });
      fireEvent.click(resetBtn);

      // Directory restored
      expect(
        screen.getAllByRole("heading", { name: "WiFi QR Code Generator" }).length,
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getAllByRole("heading", { name: "URL QR Code Generator" }).length,
      ).toBeGreaterThanOrEqual(1);
    }, 20000);
  });
});
