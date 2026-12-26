import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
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
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return rtlRender(ui, { wrapper });
}

// JSDOM lacks element scrolling APIs the category rail uses.
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

// Mock global ResizeObserver for Radix UI Slider in JSDOM
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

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
    }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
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

// Mock qrcode
vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockQrCodeDataUrl"),
  },
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

import { ToolsDirectoryPage } from "@/routes/tools/index";
import { UtmBuilderTool } from "@/routes/tools/utm-builder";
import { BioGeneratorTool } from "@/routes/tools/bio-generator";
import { InvoiceGeneratorTool } from "@/routes/tools/invoice-generator";
import { RateCalculatorTool } from "@/routes/tools/rate-calculator";

describe("Free Creator Tools Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
        write: vi.fn().mockResolvedValue(undefined),
      },
    });
    window.print = vi.fn();
  });

  // ==========================================
  // 1. Centralized Tools Directory
  // ==========================================
  describe("1. Centralized Tools Directory (/tools/)", () => {
    it("renders the directory headline and QR suite tools", () => {
      render(<ToolsDirectoryPage />);
      expect(screen.getByText(/Free QR Code Tools/i)).toBeInTheDocument();

      // 88 tools grouped by use; popular tools also appear in their
      // category section, so a heading can legitimately occur twice.
      expect(screen.getByText(/88 tools grouped by use/i)).toBeInTheDocument();
      const headingNames = screen.getAllByRole("heading").map((h) => h.textContent?.trim());
      for (const name of [
        "URL QR Code Generator",
        "UPI QR Code Generator",
        "WiFi QR Code Generator",
        "WhatsApp QR Generator",
        "vCard QR Generator",
        "Custom QR Designer",
        "Link-in-Bio QR Generator",
        "Online QR Code Scanner",
      ]) {
        expect(headingNames).toContain(name);
      }
    }, 20000);

    it("filters tools by category", () => {
      render(<ToolsDirectoryPage />);
      // Scanner now lives under the Apps & Code category.
      const scannerFilter = screen.getByRole("button", { name: "Apps & Code" });
      fireEvent.click(scannerFilter);

      expect(screen.getByRole("heading", { name: "Online QR Code Scanner" })).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "URL QR Code Generator" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "WiFi QR Code Generator" }),
      ).not.toBeInTheDocument();
    }, 20000);

    it("filters tools by search keyword", () => {
      render(<ToolsDirectoryPage />);
      const searchInput = screen.getByPlaceholderText(/Search tools/i);
      fireEvent.change(searchInput, { target: { value: "wifi" } });

      expect(screen.getByRole("heading", { name: "WiFi QR Code Generator" })).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Online QR Code Scanner" }),
      ).not.toBeInTheDocument();
    }, 20000);

    it("displays empty state when no tools match search", () => {
      render(<ToolsDirectoryPage />);
      const searchInput = screen.getByPlaceholderText(/Search tools/i);
      fireEvent.change(searchInput, { target: { value: "nonexistentkeywordxyz" } });

      expect(screen.getByText(/No matching tools found/i)).toBeInTheDocument();
    }, 20000);

    it("contains conversion CTA linking to /sign-up", () => {
      render(<ToolsDirectoryPage />);
      const ctas = screen.getAllByRole("link", {
        name: /Claim Your Free Profile|Get Started Free|Create Your Free QRslice/i,
      });
      expect(ctas.length).toBeGreaterThan(0);
      expect(ctas[0]!).toHaveAttribute("href", "/sign-up");
    }, 20000);
  });

  // ==========================================
  // 2. UTM Builder & Link Shortener Simulator
  // ==========================================
  describe("2. UTM Builder (/tools/utm-builder)", () => {
    it("renders with initial parameters and preview", () => {
      render(<UtmBuilderTool />);
      expect(
        screen.getByRole("heading", { name: "UTM Campaign Builder", level: 1 }),
      ).toBeInTheDocument();
      expect(screen.getByDisplayValue("https://qrslice.com/pricing")).toBeInTheDocument();
      expect(screen.getByText(/Your campaign URL/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          /https:\/\/qrslice\.com\/pricing\?utm_source=instagram&utm_medium=bio&utm_campaign=spring_launch/,
        ),
      ).toBeInTheDocument();
    });

    it("normalizes URLs lacking a protocol by prepending https://", () => {
      render(<UtmBuilderTool />);
      const urlInput = screen.getByLabelText(/Destination page address/i);
      fireEvent.change(urlInput, { target: { value: "example.com/summer-drop" } });

      expect(
        screen.getByText(/https:\/\/example\.com\/summer-drop\?utm_source=/i),
      ).toBeInTheDocument();
    });

    it("applies preset chips when clicked", () => {
      render(<UtmBuilderTool />);
      const ytPreset = screen.getByRole("button", { name: "YouTube description" });
      fireEvent.click(ytPreset);

      expect(screen.getByDisplayValue("youtube")).toBeInTheDocument();
      expect(screen.getByDisplayValue("video_desc")).toBeInTheDocument();
      expect(screen.getByDisplayValue("channel_traffic")).toBeInTheDocument();
    });

    it("auto-cleans parameters with lowercase and underscores", () => {
      render(<UtmBuilderTool />);
      const sourceInput = screen.getByLabelText(/Source \(utm_source\)/i);
      fireEvent.change(sourceInput, { target: { value: "Instagram Reels" } });

      // Auto-cleaned: lowercased, spaces become underscores.
      // Appears in the built URL and again as a parameter chip.
      expect(screen.getAllByText(/utm_source=instagram_reels/i).length).toBeGreaterThanOrEqual(1);
    });

    it("does not invent a short link; explains dynamic links instead", () => {
      render(<UtmBuilderTool />);
      // A made-up short address would not redirect anywhere, so the tool
      // says so plainly and points at real dynamic links / plans.
      expect(screen.getByText(/it does not create or reserve any short link/i)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /short link/i })).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Compare plans/i })).toHaveAttribute(
        "href",
        "/pricing",
      );
    });

    it("copies full campaign URL on click", async () => {
      render(<UtmBuilderTool />);
      const copyBtn = screen.getByRole("button", { name: /Copy campaign URL/i });
      fireEvent.click(copyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "https://qrslice.com/pricing?utm_source=instagram&utm_medium=bio&utm_campaign=spring_launch",
      );
    });

    it("contains persistent conversion CTA opening the sign-up auth modal", () => {
      render(<UtmBuilderTool />);
      const onOpenAuth = vi.fn();
      window.addEventListener("qrslice:open-auth", onOpenAuth);
      const ctas = screen.getAllByRole("button", { name: /Start free/i });
      expect(ctas.length).toBeGreaterThan(0);
      fireEvent.click(ctas[0]!);
      expect(onOpenAuth).toHaveBeenCalledTimes(1);
      expect((onOpenAuth.mock.calls[0]![0] as CustomEvent).detail).toBe("sign-up");
      window.removeEventListener("qrslice:open-auth", onOpenAuth);
    });
  });

  // ==========================================
  // 3. Bio & Caption Generator
  // ==========================================
  describe("3. Bio & Caption Generator (/tools/bio-generator)", () => {
    it("renders platforms with character limits", () => {
      render(<BioGeneratorTool />);
      expect(
        screen.getByRole("heading", { name: "Creator Bio & Caption Generator", level: 1 }),
      ).toBeInTheDocument();
      // Platform buttons carry their character limits.
      expect(screen.getByRole("button", { name: /Instagram \(150c\)/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /TikTok \(80c\)/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /X \(Twitter\) \(160c\)/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /LinkedIn \(220c\)/i })).toBeInTheDocument();
    });

    it("adjusts character constraint when switching to TikTok (80 chars)", () => {
      render(<BioGeneratorTool />);
      const tiktokBtn = screen.getByRole("button", { name: /TikTok/i });
      fireEvent.click(tiktokBtn);

      expect(screen.getByText(/80 chars/i)).toBeInTheDocument();
    });

    it("produces 5 distinct bio variations", () => {
      render(<BioGeneratorTool />);
      expect(screen.getByText("Clear and Direct")).toBeInTheDocument();
      expect(screen.getByText("Punchy One-Liner")).toBeInTheDocument();
      expect(screen.getByText("Proof First")).toBeInTheDocument();
      expect(screen.getByText("Community Builder")).toBeInTheDocument();
      expect(screen.getByText("Witty & Authentic")).toBeInTheDocument();
    });

    it("updates niche sample data when switching niche", () => {
      render(<BioGeneratorTool />);
      const financeBtn = screen.getByRole("button", { name: "Finance & Wealth" });
      fireEvent.click(financeBtn);

      expect(
        screen.getByDisplayValue(/Explaining saving and index investing basics/i),
      ).toBeInTheDocument();
      expect(screen.getByDisplayValue(/Sharing my own investing journal/i)).toBeInTheDocument();
    });

    it("copies bio text to clipboard when copy button clicked", async () => {
      render(<BioGeneratorTool />);
      const copyBtns = screen.getAllByRole("button", { name: /^Copy .* bio$/i });
      fireEvent.click(copyBtns[0]!);

      expect(navigator.clipboard.writeText).toHaveBeenCalled();
    });

    it("renders live phone preview card with creator name", () => {
      render(<BioGeneratorTool />);
      const nameInput = screen.getByLabelText(/Name or Handle/i);
      fireEvent.change(nameInput, { target: { value: "Jordan Taylor" } });

      expect(screen.getByText("Jordan Taylor")).toBeInTheDocument();
      expect(screen.getByText("@jordantaylor")).toBeInTheDocument();
    });

    it("contains persistent conversion CTA linking to /sign-up", () => {
      render(<BioGeneratorTool />);
      const cta = screen.getByRole("link", { name: /Create Your Bio Page Free/i });
      expect(cta).toHaveAttribute("href", "/sign-up");
    });
  });

  // ==========================================
  // 4. Creator Invoice Generator
  // ==========================================
  describe("4. Creator Invoice Generator (/tools/invoice-generator)", () => {
    it("renders invoice form, table, and financial summary", () => {
      render(<InvoiceGeneratorTool />);
      expect(screen.getByText("INVOICE")).toBeInTheDocument();
      expect(screen.getByText(/Subtotal/i)).toBeInTheDocument();
      expect(screen.getByText(/Grand Total/i)).toBeInTheDocument();
      expect(screen.getByText(/Balance Due/i)).toBeInTheDocument();
    });

    it("computes subtotal correctly from line items", () => {
      render(<InvoiceGeneratorTool />);
      // Default sample items:
      // Item 1: 1 * 15,000 = 15,000
      // Item 2: 2 * 5,000 = 10,000
      // Item 3: 1 * 5,000 = 5,000
      // Subtotal = 30,000, rendered with 2 decimals (en-IN).
      expect(screen.getAllByText("₹30,000.00").length).toBeGreaterThanOrEqual(1);
    });

    it("computes tax amount and grand total with 18% GST", () => {
      render(<InvoiceGeneratorTool />);
      // 30,000 * 18% = 5,400 tax; Grand Total = 35,400 (en-IN, 2 decimals)
      expect(screen.getByText("+₹5,400.00")).toBeInTheDocument();
      expect(screen.getAllByText("₹35,400.00").length).toBeGreaterThanOrEqual(1);
    });

    it("computes balance due after deposit amount paid", () => {
      render(<InvoiceGeneratorTool />);
      const amountPaidInput = screen.getByLabelText(/Amount Paid/i);
      fireEvent.change(amountPaidInput, { target: { value: "10400" } });

      // Balance Due = 35,400 - 10,400 = 25,000 (en-IN, 2 decimals)
      expect(screen.getByText("₹25,000.00")).toBeInTheDocument();
    });

    it("adds a line item when clicking Add Deliverable", () => {
      render(<InvoiceGeneratorTool />);
      const addBtn = screen.getByRole("button", { name: /Add Deliverable \/ Line Item/i });
      fireEvent.click(addBtn);

      const descInputs = screen.getAllByPlaceholderText(/Item or deliverable description/i);
      expect(descInputs.length).toBe(4);
    });

    it("loads sample templates when clicked", () => {
      render(<InvoiceGeneratorTool />);
      const ugcTemplateBtn = screen.getByRole("button", { name: "UGC Creator Bundle" });
      fireEvent.click(ugcTemplateBtn);

      expect(
        screen.getByDisplayValue(/High-Retention TikTok\/Reel Ad Creative Concept \(Raw 4K\)/i),
      ).toBeInTheDocument();
    });

    it("triggers window.print when print button clicked", () => {
      render(<InvoiceGeneratorTool />);
      const printBtn = screen.getByRole("button", { name: /Print \/ Save as PDF/i });
      fireEvent.click(printBtn);

      expect(window.print).toHaveBeenCalledTimes(1);
    });

    it("contains persistent conversion CTA linking to /sign-up", () => {
      render(<InvoiceGeneratorTool />);
      const cta = screen.getByRole("link", { name: /Get Started with QRslice Free/i });
      expect(cta).toHaveAttribute("href", "/sign-up");
    });
  });

  // ==========================================
  // 5. Sponsorship Rate Calculator
  // ==========================================
  describe("5. Sponsorship Rate Calculator (/tools/rate-calculator)", () => {
    it("renders platform selectors, metrics, and 3-tier rates", () => {
      render(<RateCalculatorTool />);
      expect(
        screen.getByRole("heading", { name: "Sponsorship Rate Calculator", level: 1 }),
      ).toBeInTheDocument();
      expect(screen.getByText("Illustrative Quote")).toBeInTheDocument();
      expect(screen.getByText(/Floor Rate \(80%\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Premium \(130%\)/i)).toBeInTheDocument();
    });

    it("calculates fallback views based on platform follower ratio", () => {
      render(<RateCalculatorTool />);
      // Default: YouTube (15%), 20,000 followers => 3,000 estimated views
      expect(screen.getByPlaceholderText("Auto (~3,000)")).toBeInTheDocument();
      expect(
        screen.getByText(/3,000 average views \(estimated from followers\)/i),
      ).toBeInTheDocument();
    });

    it("adjusts rates when changing creator niche", () => {
      render(<RateCalculatorTool />);
      const financeBtn = screen.getByRole("button", { name: "Finance & Investing" });
      fireEvent.click(financeBtn);

      expect(screen.getByText(/Model niche adjustment: 1.85x/i)).toBeInTheDocument();
    });

    it("toggles currency between INR (₹) and USD ($)", () => {
      render(<RateCalculatorTool />);
      const usdBtn = screen.getByRole("button", { name: "$ USD" });
      fireEvent.click(usdBtn);

      const usd = screen.getByRole("button", { name: "$ USD" });
      expect(usd).toHaveAttribute("aria-pressed", "true");
      expect(usd).toHaveClass("bg-[#5738F5]");
      expect(screen.getByRole("button", { name: "₹ INR" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    });

    it("formats ready-to-send pitch quote and copies on click", async () => {
      render(<RateCalculatorTool />);
      const copyQuoteBtn = screen.getByRole("button", { name: /Copy Quote/i });
      fireEvent.click(copyQuoteBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("Deliverables Package:"),
      );
    });

    it("contains persistent conversion CTA linking to /sign-up", () => {
      render(<RateCalculatorTool />);
      const cta = screen.getByRole("link", { name: /Create Your QRslice Page/i });
      expect(cta).toHaveAttribute("href", "/sign-up");
    });
  });
});
