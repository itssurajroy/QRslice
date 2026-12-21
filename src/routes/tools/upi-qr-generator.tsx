import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, Copy, Check } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { StandeeDesigner } from "@/components/qr/StandeeDesigner";
import { buildUpiPayload } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  copyText,
  defaultDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { isValidUpiId } from "@/lib/validation";
import { UpiStandeeArt } from "@/components/illustrations/HostedArt";

export const Route = createFileRoute("/tools/upi-qr-generator")({
  head: () => buildToolHead("upi-qr-generator"),
  component: UpiQrGeneratorPage,
});

function UpiQrGeneratorPage() {
  useToolOpen("upi-qr-generator");
  const { isPro } = useQrPlan();
  const [upiId, setUpiId] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const [design, setDesign] = useState<QrDesign>(() =>
    defaultDesign("SCAN TO PAY WITH ANY UPI APP"),
  );

  const cleanUpiId = upiId.trim();
  const cleanName = name.trim();
  const amountNumber = amount.trim() ? Number(amount) : null;
  const upiError = !cleanUpiId
    ? "Enter your UPI ID to generate the payment QR."
    : !isValidUpiId(cleanUpiId)
      ? "Enter a valid UPI ID, for example name@okaxis or handle@ybl."
      : null;
  const nameError = cleanName ? null : "Enter the payee or business name shown in UPI apps.";
  const amountError =
    amountNumber === null
      ? null
      : !Number.isFinite(amountNumber) || amountNumber <= 0
        ? "Enter an amount above ₹0, or leave it blank for any amount."
        : Math.round(amountNumber * 100) !== amountNumber * 100
          ? "Use at most two decimal places (paise)."
          : null;
  const valid = !upiError && !nameError && !amountError;
  const upiPayload = valid
    ? buildUpiPayload({
        upiId: cleanUpiId,
        name: cleanName,
        amount: amountNumber ?? undefined,
        note,
      })
    : "";

  const handleCopyUpiId = async () => {
    if (!cleanUpiId || upiError) return;
    if (await copyText(cleanUpiId, "UPI ID copied to clipboard.")) {
      trackToolEvent("upi-qr-generator", "copy");
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="upi-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="UPI QR Code Generator"
          subtitle="Create a UPI payment QR that opens in Google Pay, PhonePe, Paytm, BHIM, and other UPI apps. Payments go directly to your bank account."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-5 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="upi-id" className={labelCls}>
                      UPI ID (Virtual Payment Address) *
                    </label>
                    {cleanUpiId && !upiError && (
                      <button
                        type="button"
                        onClick={handleCopyUpiId}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[#EEEAFE] px-4 py-2 text-xs font-extrabold text-[#4328D9] outline-none transition hover:bg-[#DDD6FE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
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
                    autoComplete="off"
                    aria-invalid={Boolean(cleanUpiId && upiError)}
                    aria-describedby={cleanUpiId && upiError ? "upi-id-error" : "upi-id-hint"}
                    className={`${pillInputCls} font-mono`}
                  />
                  {cleanUpiId && upiError ? (
                    <p id="upi-id-error" role="alert" className={errorCls}>
                      {upiError}
                    </p>
                  ) : (
                    <p id="upi-id-hint" className={hintCls}>
                      Found in your Google Pay, PhonePe, or BHIM profile. Double-check it before
                      printing — payments go to this exact ID.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="payee-name" className={`${labelCls} mb-2`}>
                    Payee / business name *
                  </label>
                  <Input
                    id="payee-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Demo Studio"
                    maxLength={80}
                    aria-invalid={Boolean(name && nameError)}
                    aria-describedby={name && nameError ? "payee-name-error" : undefined}
                    className={pillInputCls}
                  />
                  {name && nameError && (
                    <p id="payee-name-error" role="alert" className={errorCls}>
                      {nameError}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="upi-amt" className={`${labelCls} mb-2`}>
                      Fixed amount (optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[#6B6584]">
                        ₹
                      </span>
                      <Input
                        id="upi-amt"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 500"
                        aria-invalid={Boolean(amountError)}
                        aria-describedby={amountError ? "upi-amt-error" : "upi-amt-hint"}
                        className={`${pillInputCls} pl-10 font-bold`}
                      />
                    </div>
                    {amountError ? (
                      <p id="upi-amt-error" role="alert" className={errorCls}>
                        {amountError}
                      </p>
                    ) : (
                      <p id="upi-amt-hint" className={hintCls}>
                        Leave blank to let the payer enter any amount.
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="upi-note" className={`${labelCls} mb-2`}>
                      Transaction note (optional)
                    </label>
                    <Input
                      id="upi-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Invoice #104"
                      maxLength={80}
                      className={pillInputCls}
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#EEEAFE]/60 p-4 text-sm font-medium leading-relaxed text-[#4B4566]">
                  <div className="mb-1 flex items-center gap-2 font-extrabold text-[#17142B]">
                    <AlertCircle className="h-4 w-4 text-[#5738F5]" />
                    UPI safety notice
                  </div>
                  Generating a UPI QR does not verify or confirm payment. Always confirm the credit
                  in your own bank or UPI app before dispatching goods or services, and never enter
                  your UPI PIN to &ldquo;receive&rdquo; money.
                </div>

                <div>
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#6B6584]">
                    Works with UPI apps such as
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs font-extrabold text-[#17142B]">
                    {["Google Pay", "PhonePe", "Paytm", "BHIM", "Amazon Pay"].map((app) => (
                      <span
                        key={app}
                        className="rounded-xl border border-[#DDD6FE] bg-white px-3 py-1.5"
                      >
                        {app}
                      </span>
                    ))}
                  </div>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="upi-qr-generator"
                  payload={upiPayload}
                  valid={valid}
                  invalidMessage="Enter your UPI ID and payee name and your payment QR will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={`upi-qr-${cleanUpiId.replace(/[^a-zA-Z0-9]/g, "_") || "payment"}`}
                />
              </div>
            </div>

            <div className="mt-8">
              <StandeeDesigner
                payload={upiPayload}
                valid={valid}
                headline="Scan to Pay"
                eyebrow="UPI payment"
                businessName={name.trim()}
                subline="Google Pay · PhonePe · Paytm · BHIM"
                isPro={isPro}
                fileNamePrefix="qrslice-upi-standee"
                onExport={() => trackToolEvent("upi-qr-generator", "download_png")}
              />
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Direct to your bank",
                  body: "The QR encodes a standard upi://pay link, so money moves from the payer's bank to yours through UPI. QRslice never holds the funds.",
                },
                {
                  title: "No QRslice cut",
                  body: "This tool only generates the QR payload. There is no QRslice commission on payments made with it.",
                },
                {
                  title: "Print and counter ready",
                  body: "Download PNG or vector SVG for standees, packaging, invoices, and shop counters.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-black text-[#17142B]">{card.title}</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>

            <section
              aria-label="UPI standee example"
              className="mt-8 grid items-center gap-5 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6 md:grid-cols-2"
            >
              <div>
                <h2 className="text-xl font-black text-[#17142B]">Counter-ready payment standee</h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                  Print your UPI QR as a standee for the counter, packaging, or an invoice.
                  Customers scan with any UPI app and pay straight to your UPI ID, with no QRslice
                  wallet in between and no platform cut.
                </p>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B4566]">
                  Always confirm the credit in your own bank or UPI app before dispatching goods or
                  services.
                </p>
              </div>
              <figure className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]">
                <UpiStandeeArt className="block h-auto w-full" />
              </figure>
            </section>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">UPI QR code questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Will this QR work with any UPI app in India?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    It uses the standard <code>upi://pay</code> format, which UPI apps such as
                    Google Pay, PhonePe, Paytm, and BHIM can open. Test it with your own app before
                    printing.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Fixed amount or any amount?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Both. Set a fixed amount to pre-fill the payment value, or leave it blank so the
                    payer enters their own amount.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does QRslice take a cut from UPI payments?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. Payments made with this QR go directly between banks over UPI. Free
                    downloads carry a small &ldquo;Made with QRslice&rdquo; caption; Pro removes it
                    and unlocks premium designs.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="upi-qr-generator" />
            <RelatedTools currentToolId="upi-qr-generator" />
            <QrSliceConversionCard toolContext="UPI payment" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
