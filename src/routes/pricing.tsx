import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, Fragment } from "react";
import {
  Check,
  X as XIcon,
  Sparkles,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Zap,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PLANS } from "@/lib/plans";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing Plans — QRslice" },
      {
        name: "description",
        content:
          "Simple, transparent pricing for creators. Start free with 0% platform fee, or upgrade to Pro or Business for advanced monetization, analytics, and custom domains.",
      },
    ],
  }),
  component: PricingPage,
});

const COMPARISON_ROWS = [
  {
    category: "Design & Customization",
    features: [
      { name: "Pre-designed themes", free: true, pro: true, biz: true },
      { name: "Custom design & themes", free: true, pro: true, biz: true },
      { name: "Professional templates", free: false, pro: true, biz: true },
      { name: "Images, videos & audio embed", free: false, pro: true, biz: true },
      { name: "Custom HTML & scripts", free: false, pro: true, biz: true },
      { name: "Scheduled display of blocks", free: false, pro: true, biz: true },
      { name: "Remove QRslice branding", free: false, pro: true, biz: true },
      { name: "Custom domain with SSL", free: false, pro: false, biz: true },
    ],
  },
  {
    category: "Links & Blocks",
    features: [
      { name: "Unlimited links & buttons", free: true, pro: true, biz: true },
      { name: "Text & content blocks", free: true, pro: true, biz: true },
      { name: "Messaging apps & social links", free: true, pro: true, biz: true },
      { name: "Maps integration", free: true, pro: true, biz: true },
      { name: "Price lists block", free: false, pro: true, biz: true },
      { name: "Internal multiple pages", free: false, pro: false, biz: true },
      { name: "Countdown timer", free: false, pro: false, biz: true },
    ],
  },
  {
    category: "Monetization & Store",
    features: [
      { name: "0% Platform fee", free: true, pro: true, biz: true },
      { name: "UPI Direct Support Jar", free: true, pro: true, biz: true },
      { name: "Digital products & downloads", free: false, pro: true, biz: true },
      { name: "Accept payments & orders", free: false, pro: true, biz: true },
      { name: "Lead & payment notifications", free: false, pro: false, biz: true },
    ],
  },
  {
    category: "Audience & Growth",
    features: [
      { name: "QR code with PNG download", free: true, pro: true, biz: true },
      { name: "Page views statistics", free: true, pro: true, biz: true },
      { name: "Clicks analytics", free: false, pro: true, biz: true },
      { name: "Social Media pixel support", free: false, pro: true, biz: true },
      { name: "Capture leads with Application forms", free: false, pro: false, biz: true },
      { name: "CRM system", free: false, pro: false, biz: true },
      { name: "Automated emails & follow-ups", free: false, pro: false, biz: true },
      { name: "Marketing add-ons", free: false, pro: false, biz: true },
      { name: "Shared access for teams", free: true, pro: true, biz: true },
    ],
  },
];

const PRICING_FAQ = [
  {
    q: "Does QRslice store or hold any creator money?",
    a: "No, never. QRslice does not store, hold, or escrow any creator money. All fan tips, digital product earnings, and client payments go directly and immediately into your own personal or business bank account via your linked UPI ID or payment gateway. There are zero platform wallets, zero middleman escrows, and zero waiting periods.",
  },
  {
    q: "Is the Basic / Free plan really free forever?",
    a: "Yes. Permanently free with unlimited links, pre-designed themes, text blocks, QR codes, maps, and page views statistics with zero platform fees.",
  },
  {
    q: "How does 0% platform fee work?",
    a: "We never take a cut of your earnings. When a supporter pays you via UPI or buys your digital download, 100% of the payment goes directly to your bank account.",
  },
  {
    q: "Can I connect my own custom domain?",
    a: "Yes. Custom domains with automated SSL certificates are included with the Business plan.",
  },
  {
    q: "Can I upgrade or downgrade at any time?",
    a: "Yes, you can upgrade, downgrade, or switch billing cycles anytime with one click directly from your dashboard.",
  },
];

function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"pro" | "business">("pro");

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      {/* Hero Header */}
      <section className="relative overflow-hidden pt-16 pb-12 md:pt-24 md:pb-16 text-center">
        <div className="container-app max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Transparent Pricing • Zero Hidden Fees
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-violet-ink sm:text-5xl md:text-6xl">
            Simple, honest pricing. Always 0% commission.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground md:text-xl">
            0% platform fees on every plan. Only your payment gateway's ~2% applies. Monthly
            billing, pay by UPI, GST invoice included.
          </p>

          {/* Billing Switch */}
          <div className="mt-10 inline-flex items-center gap-3 rounded-full border border-border bg-card p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                !annual
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly billing
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                annual
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Annual billing
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                Save 20%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Pricing Cards (Matching the reference design exactly) */}
      <section className="pb-16 md:pb-24">
        <div className="container-app">
          <div className="rounded-[36px] bg-gradient-to-b from-[#091124] via-[#0B1633] to-[#080E1E] p-6 sm:p-10 lg:p-12 shadow-2xl border border-slate-800">
            <div className="grid gap-8 lg:grid-cols-3 items-stretch max-w-6xl mx-auto">
              {PLANS.map((plan) => {
                const isBusiness = plan.id === "business";
                const isPro = plan.id === "pro";
                const isFree = plan.id === "free";

                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col justify-between rounded-[26px] bg-white p-7 sm:p-8 text-slate-900 shadow-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl ${
                      isBusiness ? "ring-2 ring-[#FFC107]/40" : ""
                    }`}
                  >
                    {/* Top Most Popular Badge */}
                    {isBusiness && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#FFC107] px-4 py-1 text-[11px] font-black uppercase tracking-wider text-[#0F172A] shadow-md whitespace-nowrap">
                        MOST POPULAR
                      </div>
                    )}

                    <div>
                      {/* Header */}
                      <div className="text-center pb-6 border-b border-slate-100">
                        <span
                          className={`text-sm font-black uppercase tracking-widest ${
                            isBusiness
                              ? "text-[#FF6559]"
                              : isPro
                                ? "text-[#9368E9]"
                                : "text-[#7B8B9E]"
                          }`}
                        >
                          {plan.badgeTitle}
                        </span>

                        <div className="mt-3 flex items-center justify-center gap-1.5">
                          <span className="text-3xl font-extrabold text-[#0F172A]">
                            {isFree ? "Free (₹0)" : `₹${plan.monthlyPrice}/mo`}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-400 font-medium">
                          {isFree
                            ? "Permanently free"
                            : annual
                              ? `₹${plan.annualPrice.toLocaleString("en-IN")}.00 year`
                              : "Billed monthly"}
                        </p>
                      </div>

                      {/* Features List with green checkmarks */}
                      <div className="py-6">
                        <ul className="space-y-3 text-xs leading-relaxed text-[#334155]">
                          {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2.5">
                              <Check className="h-4 w-4 flex-none text-[#22C55E] mt-0.5 stroke-[2.5]" />
                              <span className="font-medium text-slate-700">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* CTA Button */}
                    <div className="pt-4 border-t border-slate-100 mt-auto">
                      {isFree ? (
                        <Button
                          asChild
                          className="w-full rounded-xl py-6 font-bold bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-md transition-all active:scale-[0.99]"
                        >
                          <Link to="/sign-up">Get started for free</Link>
                        </Button>
                      ) : (
                        <Button
                          className="w-full rounded-xl py-6 font-bold bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-md transition-all active:scale-[0.99]"
                          onClick={() => {
                            setSelectedPlan(plan.id as "pro" | "business");
                            setCheckoutOpen(true);
                          }}
                        >
                          Get started for free
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Non-Custodial Direct Payments Guarantee */}
      <section className="pb-16 -mt-6">
        <div className="container-app max-w-5xl">
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 flex-none mt-0.5">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-foreground">
                    QRslice Never Holds or Stores Your Money
                  </h3>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    Direct-to-Bank
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
                  We operate a 100% non-custodial architecture. All tips, digital downloads, and client payments transfer <strong>directly and instantly into your own personal or business bank account</strong>. No platform wallets, no intermediary escrow, and zero payout delays.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-stretch md:self-auto flex-none">
              <span className="w-full text-center text-xs font-bold text-emerald-700 bg-emerald-500/15 border border-emerald-500/20 px-4 py-2 rounded-xl whitespace-nowrap">
                ✓ 100% Direct to Your Account
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Comparison Matrix */}
      <section className="border-t border-border bg-pale/30 py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Feature Matrix
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Compare all plans &amp; capabilities
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Detailed breakdown of every feature included across Basic, Pro, and Business tiers.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-pale border-b border-border">
                <tr>
                  <th className="p-5 font-bold text-foreground">Feature</th>
                  <th className="p-5 font-bold text-center text-foreground">Basic (Free)</th>
                  <th className="p-5 font-bold text-center text-violet-600">Pro (₹149/mo)</th>
                  <th className="p-5 font-bold text-center text-rose-600">Business (₹299/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {COMPARISON_ROWS.map((category) => (
                  <Fragment key={category.category}>
                    <tr className="bg-pale/60 font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      <td colSpan={4} className="p-3.5 pl-5">
                        {category.category}
                      </td>
                    </tr>
                    {category.features.map((row) => (
                      <tr key={row.name} className="hover:bg-pale/30 transition-colors">
                        <td className="p-4 pl-5 font-medium text-foreground">{row.name}</td>
                        <td className="p-4 text-center">
                          {row.free ? (
                            <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <XIcon className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                          )}
                        </td>
                        <td className="p-4 text-center">
                          {row.pro ? (
                            <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <XIcon className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                          )}
                        </td>
                        <td className="p-4 text-center">
                          {row.biz ? (
                            <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <XIcon className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20">
        <div className="container-app max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-violet-ink sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything you need to know about pricing, plans, and features.
            </p>
          </div>

          <Accordion
            type="single"
            collapsible
            className="rounded-2xl border border-border bg-card px-6"
          >
            {PRICING_FAQ.map((faq, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left font-semibold text-foreground py-4">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4 leading-relaxed text-sm">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Bottom Conversion Banner */}
      <section className="bg-violet-ink py-20 text-primary-foreground">
        <div className="container-app flex flex-col items-center gap-6 text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl text-primary-foreground max-w-2xl">
            Start with QRslice in 60 seconds
          </h2>
          <p className="max-w-xl text-base text-primary-foreground/80">
            Share, sell, and grow with 0% platform fee and keep 100% of your earnings.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4">
            <Button asChild size="lg" variant="ink" className="rounded-full px-8 font-bold">
              <Link to="/sign-up">
                Get started for free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <MarketingFooter />

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={selectedPlan}
        initialCycle={annual ? "annual" : "monthly"}
      />
    </div>
  );
}
