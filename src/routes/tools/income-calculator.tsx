import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Calculator,
  IndianRupee,
  Sparkles,
  TrendingUp,
  Percent,
  CheckCircle,
  ArrowRight,
  ShieldAlert,
  PiggyBank,
} from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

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
  { name: "Instagram", icon: "📸", baseRate: 1.2 },
  { name: "YouTube", icon: "🎥", baseRate: 1.6 },
  { name: "X / Twitter", icon: "🐦", baseRate: 1.0 },
  { name: "LinkedIn", icon: "💼", baseRate: 1.5 },
];

function fmtINR(val: number): string {
  return "₹" + Math.round(val).toLocaleString("en-IN");
}

function IncomeCalculatorTool() {
  const [followers, setFollowers] = useState<number>(50000);
  const [platform, setPlatform] = useState<string>("Instagram");
  const [niche, setNiche] = useState<string>("Tech & Software");
  const [engagement, setEngagement] = useState<number>(3.5);
  const [sponsoredPosts, setSponsoredPosts] = useState<number>(2);
  const [productSalesPerMonth, setProductSalesPerMonth] = useState<number>(30);
  const [avgProductPrice, setAvgProductPrice] = useState<number>(499);
  const [monthlyTips, setMonthlyTips] = useState<number>(20);

  const calculations = useMemo(() => {
    const selectedNiche = NICHES.find((n) => n.name === niche)?.multiplier ?? 1.0;
    const selectedPlatform = PLATFORMS.find((p) => p.name === platform)?.baseRate ?? 1.0;

    // Sponsorship estimation:
    const ratePerPost = Math.max(
      1500,
      followers * (engagement / 100) * 8 * selectedNiche * selectedPlatform,
    );
    const monthlyBrandDeals = ratePerPost * sponsoredPosts;

    // Digital Products:
    const monthlyProductRevenue = productSalesPerMonth * avgProductPrice;

    // Tips:
    const monthlyTipsRevenue = monthlyTips * 150; // avg tip ₹150

    const totalMonthly = monthlyBrandDeals + monthlyProductRevenue + monthlyTipsRevenue;
    const totalAnnual = totalMonthly * 12;

    // Competitor fee comparison (typical competitor charges 12% platform fee on digital sales and tips):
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
  ]);

  return (
    <div className="min-h-screen bg-background">
      <ToolJsonLd toolId="income-calculator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Free Creator Earnings Calculator
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl">
              How much could you earn as an independent creator?
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Simulate your revenue across brand deals, digital product sales, and direct tips. See
              how much more you keep with 0% platform fees.
            </p>
          </div>
        </section>

        {/* Calculator Main Section */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-6xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Input Controls (7 cols) */}
              <div className="lg:col-span-7 min-w-0 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm space-y-7">
                {/* Follower slider */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Follower Count
                    </span>
                    <span className="text-lg font-black text-violet-ink">
                      {followers.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Follower Count"
                      value={[followers]}
                      min={1000}
                      max={1000000}
                      step={1000}
                      onValueChange={(val) => setFollowers(val[0] ?? 1000)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground font-medium">
                      <span>1k</span>
                      <span>100k</span>
                      <span>500k</span>
                      <span>1M+</span>
                    </div>
                  </div>
                </div>

                {/* Platform Selector */}
                <div className="border-t border-border pt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Primary Platform
                  </span>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setPlatform(p.name)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-3 text-xs font-bold transition ${
                          platform === p.name
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                            : "border-border bg-pale/40 text-foreground hover:bg-pale"
                        }`}
                      >
                        <span>{p.icon}</span>
                        <span>{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Niche Selector */}
                <div className="border-t border-border pt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Content Category / Niche
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {NICHES.map((n) => (
                      <button
                        key={n.name}
                        type="button"
                        onClick={() => setNiche(n.name)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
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
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Average Engagement Rate
                    </span>
                    <span className="text-base font-black text-violet-ink">{engagement}%</span>
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Average Engagement Rate"
                      value={[engagement]}
                      min={1}
                      max={12}
                      step={0.1}
                      onValueChange={(val) => setEngagement(val[0] ?? 1)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
                      <span>1% (Standard)</span>
                      <span>4% (High)</span>
                      <span>12% (Viral)</span>
                    </div>
                  </div>
                </div>

                {/* Sponsored Deals Slider */}
                <div className="border-t border-border pt-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Sponsored Posts / Brand Deals per Month
                    </span>
                    <span className="text-base font-black text-violet-ink">
                      {sponsoredPosts} deals
                    </span>
                  </div>
                  <div className="mt-4">
                    <Slider
                      aria-label="Sponsored Posts or Brand Deals per Month"
                      value={[sponsoredPosts]}
                      min={0}
                      max={8}
                      step={1}
                      onValueChange={(val) => setSponsoredPosts(val[0] ?? 0)}
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground font-medium">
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
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Digital Product Sales / Month
                      </span>
                      <span className="text-base font-black text-violet-ink">
                        {productSalesPerMonth} units
                      </span>
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Digital Product Sales per Month"
                        value={[productSalesPerMonth]}
                        min={0}
                        max={300}
                        step={5}
                        onValueChange={(val) => setProductSalesPerMonth(val[0] ?? 0)}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Average Product Price
                      </span>
                      <span className="text-base font-black text-violet-ink">
                        {fmtINR(avgProductPrice)}
                      </span>
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Average Product Price"
                        value={[avgProductPrice]}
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
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                              avgProductPrice === p
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-pale/40 text-muted-foreground hover:bg-pale"
                            }`}
                          >
                            ₹{p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Monthly UPI Fan Tips
                      </span>
                      <span className="text-base font-black text-violet-ink">
                        {monthlyTips} tips
                      </span>
                    </div>
                    <div className="mt-3">
                      <Slider
                        aria-label="Monthly UPI Fan Tips"
                        value={[monthlyTips]}
                        min={0}
                        max={200}
                        step={5}
                        onValueChange={(val) => setMonthlyTips(val[0] ?? 0)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Results Card (5 cols) */}
              <div className="lg:col-span-5 min-w-0 flex flex-col rounded-3xl border-2 border-primary bg-card p-5 sm:p-6 md:p-8 shadow-xl shadow-primary/10">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <TrendingUp className="h-4 w-4" />
                  Estimated Revenue Potential
                </div>

                <div className="mt-4">
                  <span className="text-xs text-muted-foreground">Estimated Monthly Income</span>
                  <div className="mt-1 text-4xl font-black text-violet-ink sm:text-5xl">
                    {fmtINR(calculations.totalMonthly)}
                  </div>
                  <div className="text-xs font-semibold text-success mt-1">
                    ~ {fmtINR(calculations.totalAnnual)} / year projected
                  </div>
                </div>

                {/* Revenue Breakdown */}
                <div className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground">Brand Deals & Sponsors</span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyBrandDeals)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground">
                      Digital Products ({productSalesPerMonth} sales)
                    </span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyProductRevenue)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground">
                      Fan Tips via UPI ({monthlyTips} tips)
                    </span>
                    <span className="font-bold text-foreground">
                      {fmtINR(calculations.monthlyTipsRevenue)}
                    </span>
                  </div>
                </div>

                {/* 0% Fee Savings Box */}
                <div className="mt-6 rounded-2xl bg-lavender/70 p-4 border border-lavender text-left">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-violet-ink">
                    <PiggyBank className="h-4 w-4 text-primary" />
                    You save {fmtINR(calculations.competitorFeeAnnual)} / year with QRslice
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Traditional creator stores take 10% to 20% commission on your sales. QRslice
                    charges{" "}
                    <strong className="text-violet-ink font-black">0% platform commission</strong>.
                  </p>
                </div>

                <div className="mt-6">
                  <Button
                    asChild
                    size="lg"
                    className="w-full rounded-2xl py-6 font-semibold shadow-lg shadow-primary/20"
                  >
                    <Link to="/sign-up">
                      Claim Your Free Profile
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <p className="mt-2 text-center text-[11px] text-muted-foreground">
                    Free forever • 0% commission on all earnings
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Related Free Tools */}
        <section className="pb-16">
          <div className="container-app max-w-5xl">
            <RelatedTools currentToolId="income-calculator" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
