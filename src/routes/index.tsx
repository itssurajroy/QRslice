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
  Copy,
  Calculator,
  Link as LinkIcon,
  TrendingUp,
  ShieldCheck,
  Zap,
  Star,
  CheckCircle2,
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
  PlatformComparisonMatrix,
  IntegrationsEcosystem,
} from "@/components/landing/LandingInteractiveWidgets";
const TITLE = "QRslice — The All-in-One Creator Platform";
const DESC =
  "Everything you are in one dynamic link. Sell digital products, receive instant UPI tips, track real-time analytics, and generate high-res QR codes with 0% platform commission.";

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
    tag: "Bio Link & Showcase",
    title: "Dynamic Link in Bio for Modern Creators",
    desc: "A lightning-fast mobile page for your videos, tracks, shop, and links with micro-spring animations and designer themes.",
    colSpan: "lg:col-span-2",
    image: "/images/features/dynamic-link-in-bio.jpg",
  },
  {
    icon: ShoppingBag,
    tag: "0% Commission Store",
    title: "Digital Storefront & Downloads",
    desc: "Sell presets, PDFs, templates, and courses directly to your audience. Keep 100% of your earnings with zero platform deductions.",
    colSpan: "lg:col-span-1",
    image: "/images/features/digital-storefront.jpg",
  },
  {
    icon: IndianRupee,
    tag: "Direct Support",
    title: "Instant UPI Fan Tip Jar",
    desc: "Collect fan appreciation directly into your bank account with zero fees via Google Pay, PhonePe, and Paytm.",
    colSpan: "lg:col-span-1",
    image: "/images/features/upi-fan-tip-jar.jpg",
  },
  {
    icon: FileText,
    tag: "Brand Deals",
    title: "Auto-Updating Media Kit",
    desc: "Pitch brands with a live link showcasing verified 30-day views, click-through rates, and your transparent rate card.",
    colSpan: "lg:col-span-1",
    image: "/images/features/auto-media-kit.jpg",
  },
  {
    icon: QrCode,
    tag: "Offline to Online",
    title: "High-Res QR Code Tech",
    desc: "Every profile gets a crisp, vector-ready QR code for packaging, posters, merch tags, and video outros.",
    colSpan: "lg:col-span-1",
    image: "/images/features/high-res-qr-tech.jpg",
  },
];

const STATS = [
  { value: "0%", label: "Platform Commission" },
  { value: "100%", label: "Direct to Your Account" },
  { value: "1", label: "Unified QR & Link Page" },
  { value: "< 300ms", label: "Global Edge Load Speed" },
];

const THEME_OPTIONS = [
  { id: "violet-ink", name: "Violet Ink", bg: "bg-[#2E1065] text-white" },
  { id: "violet", name: "Violet", bg: "bg-[#7C3AED] text-white" },
  { id: "lavender", name: "Lavender", bg: "bg-[#EDE9FE] text-[#2E1065]" },
  { id: "midnight", name: "Midnight", bg: "bg-[#1E1B4B] text-white" },
  { id: "mint", name: "Mint", bg: "bg-[#ECFDF5] text-[#065F46]" },
  { id: "sunset", name: "Sunset", bg: "bg-[#FFF7ED] text-[#C2410C]" },
];

const LANDING_TOOLS = [
  {
    icon: QrCode,
    name: "Custom QR Generator",
    tagline: "High-resolution branded QR codes",
    desc: "Generate HD vector PNG QR codes with custom colors and background presets for packaging, posters, and video outros.",
    href: "/tools/qr-generator",
    badge: "Popular",
    image: "/images/features/tool-custom-qr.jpg",
  },
  {
    icon: LinkIcon,
    name: "UTM Campaign Builder",
    tagline: "Campaign tracking & short links",
    desc: "Tag campaign URLs, validate parameters, simulate custom short links (qrslice.link), and generate instant QR previews.",
    href: "/tools/utm-builder",
    badge: "Marketing",
    image: "/images/features/tool-utm-builder.jpg",
  },
  {
    icon: Sparkles,
    name: "Bio & Caption Generator",
    tagline: "High-converting social copy",
    desc: "Tailor bios for Instagram, TikTok, YouTube, X, and LinkedIn with real-time character counters and live phone mockups.",
    href: "/tools/bio-generator",
    badge: "Social Copy",
    image: "/images/features/tool-bio-generator.jpg",
  },
  {
    icon: Calculator,
    name: "Income & Savings Calculator",
    tagline: "Simulate creator earnings",
    desc: "Model revenue from sponsorships, digital products, and fan tips, and calculate 0% platform fee savings.",
    href: "/tools/income-calculator",
    badge: "Earnings",
    image: "/images/features/tool-income-calculator.jpg",
  },
  {
    icon: FileText,
    name: "Creator Invoice Generator",
    tagline: "Brand deal invoices with PDF export",
    desc: "Create professional line-item invoices for sponsorships and UGC deals with live tax/discount math and vector print export.",
    href: "/tools/invoice-generator",
    badge: "Invoicing",
    image: "/images/features/tool-invoice-generator.jpg",
  },
  {
    icon: TrendingUp,
    name: "Media Kit Rate Calculator",
    tagline: "Calculate fair brand deal rates",
    desc: "Estimate sponsorship pricing across reels, dedicated YouTube videos, and stories based on follower metrics and engagement.",
    href: "/tools/rate-calculator",
    badge: "Sponsorships",
    image: "/images/features/tool-rate-calculator.jpg",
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

  const simulatorBlocks =
    activePreviewTab === "store"
      ? [
          {
            id: "s1",
            profile_id: "sample",
            type: "header",
            title: "Digital Downloads & Presets",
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
            title: "Cinematic Film LUTs",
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
            title: "Solo Creator Roadmap",
            url: "https://example.com",
            image_url: null,
            price_inr: 799,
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
              title: "Support the Studio",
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
              title: "Instant UPI Tip (Zero Platform Fee)",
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
              title: "Behind-the-scenes on Patreon",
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

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 md:pt-20 md:pb-24">
        {/* Glow backdrops */}
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[550px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(124,58,237,0.22),transparent)]" />

        <div className="container-app grid items-center gap-12 lg:grid-cols-12">
          {/* Left Hero Content (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center text-center lg:items-start lg:text-left">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              The All-in-One Creator Platform • 0% Platform Fee
            </div>

            {/* Headline */}
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-violet-ink sm:text-5xl md:text-6xl lg:text-[3.75rem] lg:leading-[1.1]">
              Everything you are, in one dynamic link.
            </h1>

            {/* Subhead */}
            <p className="mt-5 max-w-xl text-lg text-muted-foreground md:text-xl leading-relaxed">
              Share your best work, sell digital downloads, take instant UPI tips, and track live
              analytics — with 0% platform cuts.
            </p>

            {/* Interactive Claim Username Form */}
            <div className="mt-8 w-full max-w-md">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const u = claimInput
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, "");
                  if (!u) {
                    toast.error("Please enter a username to claim.");
                    return;
                  }
                  try {
                    sessionStorage.setItem("preferred_username", u);
                  } catch {
                    // ignore storage access errors
                  }
                  void navigate({ to: "/sign-up" });
                }}
                className="flex items-center rounded-2xl border-2 border-primary/30 bg-card p-1.5 shadow-lg shadow-primary/10 transition-all focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15"
              >
                <span className="pl-3.5 text-sm font-bold text-muted-foreground select-none">
                  qrslice.com/
                </span>
                <input
                  type="text"
                  placeholder="yourname"
                  value={claimInput}
                  onChange={(e) => setClaimInput(e.target.value.toLowerCase())}
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm font-bold text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                />
                <Button
                  type="submit"
                  className="rounded-xl px-5 font-bold shadow-sm shadow-primary/25"
                >
                  Claim My Link
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted-foreground pl-2">
                Free forever. Set up in 60 seconds. No credit card required.
              </p>
            </div>

            {/* Architecture Highlights */}
            <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-muted-foreground font-medium">
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Check className="h-4 w-4 text-primary" />
                Zero platform fees
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Check className="h-4 w-4 text-primary" />
                Direct UPI settlements
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Check className="h-4 w-4 text-primary" />
                High-resolution QR
              </span>
            </div>
          </div>

          {/* Right Interactive Phone Simulator (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {/* Controls Bar: Device Frame Switcher & Preview Tabs */}
            <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => setActivePreviewTab("bio")}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                    activePreviewTab === "bio"
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Link in Bio
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewTab("store")}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                    activePreviewTab === "store"
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Store
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewTab("tips")}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                    activePreviewTab === "tips"
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  UPI Tips
                </button>
              </div>

              {/* Device Variant Switcher */}
              <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-[11px] font-semibold text-muted-foreground shadow-sm">
                <span>Frame:</span>
                <button
                  type="button"
                  onClick={() => setDeviceVariant("iphone")}
                  className={`rounded px-1.5 py-0.5 transition-colors ${
                    deviceVariant === "iphone"
                      ? "bg-lavender text-violet-ink font-bold"
                      : "hover:text-foreground"
                  }`}
                >
                  iPhone
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceVariant("android")}
                  className={`rounded px-1.5 py-0.5 transition-colors ${
                    deviceVariant === "android"
                      ? "bg-lavender text-violet-ink font-bold"
                      : "hover:text-foreground"
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceVariant("minimal")}
                  className={`rounded px-1.5 py-0.5 transition-colors ${
                    deviceVariant === "minimal"
                      ? "bg-lavender text-violet-ink font-bold"
                      : "hover:text-foreground"
                  }`}
                >
                  Minimal
                </button>
              </div>
            </div>

            {/* Phone Mockup with Interactive Floating Badges */}
            <div className="relative transform transition-all duration-300 hover:scale-[1.01]">
              {/* Floating Achievement Badge 1 */}
              <div className="hidden sm:flex absolute -left-12 top-20 z-20 items-center gap-2.5 rounded-2xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur-md animate-bounce duration-1000">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div className="text-left text-xs">
                  <p className="font-bold text-foreground">₹500 Tip Received</p>
                  <p className="text-[10px] text-muted-foreground">Via PhonePe • 0% fee</p>
                </div>
              </div>

              {/* Floating Achievement Badge 2 */}
              <div className="hidden sm:flex absolute -right-12 bottom-28 z-20 items-center gap-2.5 rounded-2xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur-md">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-primary">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div className="text-left text-xs">
                  <p className="font-bold text-foreground">+2,400 Views</p>
                  <p className="text-[10px] text-muted-foreground">Today's Bio Traffic</p>
                </div>
              </div>

              <PhoneFrame variant={deviceVariant}>
                <PublicPageView
                  profile={sampleProfile(selectedTheme)}
                  blocks={simulatorBlocks}
                  products={sampleProducts}
                  preview
                />
              </PhoneFrame>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Scrollable live preview • Zero lag mobile simulator
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Ribbon */}
      <section className="border-y border-border bg-pale/50 py-10">
        <div className="container-app grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className="text-3xl font-black text-violet-ink sm:text-4xl">{s.value}</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Bento Grid with High-Resolution Visual Backdrops */}
      <section className="py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              All-In-One Toolkit
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl md:text-5xl">
              Everything you need to turn visitors into fans and buyers
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              Clean UX, sub-second load times, direct-to-bank settlements, and built-in creator utilities.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENTO_FEATURES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={idx}
                  to="/features"
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${item.colSpan}`}
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary group-hover:scale-110 transition-transform">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-pale px-3 py-1 text-xs font-bold text-violet-ink">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="mt-6 text-xl font-bold text-violet-ink">{item.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  {/* Bespoke 3D Feature Graphic */}
                  <div className="relative mt-6 w-full overflow-hidden rounded-2xl border border-border/80 bg-[#160B33] transition-transform duration-500 group-hover:scale-[1.02]">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-48 sm:h-56 object-cover object-center"
                    />
                  </div>

                  <div className="relative z-10 mt-6 flex items-center gap-1 text-xs font-bold text-primary group-hover:gap-2 transition-all">
                    <span>Learn more</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Button
              asChild
              size="lg"
              className="rounded-full px-8 font-semibold shadow-lg shadow-primary/20"
            >
              <Link to="/features">
                Explore All Platform Features
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Interactive Live QR Playground Widget */}
      <section className="border-t border-border bg-gradient-to-b from-background via-pale/20 to-background py-20 md:py-28">
        <div className="container-app">
          <LiveMiniQrDemo />
        </div>
      </section>

      {/* How QRslice Works: 3-Step Interactive Process */}
      <section className="border-t border-border bg-pale/40 py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple & Fast Setup
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl md:text-5xl">
              From zero to launched in 60 seconds
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              No technical skills or complicated website builders needed.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Claim & Customize",
                desc: "Pick your creator handle (qrslice.com/you), choose from 7+ curated themes, and add your bio in seconds.",
                badge: "Takes 30s",
              },
              {
                step: "02",
                title: "Stack Your Blocks",
                desc: "Drop in YouTube videos, Spotify tracks, digital products, price lists, and your zero-fee UPI tip jar.",
                badge: "Unlimited Blocks",
              },
              {
                step: "03",
                title: "Distribute Everywhere",
                desc: "Download vector QR codes for video outros, merch tags, and posters. Update links anytime without reprinting.",
                badge: "Dynamic QR Tech",
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="relative flex flex-col justify-between rounded-3xl border border-border bg-card p-8 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-4xl font-black text-primary/20 tracking-tighter">
                      {step.step}
                    </span>
                    <span className="rounded-full bg-lavender px-3 py-1 text-[11px] font-bold text-violet-ink">
                      {step.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-violet-ink">{step.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
                <div className="mt-8 flex items-center gap-1.5 text-xs font-bold text-primary">
                  <span>Explore step</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Earnings & 0% Fee Savings Calculator */}
      <section className="border-t border-border bg-background py-20 md:py-28">
        <div className="container-app">
          <LiveEarningsSimulator />
        </div>
      </section>

      {/* Feature Comparison Matrix: QRslice vs Linktree & Beacons */}
      <section className="border-t border-border bg-pale/30 py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Feature Comparison
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl md:text-5xl">
              Why top creators switch to QRslice
            </h2>
            <p className="mt-4 text-base text-muted-foreground">
              See how QRslice compares to traditional link-in-bio services.
            </p>
          </div>
          <PlatformComparisonMatrix />
        </div>
      </section>

      {/* Ecosystem & Integrations Marquee Grid */}
      <section className="border-t border-border bg-card py-20">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Native Integrations
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-violet-ink sm:text-3xl">
              Works with your entire creator stack
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Embed content, collect payments, and track clicks across every major platform.
            </p>
          </div>
          <IntegrationsEcosystem />
        </div>
      </section>

      {/* Free Creator Tools Suite Showcase with Visual Preview Cards */}
      <section className="border-t border-border bg-pale/30 py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Tools • No Login Required
            </div>
            <h2 className="text-3xl font-extrabold text-violet-ink sm:text-4xl md:text-5xl">
              Free Browser Tools for Modern Creators
            </h2>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Explore our free suite of creator utilities. Build campaign tracking links, benchmark
              sponsorship rates, generate bios, and export invoices — 100% free with no sign-up
              required.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LANDING_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <div
                  key={tool.href}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5"
                >
                  {/* Bespoke 3D Tool Graphic */}
                  <div className="relative w-full overflow-hidden border-b border-border/80 bg-[#160B33]">
                    <img
                      src={tool.image}
                      alt={tool.name}
                      loading="lazy"
                      className="w-full h-44 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 right-3 rounded-full bg-card/90 border border-border/60 px-2.5 py-1 text-[11px] font-bold text-violet-ink shadow-sm backdrop-blur-md z-10">
                      {tool.badge}
                    </span>
                  </div>

                  <div className="p-6 md:p-7 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-200">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-violet-ink group-hover:text-primary transition-colors">
                            {tool.name}
                          </h3>
                          <p className="text-xs font-semibold text-muted-foreground">
                            {tool.tagline}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {tool.desc}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border/60">
                      <Button
                        asChild
                        variant="outline"
                        className="w-full rounded-2xl py-4 text-xs font-semibold group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all"
                      >
                        <Link to={tool.href}>
                          Launch Free Tool
                          <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="rounded-full px-8 font-bold shadow-lg shadow-primary/20"
            >
              <Link to="/tools">
                Browse All Free Creator Tools
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-8 font-semibold">
              <Link to="/sign-up">Claim Your Free Profile</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works Workflow */}
      <section className="py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple Workflow
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              From first scan to direct supporter payout
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Three straightforward steps to build and distribute your digital presence.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-primary font-black text-lg mb-4">
                  1
                </div>
                <h3 className="font-bold text-foreground text-base mb-2">
                  Claim Your Unique Handle
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Get your own clean qrslice.com/username destination. Claim your permanent creator
                  identity in seconds with no setup fees.
                </p>
              </div>
              <div className="mt-6 border-t border-border pt-4 text-xs font-semibold text-primary">
                Permanent link in bio
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-primary font-black text-lg mb-4">
                  2
                </div>
                <h3 className="font-bold text-foreground text-base mb-2">
                  Add Content & UPI Payments
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Drop in your YouTube videos, social profiles, links, and direct UPI payment
                  buttons with 0% platform commission on every transfer.
                </p>
              </div>
              <div className="mt-6 border-t border-border pt-4 text-xs font-semibold text-primary">
                Direct bank settlements
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-primary font-black text-lg mb-4">
                  3
                </div>
                <h3 className="font-bold text-foreground text-base mb-2">Print & Share Your QR</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Download crisp vector PNG and SVG QR codes for physical merchandise, stickers,
                  packaging, and video end-screens.
                </p>
              </div>
              <div className="mt-6 border-t border-border pt-4 text-xs font-semibold text-primary">
                High-resolution export
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Theme Customizer Showcase */}
      <section className="border-t border-border bg-pale/40 py-20">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Personalized Aesthetics
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Express your unique brand aesthetic
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Select any curated color palette or customize with your own background colors.
            </p>

            {/* Theme switcher pills */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                    selectedTheme === t.id
                      ? "ring-2 ring-primary ring-offset-2 scale-105 shadow-sm"
                      : "opacity-80 hover:opacity-100"
                  } ${t.bg}`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Theme preview cards grid */}
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {[
              { id: "violet-ink", name: "Violet Ink" },
              { id: "violet", name: "Violet" },
              { id: "lavender", name: "Lavender" },
            ].map((theme) => (
              <div
                key={theme.id}
                className="overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-sm hover:shadow-md transition-shadow"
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
                  <span className="font-bold text-sm text-foreground">{theme.name}</span>
                  <span className="rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-violet-ink">
                    Free Plan
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section (Matching Reference Design) */}
      <section className="py-20 md:py-28">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Fair & Transparent
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Simple pricing. Always 0% platform fee.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Keep 100% of your earnings. We only charge for optional advanced creator features.
            </p>
          </div>

          <div className="rounded-[36px] bg-gradient-to-b from-[#091124] via-[#0B1633] to-[#080E1E] p-6 sm:p-10 lg:p-12 shadow-2xl border border-slate-800 max-w-6xl mx-auto">
            <div className="grid gap-8 lg:grid-cols-3 items-stretch">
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
                            : `₹${plan.annualPrice.toLocaleString("en-IN")}.00 year`}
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
                            setSelectedCheckoutPlan(plan.id as "pro" | "business");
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

          <div className="mt-12 text-center">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              See full feature comparison matrix & FAQs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="border-t border-border bg-pale/40 py-20">
        <div className="container-app max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-violet-ink sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything you need to know about setting up your QRslice page.
            </p>
          </div>

          <Accordion
            type="single"
            collapsible
            className="rounded-2xl border border-border bg-card px-6"
          >
            {[
              {
                q: "Do I need to pay to start?",
                a: "No. The Free plan includes unlimited links, three themes, UPI payments, and your QR code with zero platform fees.",
              },
              {
                q: "Does QRslice store or hold any creator money?",
                a: "Never. QRslice is completely non-custodial. We do not store, hold, or escrow any creator money. All fan tips and earnings transfer directly and immediately into your own bank account via your linked UPI ID or payment gateway with zero payout delays.",
              },
              {
                q: "How does 0% platform commission work?",
                a: "We never take a cut of your earnings. When a supporter pays you via UPI or buys your product, 100% of the funds go directly into your account.",
              },
              {
                q: "Can I download and print my QR code?",
                a: "Yes! Every page includes a downloadable high-resolution PNG you can print on merchandise, packaging, and banners.",
              },
              {
                q: "Can I connect my own custom domain?",
                a: "Yes! Custom domains are available on the Business plan with automatic SSL certificates.",
              },
            ].map((faq, idx) => (
              <AccordionItem key={idx} value={`item-${idx}`}>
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
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-lavender">
            <Sparkles className="h-3.5 w-3.5" />
            Ready in 60 seconds
          </div>
          <h2 className="text-3xl font-extrabold sm:text-4xl md:text-5xl text-primary-foreground max-w-2xl">
            Claim your link and start sharing your world
          </h2>
          <p className="max-w-xl text-base text-primary-foreground/80 md:text-lg">
            Monetize your audience with 0% platform fee and keep 100% of what you earn.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4">
            <Button asChild size="lg" variant="ink" className="rounded-full px-8 font-bold">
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

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={selectedCheckoutPlan}
      />

      <MarketingFooter />
    </div>
  );
}
