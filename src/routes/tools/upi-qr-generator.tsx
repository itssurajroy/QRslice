import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  IndianRupee,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildUpiPayload } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { isValidUpiId } from "@/lib/validation";

export const Route = createFileRoute("/tools/upi-qr-generator")({
  head: () => buildToolHead("upi-qr-generator"),
  component: UpiQrGeneratorPage,
});

function UpiQrGeneratorPage() {
  const [upiId, setUpiId] = useState("creator@upi");
  const [name, setName] = useState("Creator Studio");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("Payment for services");
  const [copiedId, setCopiedId] = useState(false);

  const cleanUpiId = upiId.trim();
  const cleanName = name.trim() || "Merchant";
  const upiValid = !cleanUpiId || isValidUpiId(cleanUpiId);
  const upiPayload = buildUpiPayload({
    upiId: cleanUpiId,
    name: cleanName,
    amount: amount ? Number(amount) : undefined,
    note,
  });

  const handleCopyUpiId = () => {
    if (!cleanUpiId) return;
    navigator.clipboard.writeText(cleanUpiId);
    setCopiedId(true);
    toast.success("UPI ID copied to clipboard!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="upi-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <IndianRupee className="h-3.5 w-3.5 text-primary" />
              0% Platform Fee • Instant Bank Settlement
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Free UPI QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Create custom UPI QR codes compatible with Google Pay, PhonePe, Paytm, and any Indian
              banking app.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="upi-id" className="text-sm font-bold text-foreground">
                      Virtual Payment Address (UPI ID) *
                    </label>
                    {cleanUpiId && (
                      <button
                        type="button"
                        onClick={handleCopyUpiId}
                        className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
                      >
                        {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedId ? "Copied" : "Copy ID"}
                      </button>
                    )}
                  </div>
                  <Input
                    id="upi-id"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. yourname@okaxis or business@okhdfcbank"
                    className="rounded-xl text-sm font-mono"
                  />
                  {!upiValid ? (
                    <p className="mt-1 text-xs text-destructive">
                      Enter a valid UPI ID (for example: name@okaxis or handle@ybl).
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Found in your Google Pay, PhonePe, or BHIM profile section.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="payee-name"
                    className="block text-sm font-bold text-foreground mb-1.5"
                  >
                    Payee / Business Name *
                  </label>
                  <Input
                    id="payee-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Demo Studio"
                    className="rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="upi-amt"
                      className="block text-sm font-bold text-foreground mb-1.5"
                    >
                      Fixed Amount (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">
                        ₹
                      </span>
                      <Input
                        id="upi-amt"
                        type="number"
                        min="1"
                        step="any"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 500"
                        className="pl-7 rounded-xl text-sm font-semibold"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Leave blank to let payer enter any amount.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="upi-note"
                      className="block text-sm font-bold text-foreground mb-1.5"
                    >
                      Transaction Note (Optional)
                    </label>
                    <Input
                      id="upi-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Invoice #104"
                      className="rounded-xl text-sm"
                    />
                  </div>
                </div>

                {/* Security & Verification Disclaimer */}
                <div className="rounded-2xl border border-border bg-pale/50 p-4 text-xs text-muted-foreground leading-relaxed">
                  <div className="flex items-center gap-2 font-bold text-foreground mb-1">
                    <AlertCircle className="h-4 w-4 text-primary" />
                    <span>Important UPI Safety Notice</span>
                  </div>
                  Generating a UPI QR code does not verify or confirm payment. Payments are settled
                  directly into your linked bank account via your UPI application. Never dispatch
                  goods or services without verifying the credit in your bank app.
                </div>

                {/* Supported Apps Pills */}
                <div className="pt-2">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">
                    Universally compatible with:
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs font-bold text-foreground">
                    {["Google Pay", "PhonePe", "Paytm", "BHIM", "CRED UPI", "Amazon Pay"].map(
                      (app) => (
                        <span
                          key={app}
                          className="rounded-lg bg-card border border-border px-2.5 py-1 shadow-2xs"
                        >
                          {app}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {/* Right QR Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={upiPayload}
                  darkColor="#2E1065"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="M"
                  frameLabel="SCAN TO PAY WITH ANY UPI APP"
                  fileNamePrefix={`upi-qr-${cleanUpiId.replace(/[^a-zA-Z0-9]/g, "_")}`}
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Direct Bank Settlement</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Funds move directly from the payer's bank to yours via NPCI. Zero holding periods,
                  zero escrow delays.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">0% Platform Cut</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Keep 100% of what you earn. Direct UPI transfers incur zero payment gateway fees
                  or platform commission.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Print &amp; POS Ready</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Download HD PNG or vector SVG for acrylic standees, pop-up markets, packaging, and
                  invoice footers.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">UPI QR Code Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Will this QR work with any UPI app in India?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes. Built on the NPCI standard `upi://pay` protocol. Compatible with Google
                    Pay, PhonePe, Paytm, BHIM, CRED, and all Indian banking apps.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can payers enter custom amounts or fixed prices?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Both. Set a fixed amount to lock the transaction value, or leave it blank to let
                    fans and clients enter any custom amount.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Does QRslice take any cut from UPI payments?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Zero. This tool generates a direct UPI payload. Payments route straight into
                    your bank account with no middleman fees.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="upi-qr-generator" />

            <QrSliceConversionCard toolContext="UPI payment" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
