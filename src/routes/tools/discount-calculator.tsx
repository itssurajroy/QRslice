import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Copy, IndianRupee } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  ToolHero,
  copyText,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/discount-calculator")({
  head: () => buildToolHead("discount-calculator"),
  component: DiscountCalculatorPage,
});

interface DiscountResult {
  finalPrice: number;
  savings: number;
  percentOff: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Percent mode: savings = MRP x percent/100, final = MRP - savings.
 * Final-price mode (reverse): savings = MRP - final,
 * percent off = savings / MRP x 100.
 */
function calculateDiscount(mrp: number, mode: "percent" | "final", value: number): DiscountResult {
  if (mode === "percent") {
    const savings = (mrp * value) / 100;
    return { finalPrice: round2(mrp - savings), savings: round2(savings), percentOff: value };
  }
  const savings = mrp - value;
  return {
    finalPrice: round2(value),
    savings: round2(savings),
    percentOff: mrp > 0 ? round2((savings / mrp) * 100) : 0,
  };
}

function fmtINR(value: number): string {
  return (
    "₹" + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

function DiscountCalculatorPage() {
  useToolOpen("discount-calculator");
  const [mrpInput, setMrpInput] = useState("1999");
  const [mode, setMode] = useState<"percent" | "final">("percent");
  const [percentInput, setPercentInput] = useState("40");
  const [finalInput, setFinalInput] = useState("");
  const [copied, setCopied] = useState(false);

  const mrp = Number(mrpInput);
  const mrpError =
    mrpInput.trim() === ""
      ? "Enter the MRP or original price."
      : !Number.isFinite(mrp) || mrp <= 0
        ? "MRP must be above ₹0."
        : mrp > 1_000_000_000
          ? "That price is too large for this calculator."
          : null;

  const percent = Number(percentInput);
  const percentError =
    mode !== "percent"
      ? null
      : percentInput.trim() === ""
        ? "Enter the discount percentage."
        : !Number.isFinite(percent) || percent < 0 || percent > 100
          ? "Discount must be between 0% and 100%."
          : null;

  const finalPrice = Number(finalInput);
  const finalError =
    mode !== "final"
      ? null
      : finalInput.trim() === ""
        ? "Enter the final selling price."
        : !Number.isFinite(finalPrice) || finalPrice < 0
          ? "Final price must be ₹0 or more."
          : !mrpError && finalPrice > mrp
            ? "Final price is higher than the MRP — that is a markup, not a discount."
            : null;

  const valid = !mrpError && !percentError && !finalError;
  const result = valid
    ? calculateDiscount(mrp, mode, mode === "percent" ? percent : finalPrice)
    : null;

  useEffect(() => {
    if (valid) trackToolEvent("discount-calculator", "calculate");
  }, [valid, mrp, mode, percent, finalPrice]);

  const handleCopy = async () => {
    if (!result) return;
    const lines = [
      `Discount calculation`,
      `MRP: ${fmtINR(mrp)}`,
      `Discount: ${result.percentOff}% (you save ${fmtINR(result.savings)})`,
      `Final price: ${fmtINR(result.finalPrice)}`,
      "Calculated with QRslice Discount Calculator",
    ];
    if (await copyText(lines.join("\n"), "Discount result copied to clipboard.")) {
      trackToolEvent("discount-calculator", "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleCls = (active: boolean) =>
    `flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
      active
        ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
        : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
    }`;

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="discount-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Discount Calculator"
          subtitle="See the real selling price and your savings from any percentage off — or work backwards from the final price."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="discount-mrp" className={labelCls}>
                    MRP / original price (₹) *
                  </label>
                  <div className="relative mt-2">
                    <IndianRupee className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="discount-mrp"
                      type="text"
                      inputMode="decimal"
                      value={mrpInput}
                      onChange={(e) => setMrpInput(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder="1999"
                      aria-invalid={Boolean(mrpError)}
                      aria-describedby={mrpError ? "discount-mrp-error" : undefined}
                      className={`${pillInputCls} pl-12`}
                    />
                  </div>
                  {mrpError ? (
                    <p id="discount-mrp-error" role="alert" className={errorCls}>
                      {mrpError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <span id="discount-mode-label" className={labelCls}>
                    What do you know?
                  </span>
                  <div
                    role="group"
                    aria-labelledby="discount-mode-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setMode("percent")}
                      aria-pressed={mode === "percent"}
                      className={toggleCls(mode === "percent")}
                    >
                      Discount %
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("final")}
                      aria-pressed={mode === "final"}
                      className={toggleCls(mode === "final")}
                    >
                      Final price
                    </button>
                  </div>
                </div>

                {mode === "percent" ? (
                  <div>
                    <label htmlFor="discount-percent" className={labelCls}>
                      Discount percentage (%) *
                    </label>
                    <Input
                      id="discount-percent"
                      type="text"
                      inputMode="decimal"
                      value={percentInput}
                      onChange={(e) => setPercentInput(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder="40"
                      aria-invalid={Boolean(percentError)}
                      aria-describedby={
                        percentError ? "discount-percent-error" : "discount-percent-hint"
                      }
                      className={`${pillInputCls} mt-2`}
                    />
                    {percentError ? (
                      <p id="discount-percent-error" role="alert" className={errorCls}>
                        {percentError}
                      </p>
                    ) : (
                      <p id="discount-percent-hint" className={hintCls}>
                        For stacked offers like “40% + extra 10%”, run the calculator twice — the
                        second discount applies to the already-reduced price.
                      </p>
                    )}
                    <div
                      className="mt-3 flex flex-wrap gap-2"
                      role="group"
                      aria-label="Common discounts"
                    >
                      {[10, 20, 30, 40, 50, 60, 70].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPercentInput(String(p))}
                          aria-pressed={percentInput === String(p)}
                          className={`min-h-11 rounded-xl border px-4 py-2 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            percentInput === String(p)
                              ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white"
                              : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
                          }`}
                        >
                          {p}% off
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="discount-final" className={labelCls}>
                      Final selling price (₹) *
                    </label>
                    <div className="relative mt-2">
                      <IndianRupee className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                      <Input
                        id="discount-final"
                        type="text"
                        inputMode="decimal"
                        value={finalInput}
                        onChange={(e) => setFinalInput(e.target.value.replace(/[^0-9.]/g, ""))}
                        placeholder="1199"
                        aria-invalid={Boolean(finalError)}
                        aria-describedby={
                          finalError ? "discount-final-error" : "discount-final-hint"
                        }
                        className={`${pillInputCls} pl-12`}
                      />
                    </div>
                    {finalError ? (
                      <p id="discount-final-error" role="alert" className={errorCls}>
                        {finalError}
                      </p>
                    ) : (
                      <p id="discount-final-hint" className={hintCls}>
                        We work out the real percentage off and your savings from the MRP.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm sm:p-7">
                  <h2 className="text-sm font-black uppercase tracking-widest text-[#4328D9]">
                    Final price
                  </h2>
                  {result ? (
                    <>
                      <p className="mt-2 text-4xl font-black tracking-tight text-[#4328D9]">
                        {fmtINR(result.finalPrice)}
                      </p>
                      <dl className="mt-6 space-y-3 text-sm font-semibold">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">MRP</dt>
                          <dd>{fmtINR(mrp)}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">Discount</dt>
                          <dd>{result.percentOff}% off</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-[#E4DEFF] pt-3">
                          <dt className="text-[#4B4566]">You save</dt>
                          <dd className="font-black text-[#4328D9]">{fmtINR(result.savings)}</dd>
                        </div>
                      </dl>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5738F5] px-5 py-3 text-sm font-extrabold text-white outline-none transition hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? "Copied" : "Copy result"}
                      </button>
                    </>
                  ) : (
                    <p className="mt-3 text-sm font-medium text-[#4B4566]">
                      Enter the MRP and discount details and the final price will appear here.
                    </p>
                  )}
                </div>
                <p className={`${hintCls} px-2`}>
                  Taxes, delivery, and platform fees are not included unless they are already part
                  of the prices you entered.
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How do stacked discounts like “40% + 10%” work?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    They do not add up to 50%. The second discount applies to the price after the
                    first: ₹1,000 at 40% off is ₹600, then 10% off ₹600 is ₹540 — a 46% total
                    discount. Run this calculator twice to check any stacked offer.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How do I check if a sale price is really X% off?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Switch to “Final price”, enter the MRP and the selling price, and the calculator
                    shows the true percentage off and your savings.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="discount-calculator" />
            <RelatedTools currentToolId="discount-calculator" />
            <QrSliceConversionCard toolContext="discount calculation" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
