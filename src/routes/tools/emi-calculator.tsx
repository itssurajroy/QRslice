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

export const Route = createFileRoute("/tools/emi-calculator")({
  head: () => buildToolHead("emi-calculator"),
  component: EmiCalculatorPage,
});

interface YearSummary {
  year: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayment: number;
  yearly: YearSummary[];
}

/**
 * Standard reducing-balance EMI:
 *   EMI = P x r x (1+r)^n / ((1+r)^n - 1)
 * where r is the monthly rate and n the number of monthly payments.
 * At 0% interest the EMI is simply P / n. The yearly summary walks the
 * amortization month by month; the final month settles any rounding
 * remainder so the closing balance is exactly zero.
 */
function calculateEmi(principal: number, annualRatePercent: number, months: number): EmiResult {
  const r = annualRatePercent / 12 / 100;
  const emi =
    r === 0
      ? principal / months
      : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

  let balance = principal;
  let totalInterest = 0;
  const yearly: YearSummary[] = [];
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let month = 1; month <= months; month++) {
    const interest = balance * r;
    let principalPart = emi - interest;
    if (month === months || principalPart > balance) principalPart = balance;
    balance -= principalPart;
    totalInterest += interest;
    yearPrincipal += principalPart;
    yearInterest += interest;
    if (month % 12 === 0 || month === months) {
      yearly.push({
        year: Math.ceil(month / 12),
        principalPaid: yearPrincipal,
        interestPaid: yearInterest,
        balance: Math.max(balance, 0),
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return {
    emi,
    totalInterest,
    totalPayment: principal + totalInterest,
    yearly,
  };
}

function fmtINR(value: number): string {
  return "₹" + Math.round(value).toLocaleString("en-IN");
}

function EmiCalculatorPage() {
  useToolOpen("emi-calculator");
  const [amountInput, setAmountInput] = useState("500000");
  const [rateInput, setRateInput] = useState("10.5");
  const [tenureInput, setTenureInput] = useState("5");
  const [tenureUnit, setTenureUnit] = useState<"years" | "months">("years");
  const [copied, setCopied] = useState(false);

  const principal = Number(amountInput);
  const amountError =
    amountInput.trim() === ""
      ? "Enter the loan amount."
      : !Number.isFinite(principal) || principal <= 0
        ? "Enter a loan amount above ₹0."
        : principal > 1_000_000_000
          ? "That loan amount is too large for this calculator."
          : null;

  const rate = Number(rateInput);
  const rateError =
    rateInput.trim() === ""
      ? "Enter the annual interest rate."
      : !Number.isFinite(rate) || rate < 0 || rate > 60
        ? "Interest rate must be between 0% and 60% per year."
        : null;

  const tenure = Number(tenureInput);
  const months = tenureUnit === "years" ? Math.round(tenure * 12) : Math.round(tenure);
  const tenureError =
    tenureInput.trim() === ""
      ? "Enter the loan tenure."
      : !Number.isFinite(tenure) || tenure <= 0
        ? "Tenure must be above zero."
        : months < 1 || months > 600
          ? "Tenure must be between 1 month and 50 years."
          : null;

  const valid = !amountError && !rateError && !tenureError;
  const result = valid ? calculateEmi(principal, rate, months) : null;

  useEffect(() => {
    if (valid) trackToolEvent("emi-calculator", "calculate");
  }, [valid, principal, rate, months]);

  const handleCopy = async () => {
    if (!result) return;
    const lines = [
      `EMI calculation`,
      `Loan amount: ${fmtINR(principal)} at ${rate}% per year for ${months} months`,
      `Monthly EMI: ${fmtINR(result.emi)}`,
      `Total interest: ${fmtINR(result.totalInterest)}`,
      `Total payment: ${fmtINR(result.totalPayment)}`,
      "Calculated with QRslice EMI Calculator (estimate; lender terms may differ)",
    ];
    if (await copyText(lines.join("\n"), "EMI result copied to clipboard.")) {
      trackToolEvent("emi-calculator", "copy");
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
      <ToolJsonLd toolId="emi-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="EMI Calculator"
          subtitle="Work out the monthly EMI, total interest, and year-by-year balance for any loan in seconds."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="emi-amount" className={labelCls}>
                    Loan amount (₹) *
                  </label>
                  <div className="relative mt-2">
                    <IndianRupee className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="emi-amount"
                      type="text"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder="500000"
                      aria-invalid={Boolean(amountError)}
                      aria-describedby={amountError ? "emi-amount-error" : undefined}
                      className={`${pillInputCls} pl-12`}
                    />
                  </div>
                  {amountError ? (
                    <p id="emi-amount-error" role="alert" className={errorCls}>
                      {amountError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="emi-rate" className={labelCls}>
                    Interest rate (% per year) *
                  </label>
                  <Input
                    id="emi-rate"
                    type="text"
                    inputMode="decimal"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value.replace(/[^0-9.]/g, ""))}
                    placeholder="10.5"
                    aria-invalid={Boolean(rateError)}
                    aria-describedby={rateError ? "emi-rate-error" : "emi-rate-hint"}
                    className={`${pillInputCls} mt-2`}
                  />
                  {rateError ? (
                    <p id="emi-rate-error" role="alert" className={errorCls}>
                      {rateError}
                    </p>
                  ) : (
                    <p id="emi-rate-hint" className={hintCls}>
                      The annual reducing-balance rate from your loan offer.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="emi-tenure" className={labelCls}>
                    Tenure *
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="emi-tenure"
                      type="text"
                      inputMode="decimal"
                      value={tenureInput}
                      onChange={(e) => setTenureInput(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder="5"
                      aria-invalid={Boolean(tenureError)}
                      aria-describedby={tenureError ? "emi-tenure-error" : undefined}
                      className={`${pillInputCls} flex-1`}
                    />
                    <div role="group" aria-label="Tenure unit" className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTenureUnit("years")}
                        aria-pressed={tenureUnit === "years"}
                        className={toggleCls(tenureUnit === "years")}
                      >
                        Years
                      </button>
                      <button
                        type="button"
                        onClick={() => setTenureUnit("months")}
                        aria-pressed={tenureUnit === "months"}
                        className={toggleCls(tenureUnit === "months")}
                      >
                        Months
                      </button>
                    </div>
                  </div>
                  {tenureError ? (
                    <p id="emi-tenure-error" role="alert" className={errorCls}>
                      {tenureError}
                    </p>
                  ) : (
                    <p className={hintCls}>{months} monthly payments.</p>
                  )}
                </div>

                {result && result.yearly.length > 1 ? (
                  <div>
                    <h2 className="text-sm font-extrabold text-[#17142B]">Year-by-year summary</h2>
                    <div className="mt-3 overflow-x-auto rounded-2xl border border-[#DDD6FE]">
                      <table className="w-full min-w-[30rem] text-left text-sm">
                        <thead>
                          <tr className="bg-[#EEEAFE]/70 text-xs font-black uppercase tracking-wide text-[#4328D9]">
                            <th scope="col" className="px-4 py-3">
                              Year
                            </th>
                            <th scope="col" className="px-4 py-3">
                              Principal paid
                            </th>
                            <th scope="col" className="px-4 py-3">
                              Interest paid
                            </th>
                            <th scope="col" className="px-4 py-3">
                              Balance left
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.yearly.map((row) => (
                            <tr
                              key={row.year}
                              className="border-t border-[#DDD6FE]/70 font-medium text-[#4B4566]"
                            >
                              <td className="px-4 py-3 font-extrabold text-[#17142B]">
                                {row.year}
                              </td>
                              <td className="px-4 py-3">{fmtINR(row.principalPaid)}</td>
                              <td className="px-4 py-3">{fmtINR(row.interestPaid)}</td>
                              <td className="px-4 py-3">{fmtINR(row.balance)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-[#E4DEFF] bg-white p-6 text-[#17142B] shadow-sm sm:p-7">
                  <h2 className="text-sm font-black uppercase tracking-widest text-[#4328D9]">
                    Monthly EMI
                  </h2>
                  {result ? (
                    <>
                      <p className="mt-2 text-4xl font-black tracking-tight text-[#4328D9]">
                        {fmtINR(result.emi)}
                      </p>
                      <dl className="mt-6 space-y-3 text-sm font-semibold">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">Loan amount</dt>
                          <dd>{fmtINR(principal)}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-[#4B4566]">Total interest</dt>
                          <dd>{fmtINR(result.totalInterest)}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-[#E4DEFF] pt-3">
                          <dt className="text-[#4B4566]">Total payment</dt>
                          <dd className="font-black text-[#4328D9]">
                            {fmtINR(result.totalPayment)}
                          </dd>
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
                      Enter a valid loan amount, rate, and tenure and your EMI will appear here.
                    </p>
                  )}
                </div>
                <p className={`${hintCls} px-2`}>
                  Estimate using the standard reducing-balance formula. Processing fees, insurance,
                  and lender rounding can change the actual EMI.
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How is EMI calculated?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    EMI = P × r × (1+r)<sup>n</sup> ÷ ((1+r)<sup>n</sup> − 1), where P is the loan
                    amount, r the monthly interest rate, and n the number of monthly payments. Early
                    EMIs are mostly interest; later ones are mostly principal — see the year-by-year
                    summary.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does a longer tenure always cost more?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes, at the same rate. A longer tenure lowers the monthly EMI but you pay
                    interest for more months, so the total interest rises. Compare both numbers
                    before choosing.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why might my bank&apos;s EMI differ slightly?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Lenders may add processing fees or insurance to the financed amount, round the
                    EMI up, or use a different first-payment date. Treat this result as a close
                    estimate and confirm the final schedule with your lender.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="emi-calculator" />
            <RelatedTools currentToolId="emi-calculator" />
            <QrSliceConversionCard toolContext="EMI calculation" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
