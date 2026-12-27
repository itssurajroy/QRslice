import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, Fragment } from "react";
import {
  detectCurrencyClient,
  formatPlanAmount,
  saveCurrencyOverride,
  type PricingCurrency,
} from "@/lib/geo-pricing";
import { Check, X as XIcon } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PLANS } from "@/lib/plans";
import { useSiteSettings } from "@/components/site/useSiteSettings";
import { openAuthModal } from "@/components/auth/AuthModal";
import { FREE_THEMES, THEME_DEFS } from "@/lib/themes";
import {
  FREE_ITEMS_PER_PAGE,
  FREE_PAGES_PER_TYPE,
  HOSTED_TYPES,
  scanAllowance,
} from "@/lib/hosted";
import { dynamicQrLimit } from "@/lib/qr-assignments";
import { TOOL_COUNT } from "@/lib/tools-catalog";
import { breadcrumbJsonLd, buildPageHead, faqJsonLd } from "@/lib/seo";
import { HostedArtShowcase } from "@/components/illustrations/HostedArt";

export const Route = createFileRoute("/pricing")({
  head: () =>
    buildPageHead({
      title: "Pricing — Free, Pro ₹149 & Business ₹299 | QRslice",
      description:
        "Free ₹0, Pro ₹149/month, Business ₹299/month. Start free with 0% platform fee on UPI tips, or upgrade for analytics, media kit, and custom domains.",
      path: "/pricing",
      jsonLd: [
        // Prices mirror PLAN_PRICING in src/lib/plans.ts. No ratings or
        // review counts: there is no verified review data to publish.
        {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "QRslice",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: "https://www.qrslice.com/pricing",
          offers: [
            { "@type": "Offer", name: "Free", price: "0", priceCurrency: "INR" },
            { "@type": "Offer", name: "Pro monthly", price: "149", priceCurrency: "INR" },
            { "@type": "Offer", name: "Pro annual", price: "1430", priceCurrency: "INR" },
            { "@type": "Offer", name: "Business monthly", price: "299", priceCurrency: "INR" },
            { "@type": "Offer", name: "Business annual", price: "2870", priceCurrency: "INR" },
            { "@type": "Offer", name: "Free (USD)", price: "0", priceCurrency: "USD" },
            { "@type": "Offer", name: "Pro monthly (USD)", price: "7", priceCurrency: "USD" },
            { "@type": "Offer", name: "Pro annual (USD)", price: "67", priceCurrency: "USD" },
            { "@type": "Offer", name: "Business monthly (USD)", price: "15", priceCurrency: "USD" },
            { "@type": "Offer", name: "Business annual (USD)", price: "144", priceCurrency: "USD" },
          ],
        },
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ]),
        faqJsonLd([
          {
            q: "How much does QRslice cost?",
            a: "QRslice has a Free plan (₹0 forever), Pro at ₹149/month (₹1,430/year), and Business at ₹299/month (₹2,870/year).",
          },
          {
            q: "Does QRslice charge a fee on UPI payments?",
            a: "No. QRslice charges 0% platform fee on direct UPI tips and payments. Money goes directly to your UPI ID.",
          },
          {
            q: "Are paid plans ad-free?",
            a: "Yes. Pro and Business plans are completely ad-free and remove watermarks on 1024px QR downloads.",
          },
        ]),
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
    category: "Support & Payments",
    features: [
      { name: "0% platform fee", free: true, pro: true, biz: true },
      { name: "UPI support button", free: true, pro: true, biz: true },
      { name: "Media kit & brand rates", free: false, pro: true, biz: true },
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
      {
        name: `Hosted pages (${HOSTED_TYPES.length} types: menu, pay, WiFi...)`,
        free: true,
        pro: true,
        biz: true,
      },
      {
        name: `Unlimited hosted pages & items (Free: ${FREE_PAGES_PER_TYPE}/type, ${FREE_ITEMS_PER_PAGE} items)`,
        free: false,
        pro: true,
        biz: true,
      },
      {
        name: `Menu-photo OCR scans (Free ${scanAllowance("free")}, paid ${scanAllowance("pro")})`,
        free: true,
        pro: true,
        biz: true,
      },
      {
        name: `Claimed printed QR codes (Free ${dynamicQrLimit("free")}, Pro ${dynamicQrLimit("pro")}, Business ${dynamicQrLimit("business")})`,
        free: true,
        pro: true,
        biz: true,
      },
      { name: "300 DPI standee exports", free: false, pro: true, biz: true },
      { name: `${TOOL_COUNT} free QR tools`, free: true, pro: true, biz: true },
    ],
  },
];

const PRICING_FAQ = [
  {
    q: "What does the Free plan include?",
    a: `Free includes 1 creator page, up to 100 links, ${FREE_THEMES.length} themes, UPI payment button, WhatsApp link, basic view counts, and a downloadable 512px PNG QR code.`,
  },
  {
    q: "How do UPI payments work?",
    a: "Direct UPI tip buttons open your visitor's UPI app directly to your UPI ID. QRslice never holds the money, so there is no payout step to wait for.",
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
    a: "QRslice does not take a percentage cut on your UPI tips. Tips go directly from your visitor's UPI app to your UPI ID.",
  },
  {
    q: "Can I connect my own custom domain?",
    a: "Yes. Custom domains are included on the Business plan.",
  },
  {
    q: "Are hosted pages and the free tools included on Free?",
    a: `Yes. Free includes hosted pages such as menu, services, and pay (${FREE_PAGES_PER_TYPE} page per type, up to ${FREE_ITEMS_PER_PAGE} items each) and all ${TOOL_COUNT} free QR tools. Pro and Business make hosted pages and items unlimited.`,
  },
  {
    q: "How many printed QR codes can I manage?",
    a: `Claimed dynamic printed codes: Free ${dynamicQrLimit("free")}, Pro ${dynamicQrLimit("pro")}, Business ${dynamicQrLimit("business")}. Each code can be re-pointed after printing and keeps its own scan counts.`,
  },
  {
    q: "What happens when I cancel or downgrade?",
    a: "Cancellation stops renewal and paid features stay active until the end of the current billing period. Your account then returns to Free; your page, links, and basic QR keep working. Export leads, analytics, or receipts to CSV before the period ends if you need them.",
  },
  {
    q: "How do I pay for Pro or Business?",
    a: "Subscriptions are priced in rupees and paid by UPI, monthly or annually. Annual billing saves 20%: Pro ₹1,430/year and Business ₹2,870/year. UPI tips from supporters are separate and always carry 0% platform fee.",
  },
];

function PricingPage() {
  const [annual, setAnnual] = useState(false);
  // Start with INR for deterministic SSR hydration, then switch automatically
  // on the client based on saved override or timezone/locale (IN -> INR, else USD).
  const [currency, setCurrency] = useState<PricingCurrency>("INR");
  useEffect(() => {
    setCurrency(detectCurrencyClient());
  }, []);
  const handleCurrencyChange = (next: PricingCurrency) => {
    setCurrency(next);
    saveCurrencyOverride(next);
  };
  // Display prices/features are admin-managed (Admin > Integrations & Site
  // > Plans & Features); defaults match the built-in PLANS exactly.
  const { plans: planSettings } = useSiteSettings();
  const displayPlans = PLANS.map((plan) => {
    const display = planSettings.plans[plan.id];
    return {
      ...plan,
      name: display.name,
      monthlyPrice: display.monthlyInr,
      annualPrice: display.annualInr,
      features: display.features.length ? display.features : plan.features,
    };
  });

  return (
    <div className="min-h-screen bg-white text-[#17142B] antialiased selection:bg-[#F4F1FF] selection:text-[#4328D9] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <MarketingNav />

      {/* Hero Header */}
      <main id="main-content" tabIndex={-1}>
        <section className="border-b-2 border-[#17142B] bg-[#F4F1FF] pt-14 pb-24 md:pt-20 md:pb-28 text-center">
          <div className="container-app">
            <span className="qs-eyebrow mb-4">Transparent INR pricing</span>
            <h1 className="qs-display">Pricing</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed font-medium text-[#4B4763] md:text-lg">
              {currency === "USD"
                ? "Free $0 · Pro $7/mo ($67/yr) · Business $15/mo ($144/yr). 0% platform fee on UPI tips."
                : "Free ₹0 · Pro ₹149/mo · Business ₹299/mo. 0% platform fee on UPI tips on every plan."}
            </p>

            {/* Billing & Currency Switches */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex max-w-full flex-wrap justify-center items-center gap-2 rounded-xl border-2 border-[#17142B] bg-white p-1.5 shadow-[3px_3px_0_#17142B]">
                <button
                  type="button"
                  aria-pressed={!annual}
                  onClick={() => setAnnual(false)}
                  className={`min-h-11 rounded-lg px-4 py-2.5 text-[13px] font-extrabold whitespace-nowrap transition-colors sm:px-6 sm:text-sm ${
                    !annual
                      ? "bg-[#5738F5] text-white"
                      : "text-[#4B4763] hover:bg-[#F4F1FF] hover:text-[#4328D9]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={annual}
                  onClick={() => setAnnual(true)}
                  className={`flex min-h-11 items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-extrabold whitespace-nowrap transition-colors sm:px-6 sm:text-sm ${
                    annual
                      ? "bg-[#5738F5] text-white"
                      : "text-[#4B4763] hover:bg-[#F4F1FF] hover:text-[#4328D9]"
                  }`}
                >
                  Annual
                  <span className="rounded-full border border-current/20 bg-white/20 px-2 py-0.5 text-[11px] font-extrabold">
                    Save 20%
                  </span>
                </button>
              </div>
              <div
                role="group"
                aria-label="Currency selector"
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#17142B] bg-white p-1.5 shadow-[3px_3px_0_#17142B]"
              >
                {(["INR", "USD"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={currency === code}
                    onClick={() => handleCurrencyChange(code)}
                    className={`min-h-11 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors ${
                      currency === code
                        ? "bg-[#17142B] text-white"
                        : "text-[#4B4763] hover:bg-[#F4F1FF] hover:text-[#17142B]"
                    }`}
                  >
                    {code === "INR" ? "₹ INR" : "$ USD"}
                  </button>
                ))}
              </div>
            </div>
            {currency === "USD" && (
              <p className="mx-auto mt-3 max-w-xl text-xs font-medium text-[#4B4763]">
                Display pricing in USD. Checkout is currently processed in INR via Razorpay until
                international USD billing is enabled on the merchant account.
              </p>
            )}
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="bg-white pt-14 pb-16 md:pb-24">
          <div className="container-app">
            <div className="relative -mt-20 grid gap-6 md:-mt-24 lg:grid-cols-3 items-stretch">
              {displayPlans.map((plan) => {
                const isPro = plan.id === "pro";
                const isFree = plan.id === "free";

                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col justify-between rounded-2xl border-2 bg-white p-6 text-[#17142B] transition-transform duration-150 motion-safe:hover:-translate-y-1 ${
                      isPro
                        ? "border-[#17142B] shadow-[6px_6px_0_#5738F5]"
                        : "border-[#DDD3FF] shadow-[4px_4px_0_#E4DEFF]"
                    }`}
                  >
                    <div>
                      {/* Header */}
                      <div className="border-b border-border pb-6">
                        <h3 className="text-lg font-bold tracking-tight text-[#17142B]">
                          {plan.name}
                        </h3>

                        <div className="mt-3 flex items-baseline gap-1.5">
                          <span className="text-4xl sm:text-[2.6rem] font-bold tracking-tight text-[#17142B] tabular-nums">
                            {isFree
                              ? formatPlanAmount("free", currency, "monthly")
                              : annual
                                ? `${formatPlanAmount(plan.id, currency, "annual")}/yr`
                                : `${formatPlanAmount(plan.id, currency, "monthly")}/mo`}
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
                        <ul className="space-y-3.5 text-sm leading-relaxed text-[#17142B]">
                          {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2.5">
                              <Check
                                className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                                aria-hidden="true"
                              />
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
                          type="button"
                          variant="outline"
                          className="h-12 w-full rounded-lg text-base font-bold border border-[#E4DEFF] text-[#17142B] hover:bg-[#EEEAFE]"
                          onClick={() => openAuthModal("sign-up")}
                        >
                          Start Free
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          className={`h-12 w-full rounded-lg text-base font-bold text-white ${
                            isPro
                              ? "bg-[#5738F5] hover:bg-[#4328D9]"
                              : "bg-[#5738F5] hover:bg-[#4328D9]"
                          }`}
                          onClick={() => openAuthModal("sign-up")}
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
        </section>

        {/* Non-Custodial Direct Payments Guarantee */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "Tips never sit with QRslice",
                  desc: "UPI tips go straight to your UPI ID. There is no wallet and no payout step.",
                },
                {
                  title: "Cancel from your dashboard",
                  desc: "Paid plans can be cancelled anytime from Dashboard Settings. See the Refund Policy for eligibility.",
                },
                {
                  title: "Your data stays exportable",
                  desc: "Export email leads and analytics to CSV anytime, on the plans that collect them.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <h3 className="text-lg font-bold tracking-tight text-[#17142B]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Hosted page and standee examples */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <HostedArtShowcase
              title="What your plan puts on the counter"
              description="Every plan includes hosted pages such as menu, pay, and Wi-Fi. Pro and Business remove QRslice branding and add high-resolution exports so standees and table tents print sharp."
            />
          </div>
        </section>

        {/* Feature Comparison Matrix */}
        <section className="overflow-x-clip bg-white section-y">
          <div className="container-app min-w-0">
            <div className="mb-12 max-w-2xl">
              <h2 className="qs-h2">Compare plans</h2>
            </div>

            <p className="mb-3 text-xs font-bold text-[#4B4763] sm:hidden">
              Swipe sideways to compare all three plans
            </p>
            <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-2xl border-2 border-[#17142B] bg-white shadow-[4px_4px_0_#E4DEFF]">
              <table className="w-full min-w-[540px] text-left text-sm">
                <caption className="sr-only">
                  Feature comparison across Free, Pro, and Business plans
                </caption>
                <thead className="bg-[#5738F5] text-white">
                  <tr>
                    <th scope="col" className="p-5 font-bold text-white">
                      Feature
                    </th>
                    <th scope="col" className="p-5 font-bold text-center text-white">
                      Free (₹0)
                    </th>
                    <th scope="col" className="p-5 font-bold text-center text-[#DDD3FF]">
                      Pro (₹149/mo)
                    </th>
                    <th scope="col" className="p-5 font-bold text-center text-white">
                      Business (₹299/mo)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {COMPARISON_ROWS.map((category) => (
                    <Fragment key={category.category}>
                      <tr className="bg-[#F4F1FF] font-bold text-xs uppercase tracking-widest text-[#4328D9]">
                        <td colSpan={4} className="p-3.5 pl-5">
                          {category.category}
                        </td>
                      </tr>
                      {category.features.map((row) => (
                        <tr key={row.name} className="hover:bg-[#F7F5FF] transition-colors">
                          <td className="p-4 pl-5 font-medium text-foreground">{row.name}</td>
                          <td className="p-4 text-center">
                            {row.free ? (
                              <>
                                <Check
                                  className="h-4 w-4 text-primary mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Included</span>
                              </>
                            ) : (
                              <>
                                <XIcon
                                  className="h-4 w-4 text-[#4B4763]/60 mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Not included</span>
                              </>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {row.pro ? (
                              <>
                                <Check
                                  className="h-4 w-4 text-primary mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Included</span>
                              </>
                            ) : (
                              <>
                                <XIcon
                                  className="h-4 w-4 text-[#4B4763]/60 mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Not included</span>
                              </>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {row.biz ? (
                              <>
                                <Check
                                  className="h-4 w-4 text-primary mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Included</span>
                              </>
                            ) : (
                              <>
                                <XIcon
                                  className="h-4 w-4 text-[#4B4763]/60 mx-auto"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Not included</span>
                              </>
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

        {/* Which plan fits, and the numeric limits in plain words */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <div className="mb-12 max-w-3xl">
              <h2 className="qs-h2">Which plan fits you?</h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B4763]">
                Start on Free and upgrade for a specific reason, not out of fear of a paywall. The
                limits below are the actual numbers the product enforces, and the {TOOL_COUNT} free
                tools stay free on every plan.
              </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {[
                {
                  plan: "Free — ₹0",
                  who: "Getting started, or one shop counter",
                  desc: `One page with up to 100 links, ${FREE_THEMES.length} themes, UPI and WhatsApp buttons, hosted pages (${FREE_PAGES_PER_TYPE} per type, ${FREE_ITEMS_PER_PAGE} items each), ${scanAllowance("free")} menu-photo scans, and ${dynamicQrLimit("free")} claimed printed QR code. Enough to run a real page and a real counter.`,
                },
                {
                  plan: "Pro — ₹149/mo",
                  who: "Creators and growing businesses",
                  desc: `All ${THEME_DEFS.length} themes, full analytics with CSV export, email lead capture, media kit, branding removal, high-res QR and 300 DPI standee exports, unlimited hosted pages and items, ${scanAllowance("pro")} menu scans, and ${dynamicQrLimit("pro")} claimed printed codes.`,
                },
                {
                  plan: "Business — ₹299/mo",
                  who: "Brands and multi-location shops",
                  desc: `Everything in Pro, plus your own custom domain with SSL, up to 3 creator pages, dynamic short links and redirect rules, the countdown block, email support, and ${dynamicQrLimit("business")} claimed printed codes for every table and counter.`,
                },
              ].map((item) => (
                <article
                  key={item.plan}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <p className="text-sm font-bold text-[#4328D9]">{item.plan}</p>
                  <h3 className="mt-2 text-lg font-bold tracking-tight text-[#17142B]">
                    {item.who}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">{item.desc}</p>
                </article>
              ))}
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "Pay by UPI, in rupees",
                  desc: "Monthly or annual subscriptions are priced in INR and paid by UPI. Annual billing saves 20% against paying monthly — Pro ₹1,430/yr, Business ₹2,870/yr.",
                },
                {
                  title: "Downgrading does not delete your page",
                  desc: "Cancel from Dashboard > Settings > Billing and paid features run until the end of the period you paid for. After that the account returns to Free and your page, links, and basic QR keep working.",
                },
                {
                  title: "Tips are never part of the bill",
                  desc: "0% platform fee on UPI tips on every plan. Tips go straight to your UPI ID, so there is no commission, payout threshold, or wallet balance to chase.",
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <h3 className="text-base font-bold tracking-tight text-[#17142B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="bg-white section-y">
          <div className="container-app grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <h2 className="qs-h2">Questions</h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-[#4B4763]">
                Plans, UPI payments, refunds, and custom domains — the short answers.
              </p>
            </div>

            <Accordion
              type="single"
              collapsible
              className="rounded-xl border border-[#E4DEFF] bg-white px-6 shadow-card"
            >
              {PRICING_FAQ.map((faq, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger className="gap-4 py-4 text-left text-base font-semibold text-[#17142B]">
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
      </main>

      <MarketingFooter />
    </div>
  );
}
