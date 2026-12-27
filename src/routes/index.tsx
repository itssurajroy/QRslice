import { BLOG_POSTS } from "@/lib/blog-posts";
import { QR_FRAMED_PRESETS } from "@/lib/qr-framed-presets";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  QrCode,
  IndianRupee,
  FileText,
  Check,
  ArrowRight,
  Smartphone,
  TrendingUp,
  UtensilsCrossed,
  Star,
  X,
  BookOpen,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { listPublishedGuides } from "@/lib/site-settings.functions";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { ConsentBanner } from "@/components/landing/ConsentBanner";
import { LiveTestimonialsSection } from "@/components/landing/TestimonialsSection";
import { AdSlot } from "@/components/ads/AdSlot";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { sampleBlocks, sampleProfile } from "@/components/landing/sample";
import { PLANS } from "@/lib/plans";
import { FREE_THEMES, THEME_DEFS } from "@/lib/themes";
import { buildSyncQrSvgDataUrl } from "@/components/qr/qr-utils";
import { POPULAR_TOOLS, TOOL_CATEGORIES, TOOL_COUNT, getCategoryCounts } from "@/lib/tools-catalog";
import { openAuthModal } from "@/components/auth/AuthModal";
import { buildPageHead, faqJsonLd } from "@/lib/seo";
import {
  LiveMiniQrDemo,
  LiveEarningsSimulator,
} from "@/components/landing/LandingInteractiveWidgets";
import { SectionArt } from "@/components/illustrations/SectionArt";
const TITLE = "QRslice — One link. Everything you are.";
const DESC =
  "Link-in-bio page and free QR code generator for creators and businesses in India. Share links, accept UPI support and print QR codes with 0% platform fee on tips.";

// Rendered in the Questions section below; the same entries feed the
// FAQPage schema so structured data always matches visible copy.
const HOME_FAQS = [
  {
    q: "What does the Free plan include?",
    a: `Free includes 1 creator page, up to 100 links, ${FREE_THEMES.length} themes, a UPI payment button, a WhatsApp button, basic view counts, and a 512px PNG QR download.`,
  },
  {
    q: "How do UPI payments work?",
    a: "Direct UPI tip buttons open your visitor's UPI app straight to your UPI ID. QRslice never holds the money, so there is no payout step to wait for.",
  },
  {
    q: "What does 0% platform fee mean?",
    a: "QRslice does not take a percentage cut on your UPI tips. Tips go directly from your visitor's UPI app to your UPI ID.",
  },
  {
    q: "What is your refund policy?",
    a: "You can cancel paid subscriptions anytime from your dashboard. Check the Refund & Cancellation Policy linked in the footer for eligibility details.",
  },
  {
    q: "Will visitors see ads when they scan my QR code?",
    a: "No ads run on your public QRslice page, so a scan lands on your page, not an ad break. QRslice may show ads on its own marketing and tool pages, never on your public page.",
  },
  {
    q: "If I change my links or menu, do I need a new QR code?",
    a: "No. Your printed QR code points to your QRslice page, so edit the links, menu items, or UPI details on the page and the same printed code keeps working.",
  },
  {
    q: "Can I use QRslice for a restaurant menu or Google reviews?",
    a: "Yes. Make a menu QR or a Google review QR with the free tools, print it for tables or the counter, and update the hosted page behind it whenever prices or details change.",
  },
  {
    q: "Is pricing in rupees, and can I pay by UPI?",
    a: "Yes. Plans are priced in rupees (Free ₹0, Pro ₹149/mo, Business ₹299/mo) with monthly or annual subscription billing paid by UPI. No dollar pricing, no conversion surprise.",
  },
  {
    q: "What happens to my data if I leave?",
    a: "You can export collected email leads and analytics to CSV from your dashboard anytime, and you can delete your account from Dashboard Settings.",
  },
];

export const Route = createFileRoute("/")({
  head: () =>
    buildPageHead({
      title: TITLE,
      description: DESC,
      path: "/",
      jsonLd: [faqJsonLd(HOME_FAQS)],
    }),
  component: Landing,
});

const BENTO_FEATURES = [
  {
    icon: Smartphone,
    title: "Your bio page, without the clutter",
    desc: "Videos, music, price lists, a WhatsApp button. Add what you want, remove the rest.",
    colSpan: "lg:col-span-2",
    art: "link-bio" as const,
  },
  {
    icon: TrendingUp,
    title: "See what gets clicked",
    desc: "Views, link clicks, and QR scans in one dashboard.",
    colSpan: "lg:col-span-1",
    art: "analytics" as const,
  },
  {
    icon: IndianRupee,
    title: "A UPI button with no middleman",
    desc: "A tap opens GPay or PhonePe and pays your UPI ID directly. 0% platform fee.",
    colSpan: "lg:col-span-1",
    art: "upi-payment" as const,
  },
  {
    icon: FileText,
    title: "The page you send to brands",
    desc: "Bio, handles, and rate card on one page you can send to brands.",
    colSpan: "lg:col-span-1",
    art: "media-kit" as const,
  },
  {
    icon: QrCode,
    title: "A QR code made for posters",
    desc: "512px PNG on Free. High-res export and custom colours on Pro.",
    colSpan: "lg:col-span-1",
    art: "qr-standee" as const,
  },
];

const THEME_OPTIONS = [
  { id: "violet", name: "Violet", bg: "bg-[#5738F5] text-white" },
  { id: "midnight", name: "Midnight", bg: "bg-[#0F172A] text-white" },
  { id: "mint", name: "Mint", bg: "bg-[#ECFDF5] text-[#065F46] border border-emerald-200" },
  { id: "sunset", name: "Sunset", bg: "bg-[#FFF7ED] text-[#9A3412] border border-orange-200" },
  { id: "mono", name: "Mono", bg: "bg-[#171717] text-white" },
];

// Curated popular tools from the central catalog; the full directory
// count below is derived, never hardcoded.
const LANDING_TOOLS = POPULAR_TOOLS.slice(0, 8).map((tool) => ({
  category: tool.categoryLabel,
  icon: tool.icon,
  name: tool.name,
  tagline: tool.tagline,
  desc: tool.description,
  href: tool.href,
}));

// Real, scannable QR for the hero profile preview, built by the same
// engine that renders profile QR codes.
const SAMPLE_QR_URL = buildSyncQrSvgDataUrl("aaravcreates", "#5738F5");
const HERO_QR_COLORS = [
  { id: "violet", label: "Violet", hex: "#5738F5" },
  { id: "ink", label: "Ink", hex: "#17142B" },
  { id: "emerald", label: "Emerald", hex: "#059669" },
  { id: "rose", label: "Rose", hex: "#E11D48" },
] as const;
const MARQUEE_ITEMS = [
  "UPI 0% FEE",
  "LINK-IN-BIO",
  "MENU QR",
  "GOOGLE REVIEW QR",
  "PRINT-READY SVG",
  "EDITABLE ANYTIME",
  "NO ADS ON SCAN",
  "FREE TO START",
] as const;
const TOOL_CATEGORY_COUNTS = getCategoryCounts();

function Landing() {
  const [claimInput, setClaimInput] = useState("");
  const [heroQrColor, setHeroQrColor] = useState<string>("#5738F5");
  const [qrTilt, setQrTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const heroQrUrl = buildSyncQrSvgDataUrl("aaravcreates", heroQrColor);
  // Real published guides only; the preview below stays honest when
  // none are published yet instead of inventing article titles.
  const guidesQuery = useQuery({
    queryKey: ["published-guides"],
    queryFn: () => listPublishedGuides(),
    staleTime: 60_000,
  });
  const homeGuides = (guidesQuery.data ?? []).slice(0, 3);
  const [selectedTheme, setSelectedTheme] = useState("violet");
  const landingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Bold Gen Z hero line reveal with punchy overshoot.
      gsap.from("[data-gsap='hero-stagger']", {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity",
      });

      // QR viewfinder corner-bracket draw-in on load.
      gsap.from("[data-gsap='qr-bracket']", {
        scale: 0.35,
        opacity: 0,
        duration: 0.5,
        stagger: 0.06,
        delay: 0.25,
        ease: "back.out(1.8)",
        clearProps: "transform,opacity",
      });

      // Subtle continuous float on the hero QR card if marked.
      gsap.to("[data-gsap='hero-float']", {
        y: -8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // ScrollTrigger staggered reveals for sections below the hero.
      const sections = gsap.utils.toArray<HTMLElement>(
        "#main-content > section:not(:first-of-type)",
      );
      sections.forEach((section) => {
        gsap.from(section, {
          y: 28,
          opacity: 0,
          duration: 0.6,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: section,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, landingRef);
    return () => ctx.revert();
  }, []);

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

  return (
    <div
      ref={landingRef}
      className="min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink"
    >
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero Section */}
        <section className="border-b-2 border-[#17142B] bg-white pt-10 pb-14 md:pt-14 md:pb-20">
          <div className="container-app grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left hero copy (6 cols) */}
            <div className="min-w-0 flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
              <div
                data-gsap="hero-stagger"
                className="flex flex-wrap items-center justify-center gap-2 lg:justify-start"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#17142B] bg-[#5738F5] px-3 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase shadow-[2px_2px_0_#17142B] motion-safe:-rotate-1">
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  QR Identity
                </span>
                <span className="inline-flex items-center rounded-full border-2 border-[#17142B] bg-[#EEEAFE] px-3 py-1 text-[11px] font-extrabold tracking-[0.08em] text-[#17142B] uppercase shadow-[2px_2px_0_#17142B] motion-safe:rotate-1">
                  0% UPI Fee
                </span>
              </div>

              <h1
                data-gsap="hero-stagger"
                className="mt-6 text-[2.75rem] leading-[0.98] font-extrabold tracking-[-0.04em] text-balance text-[#17142B] sm:text-6xl lg:text-[4.25rem]"
              >
                One link. One QR.{" "}
                <span className="inline-block text-[#5738F5]">Built to scan.</span>
              </h1>

              <p
                data-gsap="hero-stagger"
                className="mt-5 max-w-[33rem] text-base leading-[1.6] font-medium text-[#4B4763] md:text-lg"
              >
                One page for your Instagram bio, UPI tips with 0% fee, and print-ready QR codes for
                creators, cafes, salons, and freelancers. Change links anytime without reprinting.
              </p>

              {/* Primary & secondary CTAs */}
              <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-6 text-sm font-extrabold text-white shadow-[4px_4px_0_#17142B] transition-all hover:-translate-y-0.5 hover:bg-[#4328D9] hover:shadow-[5px_5px_0_#17142B] active:translate-y-0 active:shadow-[2px_2px_0_#17142B]"
                >
                  <Link to="/tools/qr-generator">
                    Create free QR
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-xl border-2 border-[#17142B] bg-white px-6 text-sm font-extrabold text-[#17142B] shadow-[4px_4px_0_#E4DEFF] transition-all hover:-translate-y-0.5 hover:bg-[#F7F5FF] hover:shadow-[5px_5px_0_#DDD3FF] active:translate-y-0"
                >
                  <Link to="/tools">Explore tools</Link>
                </Button>
              </div>

              {/* Claim username bar */}
              <div className="mt-7 w-full max-w-md">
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
                    openAuthModal("sign-up");
                  }}
                  className="flex items-center rounded-xl border-2 border-[#17142B] bg-white p-1.5 shadow-[3px_3px_0_#E4DEFF] transition focus-within:border-[#5738F5] focus-within:shadow-[3px_3px_0_#5738F5]"
                >
                  <span className="shrink-0 pl-3 text-xs font-bold text-[#4B4763] select-none sm:text-sm">
                    qrslice.com/
                  </span>
                  <input
                    type="text"
                    aria-label="Claim your QRslice username"
                    aria-describedby="hero-claim-hint"
                    placeholder="yourname"
                    value={claimInput}
                    onChange={(e) => setClaimInput(e.target.value.toLowerCase())}
                    className="min-w-0 flex-1 bg-transparent px-1.5 py-2 text-sm font-bold text-[#17142B] placeholder:font-medium placeholder:text-[#8E89A8] focus:outline-none"
                  />
                  <Button
                    type="submit"
                    className="h-9 shrink-0 rounded-lg bg-[#17142B] px-4 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-[#5738F5] sm:text-sm"
                  >
                    Claim link
                  </Button>
                </form>
                <p
                  id="hero-claim-hint"
                  className={`mt-2 pl-1 text-left text-xs font-medium ${
                    sanitizedClaim.length >= 3 && sanitizedClaim.length <= 30
                      ? "font-bold text-[#4328D9]"
                      : "text-[#4B4763]"
                  }`}
                >
                  {claimHint}
                </p>
              </div>
            </div>

            {/* Right: Interactive Hover-Tilt QR Identity Card (6 cols) */}
            <div className="min-w-0 lg:col-span-6">
              <div
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const px = (e.clientX - rect.left) / rect.width - 0.5;
                  const py = (e.clientY - rect.top) / rect.height - 0.5;
                  setQrTilt({ x: -py * 6, y: px * 6 });
                }}
                onMouseLeave={() => setQrTilt({ x: 0, y: 0 })}
                style={{
                  transform: `perspective(900px) rotateX(${qrTilt.x}deg) rotateY(${qrTilt.y}deg)`,
                }}
                className="overflow-hidden rounded-2xl border-2 border-[#17142B] bg-white shadow-[8px_8px_0_#5738F5] transition-transform duration-150 ease-out motion-reduce:transform-none"
              >
                {/* Application window header */}
                <div className="flex items-center justify-between gap-3 border-b-2 border-[#17142B] bg-[#17142B] px-4 py-2.5 text-white">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#5738F5]" aria-hidden="true" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EEEAFE]" aria-hidden="true" />
                    <span className="ml-1 truncate text-xs font-bold tracking-tight text-white/90">
                      qrslice.com/aaravcreates
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md bg-[#5738F5] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                    Live QR
                  </span>
                </div>

                {/* Mockup body: Live Scannable QR + Interactive Accent Switcher */}
                <div className="grid gap-0 md:grid-cols-[248px_1fr]">
                  <div className="flex flex-col items-center justify-center border-b-2 border-[#17142B] bg-[#F4F1FF] p-5 md:border-r-2 md:border-b-0">
                    <div className="relative flex aspect-square w-full max-w-[184px] items-center justify-center overflow-hidden rounded-xl border-2 border-[#17142B] bg-white p-3 shadow-[3px_3px_0_#17142B]">
                      {/* Viewfinder corner brackets */}
                      <span
                        data-gsap="qr-bracket"
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1.5 left-1.5 z-10 h-3.5 w-3.5 rounded-tl border-t-2 border-l-2 border-[#5738F5]"
                      />
                      <span
                        data-gsap="qr-bracket"
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1.5 right-1.5 z-10 h-3.5 w-3.5 rounded-tr border-t-2 border-r-2 border-[#5738F5]"
                      />
                      <span
                        data-gsap="qr-bracket"
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 h-3.5 w-3.5 rounded-bl border-b-2 border-l-2 border-[#5738F5]"
                      />
                      <span
                        data-gsap="qr-bracket"
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1.5 bottom-1.5 z-10 h-3.5 w-3.5 rounded-br border-r-2 border-b-2 border-[#5738F5]"
                      />
                      {/* Animated scan line */}
                      <div
                        aria-hidden="true"
                        className="qs-scan-line pointer-events-none absolute inset-x-2 top-2 bottom-2 z-10"
                      >
                        <div className="h-0.5 w-full bg-[#5738F5]" />
                      </div>
                      {heroQrUrl ? (
                        <img
                          src={heroQrUrl}
                          alt="Interactive QRslice QR code for qrslice.com/aaravcreates"
                          width={168}
                          height={168}
                          decoding="async"
                          className="h-full w-full rounded-md bg-white"
                        />
                      ) : null}
                    </div>

                    {/* Interactive QR color switcher */}
                    <div
                      className="mt-4 flex items-center gap-2"
                      role="group"
                      aria-label="Preview QR color"
                    >
                      {HERO_QR_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-label={`Set hero QR color to ${c.label}`}
                          aria-pressed={heroQrColor === c.hex}
                          onClick={() => setHeroQrColor(c.hex)}
                          className={`h-10 w-10 rounded-full border-2 border-[#17142B] transition-transform sm:h-8 sm:w-8 motion-safe:hover:scale-110 ${
                            heroQrColor === c.hex
                              ? "scale-110 ring-2 ring-[#5738F5] ring-offset-2"
                              : ""
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-center text-[11px] font-bold tracking-wide text-[#4B4763] uppercase">
                      Tap a dot to recolor
                    </p>
                  </div>

                  {/* Right pane: Interactive links & capabilities */}
                  <div className="divide-y-2 divide-[#E4DEFF]">
                    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-extrabold tracking-[0.1em] text-[#4B4763] uppercase">
                          Status
                        </p>
                        <p className="mt-0.5 truncate text-sm font-bold text-[#17142B]">
                          Editable · No ads on scan
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-[#17142B] bg-[#EEEAFE] px-2 py-0.5 text-[11px] font-extrabold text-[#4328D9]">
                        Free
                      </span>
                    </div>

                    <Link
                      to="/tools/upi-qr-generator"
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F5FF]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#17142B] bg-[#5738F5] text-white transition-transform motion-safe:group-hover:-rotate-6">
                          <IndianRupee className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#17142B]">
                            Direct UPI Payment
                          </p>
                          <p className="truncate text-xs font-medium text-[#4B4763]">
                            GPay, PhonePe, Paytm — 0% fee
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#17142B] transition-transform motion-safe:group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>

                    <Link
                      to="/tools/menu-qr-generator"
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F5FF]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#17142B] bg-[#EEEAFE] text-[#4328D9] transition-transform motion-safe:group-hover:-rotate-6">
                          <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#17142B]">
                            Restaurant Menu QR
                          </p>
                          <p className="truncate text-xs font-medium text-[#4B4763]">
                            Edit prices, keep the same code
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#17142B] transition-transform motion-safe:group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>

                    <Link
                      to="/tools/google-review-qr-generator"
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F5FF]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#17142B] bg-[#EEEAFE] text-[#4328D9] transition-transform motion-safe:group-hover:-rotate-6">
                          <Star
                            className="h-4 w-4 fill-[#5738F5] text-[#5738F5]"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#17142B]">
                            Google Review QR
                          </p>
                          <p className="truncate text-xs font-medium text-[#4B4763]">
                            One scan straight to review
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#17142B] transition-transform motion-safe:group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FBFAFF] px-5 py-3">
                      <span className="text-xs font-bold text-[#4B4763]">
                        Free ₹0 · Pro ₹149/mo · Business ₹299/mo
                      </span>
                      <Link
                        to="/pricing"
                        className="text-xs font-extrabold text-[#5738F5] hover:underline"
                      >
                        Compare →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Marquee Ticker Band */}
        <div
          aria-hidden="true"
          className="qs-marquee-wrap overflow-hidden border-b-2 border-[#17142B] bg-[#17142B] py-3 text-white select-none"
        >
          <div className="qs-marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
                {MARQUEE_ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className="inline-flex items-center gap-8 text-xs font-extrabold tracking-[0.16em] whitespace-nowrap uppercase"
                  >
                    <span>{item}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5738F5]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* How it works */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="qs-h2">From claim to counter in three steps</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                Claim a name, add your work, share the link and QR. No website to build, no code to
                touch.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                {
                  step: "1",
                  title: "Pick your name",
                  desc: "qrslice.com/your-name. Paste it in your bio.",
                  visual: (
                    <span className="text-sm font-bold text-[#17142B]">
                      qrslice.com/
                      <span className="text-[#4328D9]">yourname</span>
                    </span>
                  ),
                },
                {
                  step: "2",
                  title: "Add your work",
                  desc: "Links, media kit, and a UPI button, in the order you choose.",
                  visual: (
                    <span className="text-sm font-semibold text-[#4B4763]">
                      Links · Media kit · UPI · WhatsApp
                    </span>
                  ),
                },
                {
                  step: "3",
                  title: "Share the QR",
                  desc: "One QR code for posters, counters, and video outros.",
                  visual: SAMPLE_QR_URL ? (
                    <img
                      src={SAMPLE_QR_URL}
                      alt=""
                      aria-hidden="true"
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-14 rounded-lg border border-[#EEEAFE] bg-white"
                    />
                  ) : null,
                },
              ].map((item) => (
                <div key={item.step} className="qs-card flex flex-col p-6 text-left">
                  <div className="text-sm font-bold text-[#4328D9]">Step {item.step}</div>
                  <h3 className="mt-4 text-xl font-bold text-[#17142B]">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4B4763]">{item.desc}</p>
                  <div className="mt-auto pt-6">{item.visual}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Use cases: dark contrast section */}
        <section className="bg-[#17142B] text-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <p className="inline-flex items-center rounded-full border border-[#5738F5]/60 bg-[#5738F5]/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#DDD3FF]">
                Built for how India scans
              </p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                One code on the counter. Every job done.
              </h2>
              <p className="mt-3 text-base text-[#C9C2F2]">
                Menus, reviews, payments, and your bio link — pick the job, make the QR, print it.
                Update the page behind it any time without reprinting.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: UtensilsCrossed,
                  title: "Restaurant menu QR",
                  desc: "Guests scan at the table and see today's menu. Change a price on the hosted menu page — the table QR stays the same.",
                  cta: "Make a menu QR",
                  href: "/tools/menu-qr-generator",
                },
                {
                  icon: Star,
                  title: "Google review standee",
                  desc: "Happy customer, phone in hand. One scan opens your Google review page while the experience is still fresh.",
                  cta: "Make a review QR",
                  href: "/tools/google-review-qr-generator",
                },
                {
                  icon: IndianRupee,
                  title: "UPI payment QR",
                  desc: "A clean payment code for your counter or stall. Money goes straight to your UPI ID — 0% platform fee on tips.",
                  cta: "Make a UPI QR",
                  href: "/tools/upi-qr-generator",
                },
                {
                  icon: Smartphone,
                  title: "Creator link-in-bio",
                  desc: "Videos, music, rate card, WhatsApp, and a UPI support button on one page you can paste into every bio.",
                  cta: "Make a bio QR",
                  href: "/tools/link-in-bio-qr-generator",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    to={item.href}
                    className="group flex flex-col rounded-2xl border-2 border-[#312A59] bg-[#211C3D] p-6 text-white transition-all duration-150 hover:border-[#5738F5] hover:shadow-[4px_4px_0_#5738F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] motion-safe:hover:-translate-y-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5738F5] text-white transition-transform motion-safe:group-hover:-rotate-6">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-lg font-extrabold tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#C9C2F2]">
                      {item.desc}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#C4B5FD] group-hover:text-white">
                      {item.cta}
                      <ArrowRight
                        className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
              <Button
                type="button"
                size="lg"
                className="h-12 rounded-xl border-2 border-white bg-white px-6 text-sm font-extrabold text-[#17142B] shadow-[4px_4px_0_#5738F5] transition-all hover:-translate-y-0.5 hover:bg-[#EEEAFE]"
                onClick={() => openAuthModal("sign-up")}
              >
                Claim your free page
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="text-sm font-medium text-[#C9C2F2]">
                Free plan included — start there, upgrade later.
              </p>
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="qs-h2">What you get</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                Page, UPI, leads, and QR in one dashboard.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {BENTO_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    to="/features"
                    className={`qs-card group flex flex-col justify-between p-6 transition duration-200 hover:border-[#5738F5]/50 focus-visible:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 ${item.colSpan}`}
                  >
                    <div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 text-xl font-bold tracking-tight text-[#17142B]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-base text-[#4B4763] leading-relaxed">{item.desc}</p>
                    </div>
                    <SectionArt kind={item.art} className="mt-6 h-36 w-full sm:h-40" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Live QR Playground Widget */}
        <section className="qs-band-lavender section-y">
          <div className="container-app">
            <LiveMiniQrDemo />
          </div>
        </section>

        {/* Theme Customizer Showcase */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="qs-h2">Your page, in your colours</h2>
              <p className="mt-3 text-base text-[#4B4763]">Try them in the phone above.</p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selectedTheme === t.id}
                    onClick={() => setSelectedTheme(t.id)}
                    className={`min-h-11 rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                      selectedTheme === t.id
                        ? "ring-2 ring-[#5738F5] ring-offset-2 ring-offset-white"
                        : "opacity-85 hover:opacity-100"
                    } ${t.bg}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="no-scrollbar -mx-4 flex snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain px-4 pb-4 scroll-px-4 select-none [touch-action:pan-x] [-webkit-overflow-scrolling:touch] sm:-mx-6 sm:gap-6 sm:px-6 sm:scroll-px-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
              {[
                { id: "violet", name: "Violet", plan: "Free" },
                { id: "midnight", name: "Midnight", plan: "Pro" },
                { id: "mint", name: "Mint", plan: "Pro" },
              ].map((theme) => (
                <div
                  key={theme.id}
                  className="min-w-[270px] shrink-0 snap-center overflow-hidden rounded-xl border border-[#E4DEFF] bg-white p-4 shadow-card md:min-w-0"
                >
                  <div className="h-72 overflow-hidden rounded-lg border border-border">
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
                    <span className="text-xs font-semibold text-[#4B4763]">{theme.plan}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-xs font-medium text-[#4B4763] md:hidden">
              Swipe horizontally to compare themes →
            </p>

            {/* Full theme registry: real swatches, Free vs Pro as gated */}
            <div className="mt-10">
              <h3 className="text-center text-lg font-bold text-[#17142B]">
                {`${THEME_DEFS.length} themes — ${FREE_THEMES.length} on Free`}
              </h3>
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {THEME_DEFS.map((theme) => (
                  <li key={theme.id} className="rounded-2xl border border-[#E4DEFF] bg-white p-3.5">
                    <span className="flex gap-1.5" aria-hidden="true">
                      {theme.swatches.map((swatch, idx) => (
                        <span
                          key={`${swatch}-${idx}`}
                          className="h-7 flex-1 rounded-lg border border-black/5"
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </span>
                    <span className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#17142B]">
                        {theme.name}
                      </span>
                      <span className="flex-none text-[11px] font-bold uppercase tracking-wide text-[#4328D9]">
                        {theme.pro ? "Pro" : "Free"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Live Earnings Estimator */}
        <section className="qs-band-lavender section-y">
          <div className="container-app">
            <LiveEarningsSimulator />
          </div>
        </section>

        {/* Free Creator Tools Suite Showcase (Clean Light Cards) */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="qs-h2">Free tools that do real work</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                {`${TOOL_COUNT} free tools in your browser. No account needed for the basics.`}
              </p>
            </div>

            <ul
              className="no-scrollbar -mx-6 mb-8 flex snap-x snap-proximity gap-2 overflow-x-auto overscroll-x-contain px-6 pb-1 scroll-px-6 select-none [touch-action:pan-x] [-webkit-overflow-scrolling:touch] lg:-mx-10 lg:px-10 lg:scroll-px-10"
              aria-label="Tool categories"
            >
              {TOOL_CATEGORIES.filter((c) => c.id !== "all").map((category) => (
                <li key={category.id} className="shrink-0 snap-start">
                  <Link
                    to="/tools"
                    draggable={false}
                    className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E4DEFF] bg-white px-4 py-2 text-sm font-bold text-[#17142B] transition-colors duration-150 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:bg-[#EEEAFE] focus-visible:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    {category.label}
                    <span className="text-xs font-bold tabular-nums text-[#4B4763]">
                      {TOOL_CATEGORY_COUNTS[category.id]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {LANDING_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    to={tool.href}
                    draggable={false}
                    className="qs-card group flex h-full min-h-[248px] flex-col justify-between p-6 select-none [touch-action:pan-y] transition duration-200 hover:border-[#5738F5]/50 focus-visible:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 motion-reduce:transition-none"
                  >
                    <div>
                      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9] transition-colors duration-200 group-hover:bg-[#5738F5] group-hover:text-white group-focus-visible:bg-[#5738F5] group-focus-visible:text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4328D9]">
                        {tool.category}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-lg font-bold tracking-tight text-[#17142B] transition-colors duration-200 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9]">
                        {tool.name}
                      </h3>
                      <p className="mt-1 line-clamp-3 text-sm text-[#4B4763] leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#4328D9]">
                      Open tool
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Button
                asChild
                size="lg"
                className="group h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 focus-visible:ring-offset-2"
              >
                <Link to="/tools">
                  {`Browse All ${TOOL_COUNT} Free Tools`}
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Honest comparison: generic free-QR pattern vs QRslice */}
        <section className="qs-band-lavender section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4328D9]">
                Before you print
              </p>
              <h2 className="qs-h2 mt-2">Free QR should not mean ads for your customers</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                Some free QR services pay their bills by showing ads or redirect pages when your
                customer scans. Here is the straight comparison.
              </p>
            </div>
            <div className="mx-auto max-w-4xl overflow-x-auto rounded-xl border border-[#E4DEFF] bg-white shadow-card">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4DEFF] bg-[#F4F1FF]">
                    <th scope="col" className="p-4 font-bold text-[#17142B]">
                      What matters
                    </th>
                    <th scope="col" className="p-4 font-bold text-[#4B4763]">
                      Typical ad-supported free QR
                    </th>
                    <th scope="col" className="p-4 font-bold text-[#4328D9]">
                      QRslice
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [
                      "What your customer sees on scan",
                      "Often an ad or redirect page first",
                      "Your page — no ads on your public QRslice page",
                    ],
                    [
                      "UPI payments",
                      "Usually an afterthought, if present",
                      "Built in: UPI button and payment QR, 0% platform fee on tips",
                    ],
                    [
                      "Pricing",
                      "Often dollar-priced plans",
                      "Rupee pricing: Free ₹0, Pro ₹149/mo, Business ₹299/mo",
                    ],
                    [
                      "Change details after printing",
                      "Static codes mean reprinting",
                      "Edit the page behind the code; the printed QR keeps working",
                    ],
                    [
                      "More than a code",
                      "Just a QR image",
                      "Link-in-bio page, hosted menu/services/pay pages, and free tools",
                    ],
                  ].map(([label, typical, ours]) => (
                    <tr key={label} className="border-b border-[#EEEAFE] last:border-0">
                      <th scope="row" className="p-4 font-bold text-[#17142B]">
                        {label}
                      </th>
                      <td className="p-4 text-[#4B4763]">
                        <span className="flex items-start gap-2">
                          <X
                            className="mt-0.5 h-4 w-4 flex-none text-[#6B6785]"
                            aria-hidden="true"
                          />
                          {typical}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-[#17142B]">
                        <span className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 flex-none text-[#4328D9]"
                            aria-hidden="true"
                          />
                          {ours}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-10 text-center">
              <Button
                type="button"
                size="lg"
                className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                onClick={() => openAuthModal("sign-up")}
              >
                Make a QR your customers will trust
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="qs-band-white section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="qs-h2">Rupee pricing. No dollar surprise.</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                Free ₹0 · Pro ₹149/mo · Business ₹299/mo. Start free, upgrade when the page starts
                earning its keep.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3 items-stretch">
              {PLANS.map((plan) => {
                const isBusiness = plan.id === "business";
                const isPro = plan.id === "pro";
                const isFree = plan.id === "free";

                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col justify-between rounded-xl bg-white p-6 text-[#17142B] shadow-card ${
                      isPro ? "ring-2 ring-[#5738F5]" : "border border-[#E4DEFF]"
                    }`}
                  >
                    <div>
                      <div className="border-b border-border pb-5">
                        <h3 className="text-lg font-bold tracking-tight text-[#17142B]">
                          {plan.name}
                        </h3>
                        <div className="mt-2.5 text-3xl font-bold text-[#17142B] tabular-nums">
                          {isFree ? "₹0" : `₹${plan.monthlyPrice}/mo`}
                        </div>
                        <p className="mt-1 text-xs text-[#4B4763] font-medium">
                          {isFree
                            ? "Free forever"
                            : `Or ₹${plan.annualPrice.toLocaleString("en-IN")}/yr (save 20%)`}
                        </p>
                      </div>

                      <ul className="space-y-3 py-5 text-sm text-[#17142B]">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2.5">
                            <Check
                              className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-border mt-auto">
                      {isFree ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="h-12 w-full rounded-lg text-base font-bold border-[#E4DEFF] text-[#17142B] hover:bg-[#EEEAFE]"
                          onClick={() => openAuthModal("sign-up")}
                        >
                          Start Free
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          className={`h-12 w-full rounded-lg text-base font-bold text-white ${
                            isPro
                              ? "bg-primary hover:bg-primary-deep"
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

            <div className="mt-8 text-center">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                Compare plans
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Guides preview: live published guides, honest empty state */}
        <section className="qs-band-lavender section-y">
          <div className="container-app">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4328D9]">Guides</p>
              <h2 className="qs-h2 mt-2">Learn it in plain language</h2>
              <p className="mt-3 text-base text-[#4B4763]">
                Short, practical guides on QR codes, menus, reviews, and UPI — written for shops and
                creators in India, not for engineers.
              </p>
            </div>
            {homeGuides.length > 0 ? (
              <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {homeGuides.map((guide) => (
                  <a
                    key={guide.slug}
                    href={`/guides/${guide.slug}`}
                    className="qs-card group flex flex-col p-6 transition duration-200 hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1"
                  >
                    <BookOpen className="h-6 w-6 text-[#4328D9]" aria-hidden="true" />
                    <h3 className="mt-4 flex-1 text-lg font-bold tracking-tight text-[#17142B]">
                      {guide.title}
                    </h3>
                    <span className="mt-2 text-xs font-semibold text-[#4B4763]">
                      Updated {new Date(guide.updatedAt).toLocaleDateString("en-IN")}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#4328D9]">
                      Read guide
                      <ArrowRight
                        className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {BLOG_POSTS.slice(0, 3).map((post) => (
                  <Link
                    key={post.slug}
                    to="/blog/$slug"
                    params={{ slug: post.slug }}
                    className="qs-card group flex min-w-0 flex-col p-6 transition hover:-translate-y-1 hover:border-[#17142B] hover:shadow-[4px_4px_0_#5738F5]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-3 py-1 font-bold text-[#4328D9]">
                        {post.category}
                      </span>
                      <span className="font-medium text-[#4B4763]">{post.readTime}</span>
                    </div>
                    <h3 className="mt-4 text-lg font-black tracking-tight text-[#17142B] group-hover:text-[#4328D9]">
                      {post.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B4763]">
                      {post.description}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#4328D9]">
                      Read guide
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-8 text-center">
              <Link
                to="/blog"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
              >
                Browse all {BLOG_POSTS.length} guides
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive 18 Framed QR Design Showcase */}
        <FramedQrShowcase />

        {/* Real Code-Built Product Phone Mockups */}
        <ProductPhoneMockups />

        {/* FAQ Accordion */}
        <section className="bg-white section-y">
          <div className="container-app grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <h2 className="qs-h2">Questions, answered straight</h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-[#4B4763]">
                Free plan, UPI payments, refunds, and your data — the short answers.
              </p>
            </div>

            <Accordion type="single" collapsible className="qs-card px-6 sm:px-8">
              {HOME_FAQS.map((faq, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                  <AccordionTrigger className="text-left text-base font-semibold text-[#17142B] py-4 gap-4">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[#4B4763] pb-4 leading-relaxed text-sm">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
        {/* Final CTA */}
        <section className="border-t-2 border-[#17142B] bg-[#17142B] section-y">
          <div className="container-app text-center">
            <h2 className="mx-auto max-w-3xl text-3xl font-black tracking-[-0.035em] text-white sm:text-5xl">
              Your next customer is already holding a phone.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/80">
              Give that scan somewhere good to land — your menu, your reviews, your UPI, your links.
              Start free, print the QR, and update the page whenever life changes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-xl border-2 border-white bg-[#5738F5] px-6 text-sm font-extrabold text-white shadow-[4px_4px_0_#FFFFFF] transition hover:-translate-y-0.5 hover:bg-[#4328D9]"
              >
                <Link to="/tools/qr-generator">
                  Create free QR
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-xl border-2 border-white/40 bg-transparent px-6 text-sm font-extrabold text-white transition hover:border-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/tools">Explore 84 tools</Link>
              </Button>
            </div>
            <p className="mt-6 text-sm font-semibold text-[#C4B5FD]">
              Free ₹0 · Pro ₹149/mo (₹1,430/yr) · Business ₹299/mo (₹2,870/yr) · 0% UPI fee
            </p>
          </div>
        </section>
        <AdSlot placement="homepage" />
      </main>

      <LiveTestimonialsSection />
      <ConsentBanner />
      <MarketingFooter hideCta />
    </div>
  );
}

function FramedQrShowcase() {
  const firstPreset = QR_FRAMED_PRESETS[0]!;
  const [selectedId, setSelectedId] = useState(firstPreset.id);
  const active = QR_FRAMED_PRESETS.find((p) => p.id === selectedId) ?? firstPreset;
  const qrDataUrl =
    buildSyncQrSvgDataUrl("https://www.qrslice.com/aaravcreates", active.fg) ?? undefined;

  return (
    <section className="border-y-2 border-[#DDD3FF] bg-[#FBFAFF] section-y">
      <div className="container-app grid items-center gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-[#5738F5]" />
            {QR_FRAMED_PRESETS.length} original QR designs
          </span>
          <h2 className="qs-h2 mt-3">Pick a frame. Print it once.</h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[#4B4763]">
            High-contrast dark modules on white keep every code scannable with the quiet zone
            intact. Free downloads 512px PNG; Pro (₹149/mo) and Business (₹299/mo) unlock 1024px
            without watermark.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {QR_FRAMED_PRESETS.map((preset) => {
              const isSelected = preset.id === active.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(preset.id)}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] ${
                    isSelected
                      ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]"
                      : "border-[#DDD3FF] bg-white text-[#17142B] hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60"
                    style={{
                      background: preset.secondaryAccent
                        ? `linear-gradient(135deg, ${preset.accent} 50%, ${preset.secondaryAccent} 50%)`
                        : preset.accent,
                    }}
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <Button
              asChild
              className="h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#17142B] hover:bg-[#4328D9]"
            >
              <Link to="/tools">
                Open QR generator
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex justify-center lg:col-span-5">
          <div
            className="qs-card flex w-full max-w-[290px] flex-col items-center rounded-3xl border-2 border-[#17142B] bg-white p-5 shadow-[6px_6px_0_#5738F5]"
            style={{ borderColor: active.accent }}
          >
            {active.frameStyle === "banner-top" && (
              <span
                className="mb-3 rounded-full px-4 py-1 text-xs font-black tracking-wider text-white uppercase"
                style={{ backgroundColor: active.accent }}
              >
                {active.frameLabel}
              </span>
            )}
            <img
              src={qrDataUrl}
              alt={`${active.label} QR code preview`}
              width={210}
              height={210}
              className="h-[210px] w-[210px] rounded-xl bg-white p-2"
            />
            {active.frameStyle !== "banner-top" && (
              <span
                className="mt-3 rounded-full px-4 py-1 text-xs font-black tracking-wider text-white uppercase"
                style={{ backgroundColor: active.accent }}
              >
                {active.frameLabel}
              </span>
            )}
            <p className="mt-3 text-center text-xs font-semibold text-[#4B4763]">
              {active.description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function PhoneShell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col items-center">
      <div className="w-full max-w-[260px] rounded-[2rem] border-2 border-[#17142B] bg-white p-2.5 shadow-[5px_5px_0_#5738F5]">
        <div aria-hidden="true" className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-[#17142B]/15" />
        <div className="min-h-[340px] overflow-hidden rounded-[1.4rem] border border-[#EEEAFE] bg-[#FBFAFF] p-3.5 text-left">
          {children}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs font-extrabold tracking-wide text-[#17142B] uppercase">
        {label}
      </figcaption>
    </figure>
  );
}

function ProductPhoneMockups() {
  const miniQr =
    buildSyncQrSvgDataUrl("https://www.qrslice.com/aaravcreates", "#17142B") ?? undefined;
  return (
    <section className="bg-white section-y">
      <div className="container-app">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-[#5738F5]" />
            Real product screens
          </span>
          <h2 className="qs-h2 mt-3">What your visitors and dashboard look like.</h2>
          <p className="mt-3 text-base leading-relaxed text-[#4B4763]">
            Built for phones first. Fast to scan, simple to edit, zero ads on your public page.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <PhoneShell label="Link-in-bio page">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#17142B] bg-[#5738F5] text-sm font-black text-white">
                AC
              </div>
              <p className="mt-2 text-sm font-black text-[#17142B]">@yourname</p>
              <p className="text-[11px] text-[#4B4763]">Creator · Links &amp; UPI</p>
            </div>
            <div className="mt-4 space-y-2">
              {["Latest video", "Brand media kit", "WhatsApp inquiry"].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-[#DDD3FF] bg-white px-3 py-2.5 text-xs font-bold text-[#17142B]"
                >
                  {item}
                </div>
              ))}
              <div className="rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-3 py-2.5 text-center text-xs font-extrabold text-white">
                Support via UPI · 0% fee
              </div>
            </div>
          </PhoneShell>

          <PhoneShell label="QR designer (18 frames)">
            <div className="flex flex-col items-center text-center">
              <span className="rounded-full bg-[#1D4ED8] px-3 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                SCAN ME
              </span>
              {miniQr && (
                <img
                  src={miniQr}
                  alt="Sample QR code preview"
                  width={136}
                  height={136}
                  className="mt-2.5 h-[136px] w-[136px] rounded-xl border border-[#DDD3FF] bg-white p-1.5"
                />
              )}
              <div className="mt-4 flex items-center gap-1.5">
                {["#1D4ED8", "#5738F5", "#047857", "#C2410C", "#17142B"].map((c) => (
                  <span
                    key={c}
                    aria-hidden="true"
                    className="h-5 w-5 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="mt-4 w-full rounded-xl border-2 border-[#17142B] bg-[#17142B] py-2 text-[11px] font-extrabold text-white">
                Download PNG
              </div>
            </div>
          </PhoneShell>

          <PhoneShell label="Hosted menu &amp; pay">
            <div className="flex items-center justify-between border-b border-[#EEEAFE] pb-2">
              <p className="text-xs font-black text-[#17142B]">Cafe Menu</p>
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#065F46]">
                Live
              </span>
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              {[
                { name: "Cold Coffee", price: "₹120" },
                { name: "Masala Chai", price: "₹40" },
                { name: "Veg Sandwich", price: "₹150" },
              ].map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between rounded-lg border border-[#EEEAFE] bg-white px-2.5 py-2"
                >
                  <span className="font-semibold text-[#17142B]">{row.name}</span>
                  <span className="font-black text-[#4328D9]">{row.price}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border-2 border-[#17142B] bg-[#047857] py-2.5 text-center text-[11px] font-extrabold text-white">
              Pay with UPI
            </div>
          </PhoneShell>

          <PhoneShell label="Dashboard overview">
            <div className="rounded-xl bg-[#17142B] p-3 text-white">
              <p className="text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
                Free · ₹0
              </p>
              <p className="mt-1 text-sm font-black">@yourname</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {["Blocks", "QR codes", "Hosted", "Analytics", "Leads", "Settings"].map((tile) => (
                <div
                  key={tile}
                  className="rounded-lg border border-[#DDD3FF] bg-white px-2.5 py-2.5 text-center text-[11px] font-bold text-[#17142B]"
                >
                  {tile}
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-[#DDD3FF] bg-[#EEEAFE] px-3 py-2 text-center text-[11px] font-bold text-[#4328D9]">
              Share page link
            </div>
          </PhoneShell>
        </div>
      </div>
    </section>
  );
}
