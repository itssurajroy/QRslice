import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { toast } from "sonner";
import { Calculator, TrendingUp, ArrowRight, PiggyBank } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";

export const Route = createFileRoute("/tools/income-calculator")({
  head: () => buildToolHead("income-calculator"),
  component: IncomeCalculatorTool,
});

const NICHES = [
  { name: "Finance & Crypto", multiplier: 1.8 },
  { name: "Tech & Software", multiplier: 1.5 },
  { name: "Fitness & Health", multiplier: 1.3 },
  { name: "Lifestyle & Fashion", multiplier: 1.1 },
  { name: "Gaming & Entertainment", multiplier: 0.9 },
  { name: "Education & Coaching", multiplier: 1.4 },
];

const PLATFORMS = [
  { name: "Instagram", baseRate: 1.2 },
  { name: "YouTube", baseRate: 1.6 },
  { name: "X / Twitter", baseRate: 1.0 },
  { name: "LinkedIn", baseRate: 1.5 },
];

function fmtINR(val: number): string {
  return "₹" + Math.round(val).toLocaleString("en-IN");
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error("Clipboard API unavailable");
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    // Sync from sliders/presets, but never overwrite an in-progress edit
    // such as an empty field the user is about to retype.
    if (text !== "" && Number(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4B4566]">
      <span className="sr-only">{label}</span>
      <input
        aria-label={label}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (event.target.value.trim() === "") return;
          const next = Number(event.target.value);
          if (Number.isFinite(next)) {
            onChange(Math.max(min, max === undefined ? next : Math.min(max, next)));
          }
        }}
        onBlur={() => setText(String(value))}
        className="h-11 w-28 rounded-xl border border-[#DDD6FE] bg-white px-3 text-right text-sm font-extrabold text-[#17142B] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
      />
      {suffix ? <span>{suffix}</span> : null}
    </label>
  );
}

function IncomeCalculatorTool() {
  useToolOpen("income-calculator");
  const [followers, setFollowers] = useState<number>(10000);
  const [platform, setPlatform] = useState<string>("Instagram");
  const [niche, setNiche] = useState<string>("Tech & Software");
  const [engagement, setEngagement] = useState<number>(3);
  const [sponsoredPosts, setSponsoredPosts] = useState<number>(1);
  const [productSalesPerMonth, setProductSalesPerMonth] = useState<number>(10);
  const [avgProductPrice, setAvgProductPrice] = useState<number>(299);
  const [monthlyTips, setMonthlyTips] = useState<number>(10);
  const [avgTip, setAvgTip] = useState<number>(100);
  const [copiedSummary, setCopiedSummary] = useState(false);
  // Counts-only analytics: a changed estimate counts as one calculation
  // (throttled in the helper, never per keystroke, inputs never stored).
  const calculateMounted = useRef(false);
  useEffect(() => {
    if (!calculateMounted.current) {
      calculateMounted.current = true;
      return;
    }
    trackToolEvent("income-calculator", "calculate");
  }, [followers, platform, niche, engagement]);

  const calculations = useMemo(() => {
    const selectedNiche = NICHES.find((n) => n.name === niche)?.multiplier ?? 1.0;
    const selectedPlatform = PLATFORMS.find((p) => p.name === platform)?.baseRate ?? 1.0;

    // Sponsorship estimation:
    const safeFollowers = Math.max(0, followers);
    const rawRatePerPost =
      safeFollowers *
      (Math.min(30, Math.max(0, engagement)) / 100) *
      3 *
      selectedNiche *
      selectedPlatform;
    const ratePerPost = rawRatePerPost > 0 ? Math.max(500, rawRatePerPost) : 0;
    const monthlyBrandDeals = ratePerPost * Math.max(0, sponsoredPosts);

    // Digital Products:
    const monthlyProductRevenue = Math.max(0, productSalesPerMonth) * Math.max(0, avgProductPrice);

    // Tips:
    const monthlyTipsRevenue = Math.max(0, monthlyTips) * Math.max(0, avgTip);

    const totalMonthly = monthlyBrandDeals + monthlyProductRevenue + monthlyTipsRevenue;
    const totalAnnual = totalMonthly * 12;

    // Illustrative fee comparison: assumes another platform charged 12% on digital sales and tips.
    const competitorFeeMonthly = (monthlyProductRevenue + monthlyTipsRevenue) * 0.12;
    const competitorFeeAnnual = competitorFeeMonthly * 12;

    return {
      ratePerPost,
      monthlyBrandDeals,
      monthlyProductRevenue,
      monthlyTipsRevenue,
      totalMonthly,
      totalAnnual,
      competitorFeeAnnual,
    };
  }, [
    followers,
    platform,
    niche,
    engagement,
    sponsoredPosts,
    productSalesPerMonth,
    avgProductPrice,
    monthlyTips,
    avgTip,
  ]);

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <ToolJsonLd toolId="income-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="pt-10 pb-8 text-center md:pt-14 md:pb-10">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <h1 className="text-balance text-[2rem] font-black leading-[1.08] tracking-tight text-[#17142B] sm:text-4xl md:text-5xl">
              Estimate creator income from your own assumptions
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4566]">
              An illustrative estimate only — not a promise of earnings. Adjust every assumption to
              match your real audience, prices, and sales.
            </p>
          </div>
        </section>

        {/* Calculator Main Section */}
        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Input Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-2xl border border-[#E4DEFF] bg-white p-5 text-[#17142B] shadow-sm sm:p-6 md:p-8 space-y-7">
                {/* Follower slider */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#17142B]">Follower Count</span>
                    <NumberField
                      label="Follower count"
                      value={followers}
                      max={5000000}
                      step={500}
                      onChange={setFollowers}
                    />
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Follower Count"
                      value={[Math.min(1000000, Math.max(0, followers))]}
                      min={0}
                      max={1000000}
                      step={1000}
                      onValueChange={(val) => setFollowers(val[0] ?? 1000)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-[#6B6584] font-medium">
                      <span>0</span>
                      <span>100k</span>
                      <span>500k</span>
                      <span>1M+</span>
                    </div>
                  </div>
                </div>

                {/* Platform Selector */}
                <div className="border-t border-border pt-6">
                  <span className="text-sm font-extrabold text-[#17142B]">Primary Platform</span>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        aria-pressed={platform === p.name}
                        onClick={() => setPlatform(p.name)}
                        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          platform === p.name
                            ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        <span>{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Niche Selector */}
                <div className="border-t border-border pt-6">
                  <span className="text-sm font-extrabold text-[#17142B]">
                    Content Category / Niche
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.name}
                        type="button"
                        aria-pressed={niche === n.name}
                        onClick={() => setNiche(n.name)}
                        className={`min-h-11 rounded-xl border px-4 py-2.5 text-xs font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          niche === n.name
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        {n.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Engagement Rate Slider */}
                <div className="border-t border-border pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#17142B]">
                      Average Engagement Rate
                    </span>
                    <NumberField
                      label="Engagement rate percent"
                      value={engagement}
                      max={30}
                      step={0.1}
                      suffix="%"
                      onChange={setEngagement}
                    />
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Average Engagement Rate"
                      value={[Math.min(12, Math.max(1, engagement))]}
                      min={1}
                      max={12}
                      step={0.1}
                      onValueChange={(val) => setEngagement(val[0] ?? 1)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-[#6B6584]">
                      <span>1% (Standard)</span>
                      <span>4% (High)</span>
                      <span>12% (Viral)</span>
                    </div>
                  </div>
                </div>

                {/* Sponsored Deals Slider */}
                <div className="border-t border-border pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#17142B]">
                      Sponsored Posts / Brand Deals per Month
                    </span>
                    <NumberField
                      label="Sponsored posts per month"
                      value={sponsoredPosts}
                      max={30}
                      suffix="deals"
                      onChange={setSponsoredPosts}
                    />
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Sponsored Posts or Brand Deals per Month"
                      value={[Math.min(8, Math.max(0, sponsoredPosts))]}
                      min={0}
                      max={8}
                      step={1}
                      onValueChange={(val) => setSponsoredPosts(val[0] ?? 0)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-[#6B6584] font-medium">
                      <span>0 deals</span>
                      <span>2 deals/mo</span>
                      <span>4 deals/mo</span>
                      <span>8 deals/mo</span>
                    </div>
                  </div>
                </div>

                {/* Digital Product & Tip Sliders */}
                <div className="border-t border-border pt-6 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        Digital Product Sales / Month
                      </span>
                      <NumberField
                        label="Digital product sales per month"
                        value={productSalesPerMonth}
                        max={10000}
                        suffix="units"
                        onChange={setProductSalesPerMonth}
                      />
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Digital Product Sales per Month"
                        value={[Math.min(300, Math.max(0, productSalesPerMonth))]}
                        min={0}
                        max={300}
                        step={5}
                        onValueChange={(val) => setProductSalesPerMonth(val[0] ?? 0)}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        Average Product Price
                      </span>
                      <NumberField
                        label="Average product price in rupees"
                        value={avgProductPrice}
                        max={100000}
                        step={10}
                        suffix="₹"
                        onChange={setAvgProductPrice}
                      />
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Average Product Price"
                        value={[Math.min(4999, Math.max(99, avgProductPrice))]}
                        min={99}
                        max={4999}
                        step={50}
                        onValueChange={(val) => setAvgProductPrice(val[0] ?? 499)}
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[199, 499, 999, 1999].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setAvgProductPrice(p)}
                            aria-pressed={avgProductPrice === p}
                            className={`min-h-11 rounded-xl border px-3.5 py-2 text-[11px] font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                              avgProductPrice === p
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-pale/40 text-[#6B6584] hover:bg-pale"
                            }`}
                          >
                            ₹{p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        Monthly UPI Fan Tips
                      </span>
                      <NumberField
                        label="Monthly UPI fan tips"
                        value={monthlyTips}
                        max={10000}
                        suffix="tips"
                        onChange={setMonthlyTips}
                      />
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Monthly UPI Fan Tips"
                        value={[Math.min(200, Math.max(0, monthlyTips))]}
                        min={0}
                        max={200}
                        step={5}
                        onValueChange={(val) => setMonthlyTips(val[0] ?? 0)}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        Average Tip Amount
                      </span>
                      <NumberField
                        label="Average tip amount in rupees"
                        value={avgTip}
                        max={100000}
                        step={10}
                        suffix="₹"
                        onChange={setAvgTip}
                      />
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Average Tip Amount"
                        value={[Math.min(1000, avgTip)]}
                        min={0}
                        max={1000}
                        step={10}
                        onValueChange={(val) => setAvgTip(val[0] ?? 0)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Results Card (5 cols) */}
              <div className="lg:col-span-5 min-w-0 flex flex-col rounded-2xl border-2 border-[#5738F5]/30 bg-white p-5 text-[#17142B] shadow-sm sm:p-6 md:p-8">
                <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#17142B]">
                  <TrendingUp className="h-4 w-4" />
                  Illustrative estimate
                </div>

                <div className="mt-4">
                  <span className="text-xs text-[#6B6584]">Estimated monthly total</span>
                  <div className="mt-1 break-all text-4xl font-black tabular-nums tracking-tight text-[#17142B] sm:text-5xl">
                    {fmtINR(calculations.totalMonthly)}
                  </div>
                  <div className="text-xs font-semibold text-success mt-1">
                    {fmtINR(calculations.totalAnnual)} / year if the same month repeated 12 times
                  </div>
                </div>

                {/* Revenue Breakdown */}
                <div className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[#6B6584]">Brand Deals & Sponsors</span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyBrandDeals)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[#6B6584]">
                      Digital Products ({productSalesPerMonth} sales)
                    </span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyProductRevenue)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[#6B6584]">Fan Tips via UPI ({monthlyTips} tips)</span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyTipsRevenue)}
                    </span>
                  </div>
                </div>

                {/* 0% Fee Savings Box */}
                <div className="mt-6 rounded-2xl bg-lavender/70 p-4 border border-lavender text-left">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-violet-ink">
                    <PiggyBank className="h-4 w-4 text-primary" />
                    Illustrative fee difference: {fmtINR(calculations.competitorFeeAnnual)} / year
                  </div>
                  <p className="mt-1 text-xs text-[#6B6584] leading-relaxed">
                    Illustrative comparison only: this assumes another platform charged 12% on
                    product sales and tips. QRslice charges{" "}
                    <strong className="text-violet-ink font-black">0% platform commission</strong>{" "}
                    on those sales; payment-gateway charges, taxes, and refunds can still apply.
                  </p>
                </div>

                <p className="mt-5 rounded-2xl bg-[#EEEAFE] p-3 text-[11px] leading-relaxed text-[#4B4566]">
                  Assumptions you control: {followers.toLocaleString("en-IN")} followers,{" "}
                  {engagement}% engagement, {sponsoredPosts} sponsored post(s),{" "}
                  {productSalesPerMonth} product sale(s) at {fmtINR(avgProductPrice)}, and{" "}
                  {monthlyTips} tip(s) averaging {fmtINR(avgTip)}. The per-post brand estimate is a
                  simple illustrative formula, not a market quote. Actual income can be zero.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const summary = `Illustrative creator income estimate: ${fmtINR(calculations.totalMonthly)}/month (brand deals ${fmtINR(calculations.monthlyBrandDeals)}, products ${fmtINR(calculations.monthlyProductRevenue)}, tips ${fmtINR(calculations.monthlyTipsRevenue)}). Assumptions: ${followers.toLocaleString("en-IN")} followers, ${engagement}% engagement, ${sponsoredPosts} sponsored post(s). Estimate only, not a guarantee.`;
                    if (await copyTextToClipboard(summary)) {
                      setCopiedSummary(true);
                      trackToolEvent("income-calculator", "copy");
                      toast.success("Estimate summary copied!");
                      setTimeout(() => setCopiedSummary(false), 2000);
                    } else toast.error("Copy failed. Copy the figures manually.");
                  }}
                  className="mt-4 w-full rounded-xl border-2 border-[#5738F5] bg-white py-3 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                >
                  {copiedSummary ? "Copied" : "Copy estimate summary"}
                </button>

                <div className="mt-6">
                  <Button
                    asChild
                    size="lg"
                    className="w-full rounded-xl bg-[#5738F5] py-7 text-sm font-extrabold text-white shadow-sm hover:bg-[#4328D9]"
                  >
                    <Link to="/sign-up">
                      Claim Your Free Profile
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <p className="mt-2 text-center text-[11px] text-[#6B6584]">
                    Free plan available • 0% platform commission on sales and tips
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <ToolGuide toolId="income-calculator" />
            <RelatedTools currentToolId="income-calculator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
