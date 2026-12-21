import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Printer, Plus, Trash2, ArrowRight, ShieldCheck, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";

export const Route = createFileRoute("/tools/invoice-generator")({
  head: () => buildToolHead("invoice-generator"),
  pendingComponent: PanelPending,
  component: InvoiceGeneratorTool,
});

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

interface Currency {
  code: string;
  symbol: string;
}

const CURRENCIES: Currency[] = [
  { code: "INR", symbol: "₹" },
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
  { code: "CAD", symbol: "CA$" },
  { code: "AUD", symbol: "A$" },
];

const TEMPLATES = [
  {
    name: "Brand Sponsorship",
    description: "YouTube Integration & Instagram Reels Package",
    items: [
      {
        id: "1",
        description: "60-second Dedicated YouTube Mid-roll Integration",
        quantity: 1,
        unitPrice: 15000,
      },
      {
        id: "2",
        description: "Instagram Reel Deliverable (Co-authored)",
        quantity: 2,
        unitPrice: 5000,
      },
      {
        id: "3",
        description: "30-Day Paid Ad Whitelisting & Digital Usage Rights",
        quantity: 1,
        unitPrice: 5000,
      },
    ],
    terms: "Net 30",
    taxRate: 18,
  },
  {
    name: "UGC Creator Bundle",
    description: "TikTok & Reel Ad Creative Assets",
    items: [
      {
        id: "1",
        description: "High-Retention TikTok/Reel Ad Creative Concept (Raw 4K)",
        quantity: 3,
        unitPrice: 4000,
      },
      {
        id: "2",
        description: "Full Commercial Paid Advertising Usage (90 Days)",
        quantity: 1,
        unitPrice: 8000,
      },
      {
        id: "3",
        description: "Hook & Script Optimization + 2 Revision Rounds",
        quantity: 1,
        unitPrice: 3000,
      },
    ],
    terms: "Net 15",
    taxRate: 18,
  },
  {
    name: "Podcast & Newsletter",
    description: "Audio Host-Read & Primary Newsletter Ad Slot",
    items: [
      {
        id: "1",
        description: "Host-Read 45-second Mid-roll Podcast Sponsorship (2 Episodes)",
        quantity: 2,
        unitPrice: 6000,
      },
      {
        id: "2",
        description: "Primary Top Header Sponsor Slot in Weekly Creator Newsletter",
        quantity: 2,
        unitPrice: 4000,
      },
    ],
    terms: "Due on Receipt",
    taxRate: 18,
  },
  {
    name: "Freelance Content Production",
    description: "Video Editing, Thumbnails & Scripting",
    items: [
      {
        id: "1",
        description: "High-Retention Short-Form Video Editing (with sound design & captions)",
        quantity: 8,
        unitPrice: 1500,
      },
      {
        id: "2",
        description: "Custom High-CTR YouTube Thumbnail Designs",
        quantity: 4,
        unitPrice: 800,
      },
    ],
    terms: "Net 15",
    taxRate: 0,
  },
];

function formatMoney(symbol: string, value: number, locale: string): string {
  return `${symbol}${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function InvoiceGeneratorTool() {
  useToolOpen("invoice-generator");
  const [currency, setCurrency] = useState<Currency>(CURRENCIES[0]!);
  const [invoiceNumber, setInvoiceNumber] = useState("INV-2026-001");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split("T")[0];
  });
  const [paymentTerms, setPaymentTerms] = useState("Net 15");

  // Sender details
  const [senderName, setSenderName] = useState("Your Name / Studio (sample)");
  const [senderEmail, setSenderEmail] = useState("you@example.com");
  const [senderAddress, setSenderAddress] = useState("Your City, State, India");
  const [senderTaxId, setSenderTaxId] = useState("GSTIN: 00XXXXX0000X0Z0 (sample - replace)");
  const [paymentDetails, setPaymentDetails] = useState(
    "SAMPLE - replace before sending: UPI ID: yourname@yourbank | Bank A/C: XXXX-XXXX-XXXX, IFSC: XXXX0000000",
  );

  // Client details
  const [clientCompany, setClientCompany] = useState("Client Company (sample)");
  const [clientContact, setClientContact] = useState("Client Contact Name");
  const [clientEmail, setClientEmail] = useState("client@example.com");
  const [clientAddress, setClientAddress] = useState("Client City, State, India");
  const [clientTaxId, setClientTaxId] = useState("GSTIN: 00XXXXX0000X0Z0 (sample - replace)");

  // Line items
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "1",
      description: "60-second Dedicated YouTube Mid-roll Integration",
      quantity: 1,
      unitPrice: 15000,
    },
    {
      id: "2",
      description: "Instagram Reel Deliverable (Co-authored)",
      quantity: 2,
      unitPrice: 5000,
    },
    {
      id: "3",
      description: "30-Day Paid Ad Whitelisting & Digital Usage Rights",
      quantity: 1,
      unitPrice: 5000,
    },
  ]);

  // Tax & Discount
  const [taxRatePercent, setTaxRatePercent] = useState<number>(18);
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [notes, setNotes] = useState(
    "Thank you for partnering with us! Please remit payment via UPI or direct bank transfer within the agreed terms.",
  );

  // Financial Computations Engine
  const calculations = useMemo(() => {
    const subtotal = lineItems.reduce((acc, item) => {
      const q = Math.max(0, Number(item.quantity) || 0);
      const p = Math.max(0, Number(item.unitPrice) || 0);
      return acc + q * p;
    }, 0);

    const discountAmount =
      discountType === "percent"
        ? (subtotal * Math.max(0, Math.min(100, Number(discountValue) || 0))) / 100
        : Math.min(subtotal, Math.max(0, Number(discountValue) || 0));

    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxRate = Math.min(100, Math.max(0, Number(taxRatePercent) || 0));
    const taxAmount = (taxableAmount * taxRate) / 100;
    const grandTotal = taxableAmount + taxAmount;
    const paid = Math.max(0, Number(amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - paid);

    return {
      subtotal,
      discountAmount,
      taxableAmount,
      taxAmount,
      grandTotal,
      balanceDue,
      overpaidAmount: Math.max(0, paid - grandTotal),
      paidAmount: paid,
    };
  }, [lineItems, discountType, discountValue, taxRatePercent, amountPaid]);

  // Line item actions
  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        description: "",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length <= 1) {
      toast.error("An invoice must contain at least one line item.");
      return;
    }
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateLineItem = (id: string, field: keyof LineItem, val: string | number) => {
    const parsed =
      field === "quantity" || field === "unitPrice" ? Math.max(0, Number(val) || 0) : val;
    setLineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: parsed } : item)),
    );
  };

  const applyTemplate = (t: (typeof TEMPLATES)[0]) => {
    setLineItems(t.items.map((item) => ({ ...item, id: `${item.id}-${Date.now()}` })));
    setPaymentTerms(t.terms);
    setTaxRatePercent(t.taxRate);
    toast.success(`Loaded "${t.name}" template!`);
  };

  const handlePrint = () => {
    if (!senderName.trim() || !clientCompany.trim()) {
      toast.error("Add who is billing and who is being billed before printing.");
      return;
    }
    if (calculations.grandTotal <= 0) {
      toast.error("Add at least one line item with a price above zero before printing.");
      return;
    }
    if (issueDate && dueDate && dueDate < issueDate) {
      toast.error("Due date is before the issue date. Fix the dates before printing.");
      return;
    }
    if (
      /sample|XXXX|example\.com/i.test(
        `${senderName} ${senderEmail} ${senderTaxId} ${clientCompany} ${clientEmail} ${clientTaxId} ${paymentDetails}`,
      )
    ) {
      toast.warning(
        "Sample details are still on this invoice. Replace them before sending it to a client.",
      );
    }
    trackToolEvent("invoice-generator", "export");
    if (typeof window !== "undefined") window.print();
  };

  // Status Badge calculation
  const statusBadge = useMemo(() => {
    if (calculations.grandTotal > 0 && calculations.balanceDue === 0) {
      return { text: "PAID IN FULL", color: "bg-success text-white" };
    }
    if (amountPaid > 0 && calculations.balanceDue > 0) {
      return { text: "PARTIALLY PAID", color: "bg-amber-500 text-white" };
    }
    return { text: "PAYMENT DUE", color: "bg-[#5738F5] text-white" };
  }, [calculations, amountPaid]);

  const numberLocale = currency.code === "INR" ? "en-IN" : "en-US";

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased selection:bg-[#EEEAFE] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <div className="print:hidden">
        <ToolJsonLd toolId="invoice-generator" />
        <MarketingNav />
      </div>

      <main id="main-content" tabIndex={-1}>
        {/* Header (hidden in print) */}
        <section className="print:hidden relative overflow-hidden pt-12 pb-10 text-center md:pt-16 md:pb-12">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <h1 className="text-balance text-[2rem] font-black leading-[1.08] tracking-tight text-[#17142B] sm:text-4xl md:text-5xl">
              Creator Invoice Generator
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4566]">
              Create invoices with live tax and discount calculations, then print or save as PDF
              from your browser.
            </p>
          </div>
        </section>

        {/* Action Toolbar (hidden in print) */}
        <div className="print:hidden mx-auto w-full max-w-[1400px] px-6 lg:px-10 relative z-10 pt-2 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4DEFF] bg-white p-4 text-[#17142B] shadow-sm">
            {/* Currency Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase">Currency:</span>
              <div className="flex flex-wrap gap-1 rounded-xl border border-[#EEEAFE] bg-[#EEEAFE]/50 p-1">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    aria-pressed={currency.code === c.code}
                    onClick={() => setCurrency(c)}
                    className={`min-h-11 rounded-xl px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                      currency.code === c.code
                        ? "bg-[#5738F5] text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {c.symbol} {c.code}
                  </button>
                ))}
              </div>
            </div>

            {/* Sample Templates */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase">Presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => applyTemplate(t)}
                    className="min-h-11 rounded-xl border border-[#DDD6FE] bg-[#EEEAFE]/60 px-4 py-2.5 text-xs font-bold text-[#4328D9] outline-none transition hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Print Button */}
            <Button
              type="button"
              onClick={handlePrint}
              className="min-h-12 w-full rounded-xl bg-[#5738F5] px-6 py-3.5 text-sm font-extrabold text-white shadow-sm outline-none hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 sm:w-auto"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print / Save as PDF
            </Button>
          </div>
        </div>

        {/* Printable Invoice Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <p className="print:hidden mb-4 rounded-2xl bg-[#EEEAFE] px-5 py-3.5 text-left text-xs font-bold leading-relaxed text-[#4328D9] sm:text-center">
              Sample invoice: replace every sample name, tax ID, and payment detail with your own
              before sending. Changing currency only changes the symbol; it does not convert
              amounts. Check the GST/tax rate that applies to you.
            </p>
            <div className="rounded-2xl border border-[#E4DEFF] bg-white p-5 text-[#17142B] shadow-sm sm:p-8 md:p-12 space-y-8 print:border-none print:shadow-none print:p-0">
              {/* Invoice Top Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-border/80 pb-8">
                <div>
                  <span className="text-sm font-extrabold text-[#17142B]">Creator Invoice</span>
                  <h2 className="text-3xl font-extrabold tracking-tight text-violet-ink mt-1">
                    INVOICE
                  </h2>
                  <div className="mt-3 inline-block">
                    <span
                      className={`rounded-xl px-3 py-1 text-xs font-extrabold tracking-wider ${statusBadge.color}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-right w-full sm:w-auto">
                  <div>
                    <label
                      htmlFor="inv-number"
                      className="text-muted-foreground font-semibold block"
                    >
                      Invoice No:
                    </label>
                    <input
                      id="inv-number"
                      type="text"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="font-bold text-foreground bg-transparent border-b border-border/60 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 sm:text-right w-full sm:w-32"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-terms"
                      className="text-muted-foreground font-semibold block"
                    >
                      Payment Terms:
                    </label>
                    <select
                      id="inv-terms"
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      className="font-bold text-foreground bg-transparent border-b border-border/60 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 sm:text-right w-full sm:w-auto"
                    >
                      <option value="Due on Receipt">Due on Receipt</option>
                      <option value="Net 15">Net 15</option>
                      <option value="Net 30">Net 30</option>
                      <option value="Net 60">Net 60</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="inv-issue-date"
                      className="text-muted-foreground font-semibold block"
                    >
                      Issue Date:
                    </label>
                    <input
                      id="inv-issue-date"
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="font-bold text-foreground bg-transparent border-b border-border/60 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 sm:text-right w-full sm:w-auto"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-due-date"
                      className="text-muted-foreground font-semibold block"
                    >
                      Due Date:
                    </label>
                    <input
                      id="inv-due-date"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="font-bold text-foreground bg-transparent border-b border-border/60 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 sm:text-right w-full sm:w-auto"
                    />
                  </div>
                </div>
              </div>

              {/* Billed By & Billed To Grid */}
              <div className="grid gap-8 sm:grid-cols-2">
                {/* Sender Details */}
                <div className="space-y-2 rounded-2xl border border-border/60 bg-pale/20 p-4 min-w-0">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Billed By (Creator / Studio)
                  </span>
                  <input
                    type="text"
                    aria-label="Sender name or studio"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your Name / Studio"
                    className="w-full font-bold text-foreground bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 text-sm"
                  />
                  <input
                    type="email"
                    aria-label="Sender email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="your.email@creators.com"
                    className="w-full text-sm text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                  <input
                    type="text"
                    aria-label="Sender address"
                    value={senderAddress}
                    onChange={(e) => setSenderAddress(e.target.value)}
                    placeholder="City, State, Country"
                    className="w-full text-sm text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                  <input
                    type="text"
                    aria-label="Sender tax ID"
                    value={senderTaxId}
                    onChange={(e) => setSenderTaxId(e.target.value)}
                    placeholder="GSTIN / PAN / VAT / Tax ID"
                    className="w-full text-sm font-mono text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                </div>

                {/* Client Details */}
                <div className="space-y-2 rounded-2xl border border-border/60 bg-pale/20 p-4 min-w-0">
                  <span className="text-sm font-extrabold text-[#17142B] block">
                    Billed To (Client / Brand)
                  </span>
                  <input
                    type="text"
                    aria-label="Client company or brand"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    placeholder="Client Company / Brand"
                    className="w-full font-bold text-foreground bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0 text-sm"
                  />
                  <input
                    type="text"
                    aria-label="Client contact person"
                    value={clientContact}
                    onChange={(e) => setClientContact(e.target.value)}
                    placeholder="Contact Person / Marketing Lead"
                    className="w-full text-sm text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                  <input
                    type="email"
                    aria-label="Client email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="finance@brand.com"
                    className="w-full text-sm text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                  <input
                    type="text"
                    aria-label="Client address"
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    placeholder="Client Address"
                    className="w-full text-sm text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                  <input
                    type="text"
                    aria-label="Client tax ID"
                    value={clientTaxId}
                    onChange={(e) => setClientTaxId(e.target.value)}
                    placeholder="Client GSTIN / Tax ID"
                    className="w-full text-sm font-mono text-[#4B4566] bg-transparent border-b border-border/40 min-h-11 rounded-xl px-2.5 py-2 outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-2xl border border-[#EEEAFE] print:overflow-visible print:border-0">
                  <table className="w-full min-w-[36rem] text-left text-xs print:min-w-0">
                    <thead>
                      <tr className="border-b-2 border-border/80 text-muted-foreground font-bold uppercase">
                        <th className="py-3 px-2">Description</th>
                        <th className="py-3 px-2 w-20 text-center">Qty</th>
                        <th className="py-3 px-2 w-32 text-right">
                          Unit Price ({currency.symbol})
                        </th>
                        <th className="py-3 px-2 w-32 text-right">
                          Line Total ({currency.symbol})
                        </th>
                        <th className="w-12 px-2 py-3 print:hidden">
                          <span className="sr-only">Remove</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {lineItems.map((item, idx) => {
                        const total =
                          Math.max(0, Number(item.quantity) || 0) *
                          Math.max(0, Number(item.unitPrice) || 0);
                        return (
                          <tr key={item.id} className="group">
                            <td className="py-3 px-2">
                              <textarea
                                aria-label={`Line item ${idx + 1} description`}
                                value={item.description}
                                rows={2}
                                maxLength={200}
                                onChange={(e) =>
                                  updateLineItem(item.id, "description", e.target.value)
                                }
                                placeholder="Item or deliverable description..."
                                className="w-full resize-none bg-transparent px-1 py-1.5 text-sm font-medium leading-relaxed text-[#17142B] outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                              />
                            </td>
                            <td className="py-3 px-2 text-center">
                              <input
                                type="number"
                                aria-label={`Line item ${idx + 1} quantity`}
                                min="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateLineItem(item.id, "quantity", e.target.value)
                                }
                                className="min-h-11 w-16 rounded-xl bg-transparent px-1 text-center font-mono text-sm outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                              />
                            </td>
                            <td className="py-3 px-2 text-right">
                              <input
                                type="number"
                                aria-label={`Line item ${idx + 1} unit price`}
                                min="0"
                                value={item.unitPrice}
                                onChange={(e) =>
                                  updateLineItem(item.id, "unitPrice", e.target.value)
                                }
                                className="min-h-11 w-28 rounded-xl bg-transparent px-2 text-right font-mono text-sm outline-none focus:bg-[#EEEAFE]/70 focus:ring-2 focus:ring-[#5738F5] print:ring-0"
                              />
                            </td>
                            <td className="whitespace-nowrap px-2 py-3 text-right font-mono font-bold tabular-nums text-[#17142B]">
                              {formatMoney(currency.symbol, total, numberLocale)}
                            </td>
                            <td className="py-3 px-2 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() => removeLineItem(item.id)}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[#6B6584] outline-none transition hover:bg-red-50 hover:text-red-700 focus-visible:ring-4 focus-visible:ring-red-500/25"
                                aria-label={`Remove line item ${idx + 1}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Add Item Button */}
                <div className="print:hidden pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLineItem}
                    className="min-h-11 rounded-xl border-[#DDD6FE] px-5 py-2.5 text-xs font-extrabold text-[#4328D9] outline-none hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add Deliverable / Line Item
                  </Button>
                </div>
              </div>

              {/* Financial Summary & Payment Box */}
              <div className="grid gap-8 sm:grid-cols-12 border-t border-border/80 pt-6">
                {/* Payment Remittance Details (7 cols) */}
                <div className="sm:col-span-7 min-w-0 space-y-4">
                  <div className="rounded-2xl border border-border bg-pale/40 p-4 space-y-2">
                    <label
                      htmlFor="inv-payment-details"
                      className="text-sm font-extrabold text-[#17142B] flex items-center gap-1.5"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-primary" />
                      Payment Details & Remittance
                    </label>
                    <Textarea
                      id="inv-payment-details"
                      value={paymentDetails}
                      onChange={(e) => setPaymentDetails(e.target.value)}
                      rows={3}
                      placeholder="UPI ID, Bank Account Number, IFSC, Swift, PayPal..."
                      className="rounded-xl border-[#DDD6FE] bg-white px-4 py-3 text-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Brands can pay via direct UPI or bank transfer. Include your IFSC / routing
                      number.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="inv-notes"
                      className="text-sm font-extrabold text-[#17142B] block"
                    >
                      Notes & Terms
                    </label>
                    <Textarea
                      id="inv-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      className="rounded-xl border-[#DDD6FE] px-4 py-3 text-sm focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    />
                  </div>
                </div>

                {/* Math Computations Breakdown (5 cols) */}
                <div className="sm:col-span-5 min-w-0 space-y-3 font-mono text-xs">
                  <div className="flex justify-between py-1.5 border-b border-border/60">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-bold text-foreground">
                      {formatMoney(currency.symbol, calculations.subtotal, numberLocale)}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-border/60">
                    <span className="text-muted-foreground">Taxable amount (after discount)</span>
                    <span className="font-bold text-foreground">
                      {formatMoney(currency.symbol, calculations.taxableAmount, numberLocale)}
                    </span>
                  </div>

                  {/* Discount */}
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span>
                        Discount
                        {discountType === "percent" ? (
                          <span className="hidden print:inline"> ({discountValue}%)</span>
                        ) : null}
                        :
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDiscountType(discountType === "percent" ? "fixed" : "percent")
                        }
                        className="print:hidden text-[10px] font-bold text-primary underline"
                      >
                        ({discountType === "percent" ? "%" : currency.symbol})
                      </button>
                      <input
                        type="number"
                        aria-label="Discount Value"
                        min="0"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
                        className="w-12 bg-transparent border-b border-border text-center outline-none print:hidden font-bold"
                      />
                    </div>
                    <span className="font-bold text-destructive">
                      {"-" +
                        formatMoney(currency.symbol, calculations.discountAmount, numberLocale)}
                    </span>
                  </div>

                  {/* Tax Rate */}
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span>
                        Tax / GST rate
                        <span className="hidden print:inline"> ({taxRatePercent}%)</span>:
                      </span>
                      <input
                        type="number"
                        aria-label="Tax Rate Percent"
                        min="0"
                        max="100"
                        value={taxRatePercent}
                        onChange={(e) => setTaxRatePercent(Number(e.target.value) || 0)}
                        className="w-10 bg-transparent border-b border-border text-center outline-none print:hidden font-bold"
                      />
                      <span>%</span>
                    </div>
                    <span className="font-bold text-foreground">
                      {"+" + formatMoney(currency.symbol, calculations.taxAmount, numberLocale)}
                    </span>
                  </div>

                  {/* Grand Total */}
                  <div className="flex justify-between py-2 border-b-2 border-violet-ink text-sm">
                    <span className="font-bold text-violet-ink">Grand Total</span>
                    <span className="break-all text-right font-extrabold tabular-nums text-[#17142B]">
                      {formatMoney(currency.symbol, calculations.grandTotal, numberLocale)}
                    </span>
                  </div>

                  {/* Amount Paid / Deposit */}
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span>Amount Paid:</span>
                      <input
                        type="number"
                        aria-label="Amount Paid"
                        min="0"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(Number(e.target.value) || 0)}
                        className="w-20 bg-transparent border-b border-border text-right outline-none print:hidden font-bold"
                      />
                    </div>
                    <span className="font-bold text-success">
                      {"-" + formatMoney(currency.symbol, calculations.paidAmount, numberLocale)}
                    </span>
                  </div>

                  {calculations.overpaidAmount > 0 && (
                    <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                      Amount paid is{" "}
                      {formatMoney(currency.symbol, calculations.overpaidAmount, numberLocale)} more
                      than the grand total. Check the paid amount before sending.
                    </p>
                  )}
                  {issueDate && dueDate && dueDate < issueDate && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700 print:hidden">
                      Due date is before the issue date.
                    </p>
                  )}

                  {/* Balance Due */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#EEEAFE] px-4 py-3.5 text-base">
                    <span className="font-extrabold text-violet-ink">Balance Due</span>
                    <span className="break-all text-right font-extrabold tabular-nums text-[#17142B]">
                      {formatMoney(currency.symbol, calculations.balanceDue, numberLocale)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Persistent Conversion Card (hidden in print) */}
              <div className="print:hidden border-t border-border pt-8">
                <div className="rounded-2xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Share one page for links, products, and tips
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Share your QRslice page for your links, digital products, and UPI tips with 0%
                    platform commission on sales and tips.
                  </p>
                  <Button
                    asChild
                    className="rounded-xl bg-[#5738F5] px-7 py-6 text-sm font-extrabold text-white shadow-sm hover:bg-[#4328D9]"
                  >
                    <Link to="/sign-up">
                      Get Started with QRslice Free
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="print:hidden">
          {/* Related Free Tools */}
          <section className="pb-16">
            <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
              <ToolGuide toolId="invoice-generator" />
              <RelatedTools currentToolId="invoice-generator" />
            </div>
          </section>
        </div>
      </main>

      <div className="print:hidden">
        <MarketingFooter />
      </div>
    </div>
  );
}
