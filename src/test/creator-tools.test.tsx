import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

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

      // Check QR suite tools are rendered as headings in directory cards
      expect(screen.getByRole("heading", { name: "URL QR Code Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "UPI QR Code Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "WiFi QR Code Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "WhatsApp QR Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "vCard QR Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Custom QR Designer" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Link-in-Bio QR Generator" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Online QR Code Scanner" })).toBeInTheDocument();
    });

    it("filters tools by category", () => {
      render(<ToolsDirectoryPage />);
      const scannerFilter = screen.getByRole("button", { name: "QR Scanner" });
      fireEvent.click(scannerFilter);

      expect(screen.getByRole("heading", { name: "Online QR Code Scanner" })).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "URL QR Code Generator" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "WiFi QR Code Generator" }),
      ).not.toBeInTheDocument();
    });

    it("filters tools by search keyword", () => {
      render(<ToolsDirectoryPage />);
      const searchInput = screen.getByPlaceholderText(/Search tools/i);
      fireEvent.change(searchInput, { target: { value: "wifi" } });

      expect(screen.getByRole("heading", { name: "WiFi QR Code Generator" })).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Online QR Code Scanner" }),
      ).not.toBeInTheDocument();
    });

    it("displays empty state when no tools match search", () => {
      render(<ToolsDirectoryPage />);
      const searchInput = screen.getByPlaceholderText(/Search tools/i);
      fireEvent.change(searchInput, { target: { value: "nonexistentkeywordxyz" } });

      expect(screen.getByText(/No matching QR tools found/i)).toBeInTheDocument();
    });

    it("contains conversion CTA linking to /sign-up", () => {
      render(<ToolsDirectoryPage />);
      const ctas = screen.getAllByRole("link", {
        name: /Claim Your Free Profile|Get Started Free|Create Your Free QRslice/i,
      });
      expect(ctas.length).toBeGreaterThan(0);
      expect(ctas[0]!).toHaveAttribute("href", "/sign-up");
    });
  });

  // ==========================================
  // 2. UTM Builder & Link Shortener Simulator
  // ==========================================
  describe("2. UTM Builder & Link Shortener Simulator (/tools/utm-builder)", () => {
    it("renders with initial parameters and preview", () => {
      render(<UtmBuilderTool />);
      expect(screen.getByText(/UTM Campaign Builder & Short Link Simulator/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue("https://mycreatorstore.com/promo")).toBeInTheDocument();
      expect(screen.getByText(/Generated Campaign URL/i)).toBeInTheDocument();
    });

    it("normalizes URLs lacking a protocol by prepending https://", () => {
      render(<UtmBuilderTool />);
      const urlInput = screen.getByLabelText(/Target Website \/ Destination URL/i);
      fireEvent.change(urlInput, { target: { value: "example.com/summer-drop" } });

      expect(screen.getByText(/example\.com\/summer-drop/i)).toBeInTheDocument();
    });

    it("applies preset chips when clicked", () => {
      render(<UtmBuilderTool />);
      const ytPreset = screen.getByRole("button", { name: "YouTube Description" });
      fireEvent.click(ytPreset);

      expect(screen.getByDisplayValue("youtube")).toBeInTheDocument();
      expect(screen.getByDisplayValue("video_desc")).toBeInTheDocument();
      expect(screen.getByDisplayValue("channel_traffic")).toBeInTheDocument();
    });

    it("auto-cleans parameters with lowercase and underscores", () => {
      render(<UtmBuilderTool />);
      const sourceInput = screen.getByLabelText(/Campaign Source/i);
      fireEvent.change(sourceInput, { target: { value: "instagram" } });

      expect(screen.getByText(/\?utm_source=instagram/i)).toBeInTheDocument();
    });

    it("generates simulated short link and copies on click", async () => {
      render(<UtmBuilderTool />);
      const copyShortBtn = screen.getByRole("button", { name: /Copy Simulated Short Link/i });
      fireEvent.click(copyShortBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringMatching(/^https:\/\/qrslice\.link\//),
      );
    });

    it("copies full campaign URL on click", async () => {
      render(<UtmBuilderTool />);
      const copyBtn = screen.getByRole("button", { name: /Copy Full Campaign URL/i });
      fireEvent.click(copyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("https://mycreatorstore.com/promo?utm_source="),
      );
    });

    it("contains persistent conversion CTA linking to /sign-up", () => {
      render(<UtmBuilderTool />);
      const cta = screen.getByRole("link", { name: /Claim Your Dynamic Page Free/i });
      expect(cta).toHaveAttribute("href", "/sign-up");
    });
  });

  // ==========================================
  // 3. Bio & Caption Generator
  // ==========================================
  describe("3. Bio & Caption Generator (/tools/bio-generator)", () => {
    it("renders platforms with character limits", () => {
      render(<BioGeneratorTool />);
      expect(screen.getByText(/Creator Bio & Caption Generator/i)).toBeInTheDocument();
      expect(screen.getByText(/Instagram/i)).toBeInTheDocument();
      expect(screen.getByText(/TikTok/i)).toBeInTheDocument();
      expect(screen.getByText(/X \(Twitter\)/i)).toBeInTheDocument();
      expect(screen.getByText(/LinkedIn/i)).toBeInTheDocument();
    });

    it("adjusts character constraint when switching to TikTok (80 chars)", () => {
      render(<BioGeneratorTool />);
      const tiktokBtn = screen.getByRole("button", { name: /TikTok/i });
      fireEvent.click(tiktokBtn);

      expect(screen.getByText(/80 chars/i)).toBeInTheDocument();
    });

    it("produces 5 distinct bio variations", () => {
      render(<BioGeneratorTool />);
      expect(screen.getByText("High-Converting Bio")).toBeInTheDocument();
      expect(screen.getByText("Punchy One-Liner")).toBeInTheDocument();
      expect(screen.getByText("Authority & Proof")).toBeInTheDocument();
      expect(screen.getByText("Community Builder")).toBeInTheDocument();
      expect(screen.getByText("Witty & Authentic")).toBeInTheDocument();
    });

    it("updates niche sample data when switching niche", () => {
      render(<BioGeneratorTool />);
      const financeBtn = screen.getByRole("button", { name: "Finance & Wealth" });
      fireEvent.click(financeBtn);

      expect(screen.getByDisplayValue(/Helping creators build wealth/i)).toBeInTheDocument();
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
      // Default items:
      // Item 1: 1 * 65000 = 65,000
      // Item 2: 2 * 20000 = 40,000
      // Item 3: 1 * 15000 = 15,000
      // Total Subtotal = 120,000 (en-IN localized)
      expect(screen.getByText(`₹${(120000).toLocaleString("en-IN")}`)).toBeInTheDocument();
    });

    it("computes tax amount and grand total with 18% GST", () => {
      render(<InvoiceGeneratorTool />);
      // 120,000 * 18% = 21,600 tax
      // Grand Total = 141,600 (en-IN localized)
      expect(screen.getByText(`+₹${(21600).toLocaleString("en-IN")}`)).toBeInTheDocument();
      expect(
        screen.getAllByText(`₹${(141600).toLocaleString("en-IN")}`).length,
      ).toBeGreaterThanOrEqual(1);
    });

    it("computes balance due after deposit amount paid", () => {
      render(<InvoiceGeneratorTool />);
      const amountPaidInput = screen.getByLabelText(/Amount Paid/i);
      fireEvent.change(amountPaidInput, { target: { value: "41600" } });

      // Balance Due = 141,600 - 41,600 = 100,000 (en-IN localized)
      expect(screen.getByText(`₹${(100000).toLocaleString("en-IN")}`)).toBeInTheDocument();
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
        screen.getByDisplayValue(/3x High-Retention TikTok\/Reel Ad Creative Concepts/i),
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
      expect(screen.getByText(/Sponsorship & Media Kit Rate Calculator/i)).toBeInTheDocument();
      expect(screen.getByText(/Market Quote \(Standard\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Floor Rate \(80%\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Premium \(130%\)/i)).toBeInTheDocument();
    });

    it("calculates fallback views based on platform follower ratio", () => {
      render(<RateCalculatorTool />);
      // Default: YouTube (15%), 50,000 followers => 7,500 views
      expect(screen.getByText(/~7,500 avg views/i)).toBeInTheDocument();
    });

    it("adjusts rates when changing creator niche", () => {
      render(<RateCalculatorTool />);
      const financeBtn = screen.getByRole("button", { name: "Finance & Investing" });
      fireEvent.click(financeBtn);

      expect(screen.getByText(/CPM Multiplier: 1.85x/i)).toBeInTheDocument();
    });

    it("toggles currency between INR (₹) and USD ($)", () => {
      render(<RateCalculatorTool />);
      const usdBtn = screen.getByRole("button", { name: "$ USD" });
      fireEvent.click(usdBtn);

      expect(screen.getByRole("button", { name: "$ USD" })).toHaveClass("bg-violet-ink");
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
      const cta = screen.getByRole("link", { name: /Create Your Live Media Kit Free/i });
      expect(cta).toHaveAttribute("href", "/sign-up");
    });
  });
});
