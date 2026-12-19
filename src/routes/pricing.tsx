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
      { name: "Custom background color", free: false, pro: true, biz: true },
      { name: "Images, videos & audio embeds", free: false, pro: true, biz: true },
      { name: "Remove QRslice branding", free: false, pro: true, biz: true },
      { name: "Custom domain with SSL", free: false, pro: false, biz: true },
    ],
  },
  {
    category: "Links & Blocks",
    features: [
      { name: "Up to 100 links & buttons", free: true, pro: true, biz: true },
      { name: "Text & header blocks", free: true, pro: true, biz: true },
      { name: "Social links & WhatsApp button", free: true, pro: true, biz: true },
      { name: "Price list block", free: false, pro: true, biz: true },
      { name: "Countdown timer block", free: false, pro: false, biz: true },
    ],
  },
  {
    category: "Monetization & Store",
    features: [
      { name: "0% platform fee", free: true, pro: true, biz: true },
      { name: "UPI support button", free: true, pro: true, biz: true },
      { name: "Digital products & downloads", free: false, pro: true, biz: true },
      { name: "Razorpay checkout verification", free: false, pro: true, biz: true },
    ],
  },
  {
    category: "Audience & QR Tools",
    features: [
      { name: "Standard 512px QR PNG download", free: true, pro: true, biz: true },
      { name: "High-res & custom color QR", free: false, pro: true, biz: true },
      { name: "Page views & basic clicks", free: true, pro: true, biz: true },
      { name: "Full analytics & CSV export", free: false, pro: true, biz: true },
      { name: "Email lead capture & CSV export", free: false, pro: true, biz: true },
      { name: "Dynamic short links & redirects", free: false, pro: false, biz: true },
    ],
  },
];

const PRICING_FAQ = [
  {
    q: "What does the Free plan include?",
    a: "Free includes 1 creator page, up to 100 links, 3 themes, UPI payment button, WhatsApp link, basic view counts, and a downloadable 512px PNG QR code.",
  },
  {
    q: "How do payouts and UPI payments work?",
    a: "Direct UPI tip buttons open your visitor's UPI app directly to your UPI ID. Digital store payments processed through Razorpay are verified server-side and follow the payout rules in your Store settings.",
  },
  {
    q: "What is your refund policy?",
    a: "Paid plan subscriptions can be cancelled anytime from your dashboard. See our Refund & Cancellation Policy for full eligibility details.",
  },
  {
    q: "Who owns my data?",
    a: "You own your profile content, email leads, and analytics data. You can export leads and analytics to CSV anytime or delete your account from Dashboard Settings.",
  },
  {
    q: "How does 0% platform fee work?",
    a: "QRslice does not take a percentage cut on your sales or tips. Standard payment gateway charges (~2%) still apply where a payment gateway is used.",
  },
  {
    q: "Can I connect my own custom domain?",
    a: "Yes. Custom domains are included on the Business plan.",
  },
];

function PricingPage() {
  const [annual, setAnnual] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"pro" | "business">("pro");

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      {/* Hero Header */}
      <main id="main-content" tabIndex={-1}>
        <section className="relative overflow-hidden border-b border-border/70 bg-grid-architectural pt-16 pb-12 md:pt-24 md:pb-16 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-lavender bg-pale px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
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
            <div className="mt-10 inline-flex items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-xs">
              <button
                type="button"
                aria-pressed={!annual}
                onClick={() => setAnnual(false)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  !annual
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Monthly billing
              </button>
              <button
                type="button"
                aria-pressed={annual}
                onClick={() => setAnnual(true)}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                  annual
                    ? "bg-primary text-primary-foreground shadow-xs"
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

        {/* Pricing Cards */}
        <section className="pt-12 pb-16 md:pb-24">
          <div className="container-app">
            <div className="rounded-[32px] bg-violet-ink p-4 sm:p-10 lg:p-12 shadow-xl">
              <div className="grid gap-6 lg:grid-cols-3 items-stretch max-w-6xl mx-auto">
                {PLANS.map((plan) => {
                  const isBusiness = plan.id === "business";
                  const isPro = plan.id === "pro";
                  const isFree = plan.id === "free";

                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col justify-between rounded-3xl bg-white p-7 sm:p-8 text-ink shadow-md transition-all duration-200 hover:-translate-y-1 ${
                        isPro ? "ring-2 ring-primary shadow-xl" : "border border-border"
                      }`}
                    >
                      {/* Top Most Popular Badge */}
                      {isPro && (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm whitespace-nowrap">
                          MOST POPULAR
                        </div>
                      )}

                      <div>
                        {/* Header */}
                        <div className="text-center pb-6 border-b border-border">
                          <span
                            className={`text-xs font-extrabold uppercase tracking-widest ${
                              isBusiness
                                ? "text-violet-ink"
                                : isPro
                                  ? "text-primary"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {plan.badgeTitle}
                          </span>

                          <div className="mt-3 flex items-center justify-center gap-1.5">
                            <span className="text-3xl font-extrabold text-violet-ink tabular-nums">
                              {isFree
                                ? "₹0"
                                : annual
                                  ? `₹${plan.annualPrice.toLocaleString("en-IN")}/yr`
                                  : `₹${plan.monthlyPrice}/mo`}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-muted-foreground font-medium">
                            {isFree
                              ? "Free forever"
                              : annual
                                ? `Save 20% vs ₹${plan.monthlyPrice}/mo monthly`
                                : `Or ₹${plan.annualPrice.toLocaleString("en-IN")}/yr (save 20%)`}
                          </p>
                        </div>

                        {/* Features List */}
                        <div className="py-6">
                          <ul className="space-y-3 text-xs leading-relaxed text-ink">
                            {plan.features.map((feature) => (
                              <li key={feature} className="flex items-start gap-2.5">
                                <Check className="h-4 w-4 flex-none text-success mt-0.5 stroke-[2.5]" />
                                <span className="font-medium text-foreground">{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* CTA Button */}
                      <div className="pt-4 border-t border-border mt-auto">
                        {isFree ? (
                          <Button
                            asChild
                            variant="outline"
                            className="w-full rounded-xl py-6 font-bold border-border text-violet-ink hover:bg-pale transition-all"
                          >
                            <Link to="/sign-up">Start Free</Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            className={`w-full rounded-xl py-6 font-bold text-white shadow-xs transition-all active:scale-[0.99] ${
                              isPro
                                ? "bg-primary hover:bg-primary-deep"
                                : "bg-violet-ink hover:bg-violet-ink/90"
                            }`}
                            onClick={() => {
                              setSelectedPlan(plan.id as "pro" | "business");
                              setCheckoutOpen(true);
                            }}
                          >
                            {isPro ? "Choose Pro" : "Choose Business"}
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
                    We operate a 100% non-custodial architecture. All tips, digital downloads, and
                    client payments transfer{" "}
                    <strong>
                      directly and instantly into your own personal or business bank account
                    </strong>
                    . No platform wallets, no intermediary escrow, and zero payout delays.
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
                Detailed breakdown of features included across Free, Pro, and Business tiers.
              </p>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-pale border-b border-border">
                  <tr>
                    <th className="p-5 font-bold text-foreground">Feature</th>
                    <th className="p-5 font-bold text-center text-foreground">Free (₹0)</th>
                    <th className="p-5 font-bold text-center text-primary">Pro (₹149/mo)</th>
                    <th className="p-5 font-bold text-center text-[#17142B]">Business (₹299/mo)</th>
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
      </main>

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
