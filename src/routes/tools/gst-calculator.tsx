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

export const Route = createFileRoute("/tools/gst-calculator")({
  head: () => buildToolHead("gst-calculator"),
  component: GstCalculatorPage,
});

const GST_SLABS = [0, 5, 12, 18, 28] as const;

interface GstResult {
  base: number;
  gst: number;
  total: number;
  cgst: number;
  sgst: number;
  igst: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Add mode: GST = amount x rate%, total = amount + GST.
 * Remove mode: base = amount / (1 + rate/100), GST = amount - base.
 * Intra-state splits GST into equal CGST + SGST halves; inter-state is
 * charged fully as IGST. Figures are rounded to paise for display.
 */
function calculateGst(
  amount: number,
  ratePercent: number,
  mode: "add" | "remove",
  supply: "intra" | "inter",
): GstResult {
  const base = mode === "add" ? amount : amount / (1 + ratePercent / 100);
  const gst = mode === "add" ? (amount * ratePercent) / 100 : amount - base;
  const total = mode === "add" ? amount + gst : amount;
  // SGST takes the paise remainder so CGST + SGST always equals total GST.
  const cgst = round2(gst / 2);
  return {
    base: round2(base),
    gst: round2(gst),
    total: round2(total),
    cgst: supply === "intra" ? cgst : 0,
    sgst: supply === "intra" ? round2(gst - cgst) : 0,
    igst: supply === "inter" ? round2(gst) : 0,
  };
}

function fmtINR(value: number): string {
  return (
    "₹" + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

function GstCalculatorPage() {
  useToolOpen("gst-calculator");
  const [amountInput, setAmountInput] = useState("10000");
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [slab, setSlab] = useState<number | "custom">(18);
  const [customRateInput, setCustomRateInput] = useState("");
  const [supply, setSupply] = useState<"intra" | "inter">("intra");
  const [copied, setCopied] = useState(false);

  const amount = Number(amountInput);
  const amountError =
    amountInput.trim() === ""
      ? "Enter an amount."
      : !Number.isFinite(amount) || amount < 0
        ? "Enter a valid amount of ₹0 or more."
        : amount > 1_000_000_000
          ? "That amount is too large for this calculator."
          : null;

  const rate = slab === "custom" ? Number(customRateInput) : slab;
  const rateError =
    slab !== "custom"
      ? null
      : customRateInput.trim() === ""
        ? "Enter your custom GST rate."
        : !Number.isFinite(rate) || rate < 0 || rate > 100
          ? "GST rate must be between 0% and 100%."
          : null;

  const valid = !amountError && !rateError;
  const result = valid ? calculateGst(amount, rate, mode, supply) : null;

  useEffect(() => {
    if (valid) trackToolEvent("gst-calculator", "calculate");
  }, [valid, amount, rate, mode, supply]);

  const handleCopy = async () => {
    if (!result) return;
    const lines = [
      `GST calculation (${mode === "add" ? "GST added" : "GST removed"}, ${rate}% GST, ${
        supply === "intra" ? "intra-state" : "inter-state"
      })`,
      `Amount before GST: ${fmtINR(result.base)}`,
      supply === "intra"
        ? `CGST (${rate / 2}%): ${fmtINR(result.cgst)}\nSGST (${rate / 2}%): ${fmtINR(result.sgst)}`
        : `IGST (${rate}%): ${fmtINR(result.igst)}`,
      `Total GST: ${fmtINR(result.gst)}`,
      `Total amount: ${fmtINR(result.total)}`,
      "Calculated with QRslice GST Calculator",
    ];
    if (await copyText(lines.join("\n"), "GST result copied to clipboard.")) {
      trackToolEvent("gst-calculator", "copy");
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
      <ToolJsonLd toolId="gst-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="GST Calculator"
          subtitle="Add GST to a price or pull it out of a GST-inclusive amount, with the CGST/SGST or IGST split shown clearly."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <span id="gst-mode-label" className={labelCls}>
                    Calculation type
                  </span>
                  <div
                    role="group"
                    aria-labelledby="gst-mode-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setMode("add")}
                      aria-pressed={mode === "add"}
                      className={toggleCls(mode === "add")}
                    >
                      Add GST
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("remove")}
                      aria-pressed={mode === "remove"}
                      className={toggleCls(mode === "remove")}
                    >
                      Remove GST
                    </button>
                  </div>
                  <p className={hintCls}>
                    {mode === "add"
                      ? "Your amount is before GST; we work out the GST and the final total."
                      : "Your amount already includes GST; we work out the base price and GST inside it."}
                  </p>
                </div>

                <div>
                  <label htmlFor="gst-amount" className={labelCls}>
                    Amount (₹) *
                  </label>
                  <div className="relative mt-2">
                    <IndianRupee className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="gst-amount"
                      type="text"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder="10000"
                      aria-invalid={Boolean(amountError)}
                      aria-describedby={amountError ? "gst-amount-error" : undefined}
                      className={`${pillInputCls} pl-12`}
                    />
                  </div>
                  {amountError ? (
                    <p id="gst-amount-error" role="alert" className={errorCls}>
                      {amountError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <span id="gst-rate-label" className={labelCls}>
                    GST rate
                  </span>
                  <div
                    role="group"
                    aria-labelledby="gst-rate-label"
                    className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6"
                  >
                    {GST_SLABS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSlab(s)}
                        aria-pressed={slab === s}
                        className={toggleCls(slab === s)}
                      >
                        {s}%
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSlab("custom")}
                      aria-pressed={slab === "custom"}
                      className={toggleCls(slab === "custom")}
                    >
                      Custom
                    </button>
                  </div>
                  {slab === "custom" ? (
                    <div className="mt-3">
                      <label htmlFor="gst-custom-rate" className={labelCls}>
                        Custom GST rate (%)
                      </label>
                      <Input
                        id="gst-custom-rate"
                        type="text"
                        inputMode="decimal"
                        value={customRateInput}
                        onChange={(e) => setCustomRateInput(e.target.value.replace(/[^0-9.]/g, ""))}
                        placeholder="e.g. 3 or 7.5"
                        aria-invalid={Boolean(rateError)}
                        aria-describedby={rateError ? "gst-rate-error" : "gst-rate-hint"}
                        className={`${pillInputCls} mt-2 sm:max-w-xs`}
                      />
                      {rateError ? (
                        <p id="gst-rate-error" role="alert" className={errorCls}>
                          {rateError}
                        </p>
                      ) : (
                        <p id="gst-rate-hint" className={hintCls}>
                          For special rates like 3% (gold) or 0.25%.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>

                <div>
                  <span id="gst-supply-label" className={labelCls}>
                    Place of supply
                  </span>
                  <div
                    role="group"
                    aria-labelledby="gst-supply-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setSupply("intra")}
                      aria-pressed={supply === "intra"}
                      className={toggleCls(supply === "intra")}
                    >
                      Within state (CGST + SGST)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupply("inter")}
                      aria-pressed={supply === "inter"}
                      className={toggleCls(supply === "inter")}
                    >
                      Other state (IGST)
                    </button>
                  </div>
                </div>
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm sm:p-7">
                  <h2 className="text-sm font-black uppercase tracking-widest text-[#4328D9]">
                    {mode === "add" ? "Total with GST" : "Amount before GST"}
                  </h2>
                  {result ? (
                    <>
                      <p className="mt-2 text-4xl font-black tracking-tight text-[#4328D9]">
                        {fmtINR(mode === "add" ? result.total : result.base)}
                      </p>
                      <dl className="mt-6 space-y-3 text-sm font-semibold">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">Amount before GST</dt>
                          <dd>{fmtINR(result.base)}</dd>
                        </div>
                        {supply === "intra" ? (
                          <>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-[#4B4566]">CGST ({rate / 2}%)</dt>
                              <dd>{fmtINR(result.cgst)}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-[#4B4566]">SGST ({rate / 2}%)</dt>
                              <dd>{fmtINR(result.sgst)}</dd>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-[#4B4566]">IGST ({rate}%)</dt>
                            <dd>{fmtINR(result.igst)}</dd>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-4 border-t border-[#E4DEFF] pt-3">
                          <dt className="text-[#4B4566]">Total GST ({rate}%)</dt>
                          <dd>{fmtINR(result.gst)}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">Total amount</dt>
                          <dd className="font-black text-[#4328D9]">{fmtINR(result.total)}</dd>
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
                      Enter a valid amount and GST rate and the break-up will appear here.
                    </p>
                  )}
                </div>
                <p className={`${hintCls} px-2`}>
                  For quick estimates only — confirm the rate and place-of-supply rules for your
                  goods or services before invoicing.
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How is GST added and removed?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    To add: GST = amount × rate ÷ 100. To remove GST from an inclusive price: base =
                    amount ÷ (1 + rate ÷ 100), and the GST inside is the difference. For example,
                    ₹11,800 including 18% GST is ₹10,000 + ₹1,800 GST.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    CGST/SGST or IGST — which applies?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Sales within your state split the GST equally into CGST and SGST. Sales to
                    another state charge the full amount as IGST. The total GST is the same either
                    way.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Which GST slab applies to my product?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Slabs depend on the goods or service classification and change from time to
                    time. This calculator does the maths for the rate you choose — check the current
                    rate for your category on the GST portal or with your accountant.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="gst-calculator" />
            <RelatedTools currentToolId="gst-calculator" />
            <QrSliceConversionCard toolContext="GST calculation" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
