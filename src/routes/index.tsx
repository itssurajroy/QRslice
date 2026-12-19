import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  QrCode,
  IndianRupee,
  ShoppingBag,
  FileText,
  Check,
  ArrowRight,
  Sparkles,
  Smartphone,
  Calculator,
  Link as LinkIcon,
  TrendingUp,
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
import { PhoneFrame, type DeviceFrameVariant } from "@/components/landing/PhoneFrame";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { sampleBlocks, sampleProfile, sampleProducts } from "@/components/landing/sample";
import { PLANS } from "@/lib/plans";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import {
  LiveMiniQrDemo,
  LiveEarningsSimulator,
} from "@/components/landing/LandingInteractiveWidgets";
const TITLE = "QRslice — Link in Bio, Store & QR Codes for Creators";
const DESC =
  "Share your links, sell digital downloads, accept UPI support, and generate printable QR codes from one page with 0% platform fee.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const BENTO_FEATURES = [
  {
    icon: Smartphone,
    tag: "Link in Bio",
    title: "One page for your links and media",
    desc: "Add links, YouTube embeds, audio players, price lists, and contact buttons in a mobile-first layout with clean themes.",
    colSpan: "lg:col-span-2",
  },
  {
    icon: ShoppingBag,
    tag: "Digital Store",
    title: "Sell digital downloads in INR",
    desc: "List presets, PDFs, templates, and guides with Razorpay checkout verification and expiring download links.",
    colSpan: "lg:col-span-1",
  },
  {
    icon: IndianRupee,
    tag: "UPI Support",
    title: "Direct UPI tip button",
    desc: "Add a UPI payment block that opens Google Pay, PhonePe, or Paytm directly to your own UPI ID.",
    colSpan: "lg:col-span-1",
  },
  {
    icon: FileText,
    tag: "Media Kit",
    title: "Shareable creator media kit",
    desc: "Share your bio, social handles, profile stats, and rate card at a clean link when pitching brands.",
    colSpan: "lg:col-span-1",
  },
  {
    icon: QrCode,
    tag: "QR Codes",
    title: "Printable high-res QR codes",
    desc: "Download PNG or SVG QR codes for packaging, posters, business cards, and video outros.",
    colSpan: "lg:col-span-1",
  },
];

const THEME_OPTIONS = [
  { id: "violet", name: "Violet", bg: "bg-[#5738F5] text-white" },
  { id: "midnight", name: "Midnight", bg: "bg-[#0F172A] text-white" },
  { id: "mint", name: "Mint", bg: "bg-[#ECFDF5] text-[#065F46] border border-emerald-200" },
  { id: "sunset", name: "Sunset", bg: "bg-[#FFF7ED] text-[#9A3412] border border-orange-200" },
  { id: "mono", name: "Mono", bg: "bg-[#171717] text-white" },
];

const LANDING_TOOLS = [
  {
    icon: QrCode,
    name: "QR Code Generator",
    tagline: "Branded PNG & SVG codes",
    desc: "Create custom-colored QR codes for websites, packaging, posters, and video outros.",
    href: "/tools/custom-qr-generator",
    badge: "Popular",
  },
  {
    icon: LinkIcon,
    name: "UTM Campaign Builder",
    tagline: "Tagged campaign URLs",
    desc: "Add and validate Google Analytics UTM parameters with instant QR preview.",
    href: "/tools/utm-builder",
    badge: "Marketing",
  },
  {
    icon: Sparkles,
    name: "Bio & Caption Generator",
    tagline: "Social profile copy",
    desc: "Draft bios for Instagram, YouTube, X, and LinkedIn with character counters.",
    href: "/tools/bio-generator",
    badge: "Copy",
  },
  {
    icon: Calculator,
    name: "Income Calculator",
    tagline: "Model creator earnings",
    desc: "Estimate monthly and annual revenue from digital items, sponsorships, and tips.",
    href: "/tools/income-calculator",
    badge: "Earnings",
  },
  {
    icon: FileText,
    name: "Invoice Generator",
    tagline: "Print-ready PDF invoices",
    desc: "Create line-item sponsorship invoices with tax math and browser PDF export.",
    href: "/tools/invoice-generator",
    badge: "Billing",
  },
  {
    icon: TrendingUp,
    name: "Rate Calculator",
    tagline: "Benchmark brand deals",
    desc: "Estimate sponsorship rates across reels, videos, and stories from your metrics.",
    href: "/tools/rate-calculator",
    badge: "Pricing",
  },
];

function Landing() {
  const navigate = useNavigate();
  const [claimInput, setClaimInput] = useState("");
  const [selectedTheme, setSelectedTheme] = useState("violet");
  const [activePreviewTab, setActivePreviewTab] = useState<"bio" | "store" | "tips">("bio");
  const [deviceVariant, setDeviceVariant] = useState<DeviceFrameVariant>("iphone");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedCheckoutPlan, setSelectedCheckoutPlan] = useState<"pro" | "business">("pro");

  const sanitizedClaim = claimInput
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  const claimHint = !claimInput.trim()
    ? "Letters, numbers, and underscores only (3–30 characters)."
    : sanitizedClaim.length < 3
      ? "Enter at least 3 characters."
      : sanitizedClaim.length > 30
        ? "Maximum 30 characters."
        : `Ready to claim qrslice.com/${sanitizedClaim}`;

  const simulatorBlocks =
    activePreviewTab === "store"
      ? [
          {
            id: "s1",
            profile_id: "sample",
            type: "header",
            title: "Digital Downloads (Demo)",
            url: null,
            image_url: null,
            price_inr: null,
            product_id: null,
            data: {},
            position: 0,
            active: true,
            created_at: new Date().toISOString(),
          },
          {
            id: "s2",
            profile_id: "sample",
            type: "product",
            title: "Sample Preset Pack (Demo)",
            url: "https://example.com",
            image_url: null,
            price_inr: 499,
            product_id: "prod-1",
            data: {},
            position: 1,
            active: true,
            created_at: new Date().toISOString(),
          },
          {
            id: "s3",
            profile_id: "sample",
            type: "product",
            title: "Sample PDF Guide (Demo)",
            url: "https://example.com",
            image_url: null,
            price_inr: 299,
            product_id: "prod-2",
            data: {},
            position: 2,
            active: true,
            created_at: new Date().toISOString(),
          },
        ]
      : activePreviewTab === "tips"
        ? [
            {
              id: "t1",
              profile_id: "sample",
              type: "header",
              title: "Support Options (Demo)",
              url: null,
              image_url: null,
              price_inr: null,
              product_id: null,
              data: {},
              position: 0,
              active: true,
              created_at: new Date().toISOString(),
            },
            {
              id: "t2",
              profile_id: "sample",
              type: "upi",
              title: "UPI Tip Button",
              url: null,
              image_url: null,
              price_inr: null,
              product_id: null,
              data: {},
              position: 1,
              active: true,
              created_at: new Date().toISOString(),
            },
            {
              id: "t3",
              profile_id: "sample",
              type: "link",
              title: "Example External Link",
              url: "https://example.com",
              image_url: null,
              price_inr: null,
              product_id: null,
              data: {},
              position: 2,
              active: true,
              created_at: new Date().toISOString(),
            },
          ]
        : sampleBlocks;

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/70 bg-grid-architectural pt-12 pb-16 md:pt-20 md:pb-20">
          <div className="container-app grid items-center gap-12 lg:grid-cols-12">
            {/* Left Hero Content (7 cols) */}
            <div className="lg:col-span-7 min-w-0 flex flex-col items-center text-center lg:items-start lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-lavender bg-pale px-4 py-1.5 text-xs font-bold text-[#17142B]">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Built for Indian creators • INR &amp; UPI ready
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#17142B] sm:text-5xl md:text-6xl lg:text-[3.75rem] lg:leading-[1.08]">
                Everything you share, in <span className="text-primary">one dynamic link</span>.
              </h1>

              <p className="mt-5 max-w-xl text-base text-[#52525B] md:text-lg leading-relaxed">
                Build a clean link-in-bio page, sell digital downloads, accept direct UPI support,
                and download printable QR codes — with 0% platform fee.
              </p>

              {/* Interactive Claim Username Form */}
              <div className="mt-8 w-full max-w-md">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!sanitizedClaim || sanitizedClaim.length < 3) {
                      toast.error("Please enter a username (at least 3 characters).");
                      return;
                    }
                    try {
                      sessionStorage.setItem("preferred_username", sanitizedClaim);
                    } catch {
                      // ignore storage access errors
                    }
                    void navigate({ to: "/sign-up" });
                  }}
                  className="flex items-center rounded-2xl border-2 border-lavender bg-card p-1.5 shadow-sm transition-all focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15"
                >
                  <span className="pl-2.5 sm:pl-3.5 text-xs sm:text-sm font-bold text-[#52525B] select-none shrink-0">
                    qrslice.com/
                  </span>
                  <input
                    type="text"
                    aria-label="Claim your QRslice username"
                    aria-describedby="hero-claim-hint"
                    placeholder="yourname"
                    value={claimInput}
                    onChange={(e) => setClaimInput(e.target.value.toLowerCase())}
                    className="min-w-0 flex-1 bg-transparent px-1.5 sm:px-2 py-2 text-sm font-bold text-[#17142B] placeholder:text-zinc-500 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    className="rounded-xl px-4 sm:px-5 text-sm font-bold bg-primary hover:bg-primary-deep text-primary-foreground shrink-0"
                  >
                    Claim Link
                  </Button>
                </form>
                <p
                  id="hero-claim-hint"
                  className={`mt-2.5 text-xs font-medium pl-2 ${
                    sanitizedClaim.length >= 3 && sanitizedClaim.length <= 30
                      ? "text-emerald-700"
                      : "text-[#52525B]"
                  }`}
                >
                  {claimHint}
                </p>
              </div>

              {/* Trust Highlights (high contrast) */}
              <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-5 text-sm text-[#17142B] font-semibold">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-primary" />
                  Free plan forever
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-primary" />
                  Direct UPI buttons
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-primary" />
                  Printable QR codes
                </span>
              </div>
            </div>

            {/* Right Interactive Phone Simulator (5 cols) */}
            <div className="lg:col-span-5 min-w-0 flex flex-col items-center">
              <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
                <div
                  role="tablist"
                  aria-label="Preview mode"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-xs"
                >
                  {(
                    [
                      { id: "bio", label: "Link in Bio" },
                      { id: "store", label: "Store" },
                      { id: "tips", label: "UPI Tips" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activePreviewTab === tab.id}
                      onClick={() => setActivePreviewTab(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                        activePreviewTab === tab.id
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-[#52525B] hover:text-[#17142B]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Device Variant Switcher */}
                <div
                  role="group"
                  aria-label="Phone frame style"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 text-xs font-semibold text-[#52525B] shadow-xs"
                >
                  {(
                    [
                      { id: "iphone", label: "iPhone" },
                      { id: "android", label: "Android" },
                      { id: "minimal", label: "Minimal" },
                    ] as const
                  ).map((frame) => (
                    <button
                      key={frame.id}
                      type="button"
                      aria-label={`Switch preview frame to ${frame.label}`}
                      aria-pressed={deviceVariant === frame.id}
                      onClick={() => setDeviceVariant(frame.id)}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        deviceVariant === frame.id
                          ? "bg-lavender text-[#17142B] font-bold"
                          : "hover:text-[#17142B]"
                      }`}
                    >
                      {frame.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <PhoneFrame variant={deviceVariant}>
                  <PublicPageView
                    profile={sampleProfile(selectedTheme)}
                    blocks={simulatorBlocks}
                    products={sampleProducts}
                    preview
                  />
                </PhoneFrame>
              </div>

              <p className="mt-4 text-xs font-medium text-[#52525B]">
                Interactive demo preview — sample profile shown
              </p>
            </div>
          </div>
        </section>

        {/* Features Bento Grid (Clean Icon & Layout Cards — No AI Images) */}
        <section className="py-16 md:py-20">
          <div className="container-app">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Platform Features
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                Tools to share, sell, and stay reachable
              </h2>
              <p className="mt-3 text-base text-[#52525B]">
                Everything runs from one dashboard designed for mobile creators and small teams.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {BENTO_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    to="/features"
                    className={`group flex flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md ${item.colSpan}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary">
                          <Icon className="h-6 w-6" aria-hidden="true" />
                        </div>
                        <span className="rounded-full bg-pale px-3 py-1 text-xs font-bold text-[#17142B]">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="mt-5 text-xl font-bold text-[#17142B]">{item.title}</h3>
                      <p className="mt-2 text-base text-[#52525B] leading-relaxed">{item.desc}</p>
                    </div>

                    <div className="mt-6 flex items-center gap-1.5 text-sm font-bold text-primary group-hover:gap-2.5 transition-all">
                      <span>Learn more</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Live QR Playground Widget */}
        <section className="border-t border-border bg-pale/60 py-16 md:py-20">
          <div className="container-app">
            <LiveMiniQrDemo />
          </div>
        </section>

        {/* Theme Customizer Showcase */}
        <section className="border-t border-border bg-background py-16 md:py-20">
          <div className="container-app">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Themes
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                Distinct looks for your page
              </h2>
              <p className="mt-3 text-base text-[#52525B]">
                Preview themes live in the hero phone above, or compare styles below.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selectedTheme === t.id}
                    onClick={() => setSelectedTheme(t.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                      selectedTheme === t.id
                        ? "ring-2 ring-primary ring-offset-2 shadow-sm"
                        : "opacity-85 hover:opacity-100"
                    } ${t.bg}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory md:grid md:grid-cols-3 md:overflow-visible">
              {[
                { id: "violet", name: "Violet", plan: "Free" },
                { id: "midnight", name: "Midnight", plan: "Pro" },
                { id: "mint", name: "Mint", plan: "Pro" },
              ].map((theme) => (
                <div
                  key={theme.id}
                  className="min-w-[270px] snap-center overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="h-72 overflow-hidden rounded-2xl border border-border">
                    <div className="pointer-events-none origin-top-left scale-[0.6] [width:166%]">
                      <PublicPageView
                        profile={sampleProfile(theme.id)}
                        blocks={sampleBlocks.slice(0, 3)}
                        products={[]}
                        preview
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between px-2">
                    <span className="font-bold text-sm text-[#17142B]">{theme.name} (Demo)</span>
                    <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-bold text-[#17142B]">
                      {theme.plan}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-xs text-[#52525B] md:hidden">
              Swipe horizontally to compare themes →
            </p>
          </div>
        </section>

        {/* Live Earnings Estimator */}
        <section className="border-t border-border bg-pale/60 py-16 md:py-20">
          <div className="container-app">
            <LiveEarningsSimulator />
          </div>
        </section>

        {/* Free Creator Tools Suite Showcase (Clean Light Cards) */}
        <section className="border-t border-border bg-background py-16 md:py-20">
          <div className="container-app">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Free Browser Tools
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                Creator utilities with no sign-up required
              </h2>
              <p className="mt-3 text-base text-[#52525B]">
                Run these tools right in your browser to generate QR codes, tag links, or prepare
                brand invoices.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {LANDING_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    to={tool.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="rounded-full bg-pale px-2.5 py-0.5 text-xs font-bold text-[#17142B]">
                          {tool.badge}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#17142B] group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      <p className="mt-1 text-sm text-[#52525B] leading-relaxed">{tool.desc}</p>
                    </div>
                    <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-primary">
                      <span>Open tool</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Button asChild size="lg" variant="outline" className="rounded-full px-8 font-bold">
                <Link to="/tools">
                  Browse All Free Tools
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="border-t border-border bg-pale/50 py-16 md:py-20">
          <div className="container-app">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Pricing
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                Simple plans. Always 0% platform fee.
              </h2>
              <p className="mt-3 text-base text-[#52525B]">
                Start free and upgrade only when you need store, analytics, or custom domain tools.
              </p>
            </div>

            <div className="rounded-[28px] bg-[#17142B] p-4 sm:p-8 lg:p-10 shadow-lg max-w-6xl mx-auto">
              <div className="grid gap-6 lg:grid-cols-3 items-stretch">
                {PLANS.map((plan) => {
                  const isBusiness = plan.id === "business";
                  const isPro = plan.id === "pro";
                  const isFree = plan.id === "free";

                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col justify-between rounded-3xl bg-white p-7 text-[#17142B] shadow-sm ${
                        isPro ? "ring-2 ring-primary" : "border border-border"
                      }`}
                    >
                      {isPro && (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-white whitespace-nowrap">
                          Most Popular
                        </div>
                      )}

                      <div>
                        <div className="text-center pb-5 border-b border-border">
                          <span className="text-xs font-extrabold uppercase tracking-widest text-[#52525B]">
                            {plan.name}
                          </span>
                          <div className="mt-2.5 text-3xl font-extrabold text-[#17142B] tabular-nums">
                            {isFree ? "₹0" : `₹${plan.monthlyPrice}/mo`}
                          </div>
                          <p className="mt-1 text-xs text-[#52525B] font-medium">
                            {isFree
                              ? "Free forever"
                              : `Or ₹${plan.annualPrice.toLocaleString("en-IN")}/yr (save 20%)`}
                          </p>
                        </div>

                        <ul className="py-5 space-y-3 text-sm text-[#17142B]">
                          {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2.5">
                              <Check className="h-4 w-4 flex-none text-emerald-700 mt-0.5 stroke-[2.5]" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-4 border-t border-border mt-auto">
                        {isFree ? (
                          <Button
                            asChild
                            variant="outline"
                            className="w-full rounded-xl py-5 font-bold border-border text-[#17142B] hover:bg-pale"
                          >
                            <Link to="/sign-up">Start Free</Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            className={`w-full rounded-xl py-5 font-bold text-white ${
                              isPro
                                ? "bg-primary hover:bg-primary-deep"
                                : "bg-[#17142B] hover:bg-[#17142B]/90"
                            }`}
                            onClick={() => {
                              setSelectedCheckoutPlan(plan.id as "pro" | "business");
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

            <div className="mt-8 text-center">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                Compare all features &amp; annual billing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="border-t border-border bg-background py-16 md:py-20">
          <div className="container-app max-w-3xl">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-extrabold text-[#17142B] sm:text-3xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-base text-[#52525B]">
                Straight answers about plans, payouts, refunds, and your data.
              </p>
            </div>

            <Accordion
              type="single"
              collapsible
              className="rounded-2xl border border-border bg-card px-6"
            >
              {[
                {
                  q: "What does the Free plan include?",
                  a: "Free includes 1 creator page, up to 100 links, 3 themes, a UPI payment button, a WhatsApp button, basic view counts, and a 512px PNG QR download.",
                },
                {
                  q: "How do payouts and UPI payments work?",
                  a: "Direct UPI tip buttons open your visitor's UPI app straight to your UPI ID. Digital product orders paid via Razorpay are verified automatically on our server before download links are issued.",
                },
                {
                  q: "What does 0% platform fee mean?",
                  a: "QRslice does not take a percentage cut on your sales or tips. Standard payment gateway charges (~2%) still apply where a payment gateway is used.",
                },
                {
                  q: "What is your refund policy?",
                  a: "You can cancel paid subscriptions anytime from your dashboard. Check the Refund & Cancellation Policy linked in the footer for eligibility details.",
                },
                {
                  q: "What happens to my data if I leave?",
                  a: "You can export collected email leads and analytics to CSV from your dashboard anytime, and you can delete your account from Dashboard Settings.",
                },
              ].map((faq, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                  <AccordionTrigger className="text-left text-base font-semibold text-[#17142B] py-4 gap-4">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[#52525B] pb-4 leading-relaxed text-sm">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Bottom Conversion Banner */}
        <section className="bg-[#17142B] py-16 text-white">
          <div className="container-app flex flex-col items-center gap-5 text-center">
            <h2 className="text-3xl font-extrabold sm:text-4xl max-w-2xl">
              Claim your QRslice link
            </h2>
            <p className="max-w-xl text-base text-purple-100">
              Start on the Free plan and add your links, UPI button, and QR code in minutes.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-4">
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 font-bold bg-primary hover:bg-primary-deep text-white"
              >
                <Link to="/sign-up">
                  Get Started Free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full px-8 font-bold bg-transparent text-white border-white/30 hover:bg-white/10"
              >
                <Link to="/features">Explore Features</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={selectedCheckoutPlan}
      />

      <MarketingFooter />
    </div>
  );
}
