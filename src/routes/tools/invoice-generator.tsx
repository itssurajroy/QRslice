import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  FileText,
  Printer,
  Download,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Building,
  Calendar,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { PanelPending } from "@/components/PanelPending";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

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
        unitPrice: 65000,
      },
      {
        id: "2",
        description: "2x Instagram Reel Deliverables (Co-authored)",
        quantity: 2,
        unitPrice: 20000,
      },
      {
        id: "3",
        description: "30-Day Paid Ad Whitelisting & Digital Usage Rights",
        quantity: 1,
        unitPrice: 15000,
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
        description: "3x High-Retention TikTok/Reel Ad Creative Concepts (Raw 4K)",
        quantity: 3,
        unitPrice: 12000,
      },
      {
        id: "2",
        description: "Full Commercial Paid Advertising Usage (90 Days)",
        quantity: 1,
        unitPrice: 18000,
      },
      {
        id: "3",
        description: "Hook & Script Optimization + 2 Revision Rounds",
        quantity: 1,
        unitPrice: 6000,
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
        unitPrice: 15000,
      },
      {
        id: "2",
        description: "Primary Top Header Sponsor Slot in Weekly Creator Newsletter",
        quantity: 2,
        unitPrice: 12000,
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
        unitPrice: 2500,
      },
      {
        id: "2",
        description: "Custom High-CTR YouTube Thumbnail Designs",
        quantity: 4,
        unitPrice: 1500,
      },
    ],
    terms: "Net 15",
    taxRate: 0,
  },
];

export function InvoiceGeneratorTool() {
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
  const [senderName, setSenderName] = useState("Aarav Sharma Studio");
  const [senderEmail, setSenderEmail] = useState("aarav@creatorspace.io");
  const [senderAddress, setSenderAddress] = useState("Bengaluru, Karnataka, India");
  const [senderTaxId, setSenderTaxId] = useState("GSTIN: 29AAAAA0000A1Z5");
  const [paymentDetails, setPaymentDetails] = useState(
    "UPI ID: aarav@upi | HDFC Bank A/C: 5010049281729, IFSC: HDFC0001234",
  );

  // Client details
  const [clientCompany, setClientCompany] = useState("Acme Brand Technologies");
  const [clientContact, setClientContact] = useState("Sarah Jenkins");
  const [clientEmail, setClientEmail] = useState("partnerships@acmebrand.com");
  const [clientAddress, setClientAddress] = useState("Cyber City, Gurugram, India");
  const [clientTaxId, setClientTaxId] = useState("GSTIN: 07BBBBB1111B2Z6");

  // Line items
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "1",
      description: "60-second Dedicated YouTube Mid-roll Integration",
      quantity: 1,
      unitPrice: 65000,
    },
    {
      id: "2",
      description: "2x Instagram Reel Deliverables (Co-authored)",
      quantity: 2,
      unitPrice: 20000,
    },
    {
      id: "3",
      description: "30-Day Paid Ad Whitelisting & Digital Usage Rights",
      quantity: 1,
      unitPrice: 15000,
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
    const taxRate = Math.max(0, Number(taxRatePercent) || 0);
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
    setLineItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: val } : item)));
  };

  const applyTemplate = (t: (typeof TEMPLATES)[0]) => {
    setLineItems(t.items);
    setPaymentTerms(t.terms);
    setTaxRatePercent(t.taxRate);
    toast.success(`Loaded "${t.name}" template!`);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  // Status Badge calculation
  const statusBadge = useMemo(() => {
    if (calculations.grandTotal > 0 && calculations.balanceDue === 0) {
      return { text: "PAID IN FULL", color: "bg-success text-white" };
    }
    if (amountPaid > 0 && calculations.balanceDue > 0) {
      return { text: "PARTIALLY PAID", color: "bg-amber-500 text-white" };
    }
    return { text: "PAYMENT DUE", color: "bg-violet-ink text-white" };
  }, [calculations, amountPaid]);

  const numberLocale = currency.code === "INR" ? "en-IN" : "en-US";

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <div className="print:hidden">
        <ToolJsonLd toolId="invoice-generator" />
        <MarketingNav />
      </div>

      <main id="main-content" tabIndex={-1}>
        {/* Header (hidden in print) */}
        <section className="print:hidden relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Tool • Print & PDF Ready
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl">
              Creator Invoice Generator
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Create professional invoices for brand collaborations, UGC deliverables, and client
              retainers. Live tax calculations, discount math, and instant vector print/PDF export.
            </p>
          </div>
        </section>

        {/* Action Toolbar (hidden in print) */}
        <div className="print:hidden container-app max-w-5xl mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            {/* Currency Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase">Currency:</span>
              <div className="flex flex-wrap rounded-xl border border-border bg-pale/40 p-1">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      currency.code === c.code
                        ? "bg-violet-ink text-white shadow-sm"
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
                    className="rounded-xl border border-border bg-pale/30 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-pale hover:border-primary/50 transition"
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
              className="rounded-xl font-bold shadow-md shadow-primary/20"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print / Save as PDF
            </Button>
          </div>
        </div>

        {/* Printable Invoice Workspace */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="rounded-3xl border border-border bg-card p-6 md:p-12 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0">
              {/* Invoice Top Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-border/80 pb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Creator Invoice
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight text-violet-ink mt-1">
                    INVOICE
                  </h2>
                  <div className="mt-3 inline-block">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold tracking-wider ${statusBadge.color}`}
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
                      className="font-bold text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none sm:text-right w-full sm:w-32"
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
                      className="font-bold text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none sm:text-right w-full sm:w-auto"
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
                      className="font-bold text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none sm:text-right w-full sm:w-auto"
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
                      className="font-bold text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none sm:text-right w-full sm:w-auto"
                    />
                  </div>
                </div>
              </div>

              {/* Billed By & Billed To Grid */}
              <div className="grid gap-8 sm:grid-cols-2">
                {/* Sender Details */}
                <div className="space-y-2 rounded-2xl border border-border/60 bg-pale/20 p-4 min-w-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Billed By (Creator / Studio)
                  </span>
                  <input
                    type="text"
                    aria-label="Sender name or studio"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your Name / Studio"
                    className="w-full font-bold text-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none text-sm"
                  />
                  <input
                    type="email"
                    aria-label="Sender email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="your.email@creators.com"
                    className="w-full text-xs text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Sender address"
                    value={senderAddress}
                    onChange={(e) => setSenderAddress(e.target.value)}
                    placeholder="City, State, Country"
                    className="w-full text-xs text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Sender tax ID"
                    value={senderTaxId}
                    onChange={(e) => setSenderTaxId(e.target.value)}
                    placeholder="GSTIN / PAN / VAT / Tax ID"
                    className="w-full text-xs font-mono text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                </div>

                {/* Client Details */}
                <div className="space-y-2 rounded-2xl border border-border/60 bg-pale/20 p-4 min-w-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Billed To (Client / Brand)
                  </span>
                  <input
                    type="text"
                    aria-label="Client company or brand"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    placeholder="Client Company / Brand"
                    className="w-full font-bold text-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none text-sm"
                  />
                  <input
                    type="text"
                    aria-label="Client contact person"
                    value={clientContact}
                    onChange={(e) => setClientContact(e.target.value)}
                    placeholder="Contact Person / Marketing Lead"
                    className="w-full text-xs text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                  <input
                    type="email"
                    aria-label="Client email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="finance@brand.com"
                    className="w-full text-xs text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Client address"
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    placeholder="Client Address"
                    className="w-full text-xs text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Client tax ID"
                    value={clientTaxId}
                    onChange={(e) => setClientTaxId(e.target.value)}
                    placeholder="Client GSTIN / Tax ID"
                    className="w-full text-xs font-mono text-muted-foreground bg-transparent border-b border-border/40 focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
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
                        <th className="py-3 px-2 w-10 print:hidden"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {lineItems.map((item, idx) => {
                        const total = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                        return (
                          <tr key={item.id} className="group">
                            <td className="py-3 px-2">
                              <input
                                type="text"
                                aria-label={`Line item ${idx + 1} description`}
                                value={item.description}
                                onChange={(e) =>
                                  updateLineItem(item.id, "description", e.target.value)
                                }
                                placeholder="Item or deliverable description..."
                                className="w-full bg-transparent font-medium text-foreground outline-none focus:border-b focus:border-primary"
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
                                className="w-16 bg-transparent text-center font-mono outline-none focus:border-b focus:border-primary"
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
                                className="w-28 bg-transparent text-right font-mono outline-none focus:border-b focus:border-primary"
                              />
                            </td>
                            <td className="py-3 px-2 text-right font-mono font-bold text-foreground">
                              {`${currency.symbol}${total.toLocaleString(numberLocale)}`}
                            </td>
                            <td className="py-3 px-2 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() => removeLineItem(item.id)}
                                className="text-muted-foreground hover:text-destructive transition p-1"
                                aria-label="Remove item"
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
                    className="rounded-xl text-xs font-semibold"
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
                      className="text-xs font-bold uppercase tracking-wider text-violet-ink flex items-center gap-1.5"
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
                      className="text-xs bg-white rounded-xl border-border"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Brands can pay via direct UPI or bank transfer. Include your IFSC / routing
                      number.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="inv-notes"
                      className="text-xs font-bold uppercase tracking-wider text-muted-foreground block"
                    >
                      Notes & Terms
                    </label>
                    <Textarea
                      id="inv-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      className="text-xs rounded-xl"
                    />
                  </div>
                </div>

                {/* Math Computations Breakdown (5 cols) */}
                <div className="sm:col-span-5 min-w-0 space-y-3 font-mono text-xs">
                  <div className="flex justify-between py-1.5 border-b border-border/60">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-bold text-foreground">
                      {`${currency.symbol}${calculations.subtotal.toLocaleString(numberLocale)}`}
                    </span>
                  </div>

                  {/* Discount */}
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span>Discount:</span>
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
                      {`-${currency.symbol}${calculations.discountAmount.toLocaleString(numberLocale)}`}
                    </span>
                  </div>

                  {/* Tax Rate */}
                  <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span>Tax Rate:</span>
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
                      {`+${currency.symbol}${calculations.taxAmount.toLocaleString(numberLocale)}`}
                    </span>
                  </div>

                  {/* Grand Total */}
                  <div className="flex justify-between py-2 border-b-2 border-violet-ink text-sm">
                    <span className="font-bold text-violet-ink">Grand Total</span>
                    <span className="font-extrabold text-violet-ink">
                      {`${currency.symbol}${calculations.grandTotal.toLocaleString(numberLocale)}`}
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
                      {`-${currency.symbol}${Number(amountPaid || 0).toLocaleString(numberLocale)}`}
                    </span>
                  </div>

                  {/* Balance Due */}
                  <div className="flex justify-between py-3 rounded-xl bg-lavender/50 px-3 text-base">
                    <span className="font-extrabold text-violet-ink">Balance Due</span>
                    <span className="font-extrabold text-violet-ink">
                      {`${currency.symbol}${calculations.balanceDue.toLocaleString(numberLocale)}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Persistent Conversion Card (hidden in print) */}
              <div className="print:hidden border-t border-border pt-8">
                <div className="rounded-3xl border border-lavender bg-pale/70 p-6 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-ink">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Collect instant brand payments with 0% platform fee
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tired of waiting 60 days for brand wire transfers? With QRslice, sell digital
                    assets, offer brand packages, and accept direct fan UPI tips with 0% platform
                    fees.
                  </p>
                  <Button
                    asChild
                    className="rounded-2xl py-5 font-semibold shadow-md shadow-primary/20"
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
            <div className="container-app max-w-5xl">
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
