import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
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
import { AdSlot } from "@/components/ads/AdSlot";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PhoneFrame } from "@/components/landing/PhoneFrame";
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
const TOOL_CATEGORY_COUNTS = getCategoryCounts();

function Landing() {
  const [claimInput, setClaimInput] = useState("");
  // Real published guides only; the preview below stays honest when
  // none are published yet instead of inventing article titles.
  const guidesQuery = useQuery({
    queryKey: ["published-guides"],
    queryFn: () => listPublishedGuides(),
    staleTime: 60_000,
  });
  const homeGuides = (guidesQuery.data ?? []).slice(0, 3);
  const [selectedTheme, setSelectedTheme] = useState("violet");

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
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero Section */}
        {/* No top hairline: the floating header sits directly on the
            hero gradient, and the hero bottom border below is the one
            deliberate divider into the next section. */}
        <section className="relative overflow-hidden border-b border-[#E9E3FF] bg-[linear-gradient(180deg,#FEFDFF_0%,#FBFAFF_55%,#F7F4FF_100%)] pt-12 pb-16 md:pt-16 md:pb-20 lg:pt-20">
          {/* Static QR module pattern at 4-7% opacity, weighted to the
              edges so the copy and phone sit on a clean centre.
              No animation, no scan line, no grid. */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_88%_78%_at_50%_42%,transparent_30%,black_95%)]"
          >
            <defs>
              <pattern id="qs-hero-qr" width="168" height="168" patternUnits="userSpaceOnUse">
                <rect
                  x="14"
                  y="14"
                  width="30"
                  height="30"
                  rx="4"
                  fill="none"
                  stroke="rgba(87,56,245,0.07)"
                  strokeWidth="5"
                />
                <rect x="24" y="24" width="10" height="10" rx="2" fill="rgba(87,56,245,0.07)" />
                <g fill="rgba(87,56,245,0.05)">
                  <rect x="84" y="14" width="10" height="10" rx="2" />
                  <rect x="126" y="28" width="10" height="10" rx="2" />
                  <rect x="70" y="56" width="10" height="10" rx="2" />
                  <rect x="112" y="70" width="10" height="10" rx="2" />
                  <rect x="14" y="84" width="10" height="10" rx="2" />
                  <rect x="42" y="112" width="10" height="10" rx="2" />
                  <rect x="84" y="98" width="10" height="10" rx="2" />
                  <rect x="140" y="126" width="10" height="10" rx="2" />
                  <rect x="70" y="140" width="10" height="10" rx="2" />
                  <rect x="28" y="140" width="10" height="10" rx="2" />
                </g>
                <g fill="rgba(87,56,245,0.04)">
                  <rect x="98" y="42" width="10" height="10" rx="2" />
                  <rect x="56" y="84" width="10" height="10" rx="2" />
                  <rect x="126" y="112" width="10" height="10" rx="2" />
                </g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#qs-hero-qr)" />
          </svg>
          <div className="container-app relative grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
            {/* Left hero content (5 cols); the phone column gets 7 so
                the mockup reads as the hero's centrepiece. */}
            <div className="lg:col-span-5 min-w-0 flex flex-col items-center text-center lg:items-start lg:text-left">
              <span className="inline-flex items-center gap-3 text-[11px] font-bold tracking-[0.18em] text-[#4328D9] uppercase">
                <span aria-hidden="true" className="h-px w-8 bg-[#5738F5]" />
                Link-in-bio + QR, made for India
              </span>
              <h1 className="qs-display mt-6 text-balance leading-[0.98] tracking-[-0.035em] text-[#17142B]">
                One link. One QR. <span className="text-[#5738F5]">Everything you do.</span>
              </h1>

              <p className="mt-6 max-w-[34rem] text-base leading-[1.7] text-[#4B4763] md:text-[1.0625rem]">
                Your links, a UPI support button, and a printable QR code on one page — for
                creators, cafes, and counters across India. Tips go straight to your UPI ID, with 0%
                platform fee.
              </p>

              {/* Interactive Claim Username Form */}
              <div className="mt-9 w-full max-w-xl">
                <p className="mb-3 text-left text-[11px] font-bold tracking-[0.16em] text-[#6B6785] uppercase">
                  Claim your username
                </p>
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
                  className="flex items-center rounded-[1.25rem] border border-[#DDD3FF] bg-white p-1.5 shadow-[0_1px_2px_rgba(23,20,43,0.05),0_20px_44px_-20px_rgba(87,56,245,0.4)] transition focus-within:border-[#5738F5] focus-within:ring-4 focus-within:ring-[#5738F5]/15"
                >
                  <span className="shrink-0 pl-2.5 text-[11px] font-semibold tracking-tight text-[#6B6785] select-none sm:pl-4 sm:text-sm">
                    qrslice.com/
                  </span>
                  <input
                    type="text"
                    aria-label="Claim your QRslice username"
                    aria-describedby="hero-claim-hint"
                    placeholder="yourname"
                    value={claimInput}
                    onChange={(e) => setClaimInput(e.target.value.toLowerCase())}
                    className="min-w-0 flex-1 bg-transparent px-1.5 py-3 text-base font-bold tracking-tight text-[#17142B] placeholder:font-medium placeholder:text-[#9A96B3] focus:outline-none sm:px-2"
                  />
                  <Button
                    type="submit"
                    className="h-12 shrink-0 rounded-[0.9rem] bg-[#5738F5] px-4 text-sm font-bold whitespace-nowrap text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-10px_rgba(87,56,245,0.8)] transition hover:bg-[#4328D9] sm:px-7 sm:text-base"
                  >
                    Claim my link
                    <ArrowRight className="ml-1.5 hidden h-4 w-4 sm:block" aria-hidden="true" />
                  </Button>
                </form>
                <p
                  id="hero-claim-hint"
                  className={`mt-2.5 text-left text-xs font-medium pl-2 ${
                    sanitizedClaim.length >= 3 && sanitizedClaim.length <= 30
                      ? "text-[#4328D9] font-semibold"
                      : "text-[#4B4763]"
                  }`}
                >
                  {claimHint}
                </p>
              </div>

              {/* Trust Highlights (high contrast) */}
              <div className="mt-8 flex w-full max-w-xl flex-wrap items-center justify-center gap-x-6 gap-y-2.5 border-t border-[#E6E0FF] pt-6 text-[13px] font-medium text-[#17142B] lg:justify-start">
                {[
                  "Start free",
                  "0% fee on UPI tips",
                  `${TOOL_COUNT} free QR tools`,
                  "Edit anytime — same QR",
                ].map((point) => (
                  <span key={point} className="flex items-center gap-2">
                    <Check
                      className="h-4 w-4 shrink-0 text-[#5738F5]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    {point}
                  </span>
                ))}
              </div>
            </div>

            {/* Right phone preview: the phone is the centrepiece and
                stays large on every screen size. Floating tool cards
                frame it only from xl up, where the column is wide
                enough that they never cover the screen; below xl they
                become a tidy pill row under the phone. */}
            <div className="lg:col-span-7 min-w-0 flex flex-col items-center">
              <div className="relative mx-auto flex w-full max-w-[720px] flex-col items-center px-1 py-2 sm:px-6">
                {/* Deliberate frame: hairline columns the cards align to. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 hidden w-px bg-[#5738F5]/10 md:block"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-[#5738F5]/10 md:block"
                />

                {/* Floating tool cards (xl and up, clear of the screen) */}
                <Link
                  to="/tools/menu-qr-generator"
                  className="absolute top-32 left-0 z-20 hidden w-40 items-center gap-2.5 rounded-2xl border border-[#E6E0FF] bg-white p-2.5 shadow-[0_1px_2px_rgba(23,20,43,0.06),0_16px_36px_-16px_rgba(23,20,43,0.28)] transition hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60 motion-safe:hover:-translate-y-0.5 xl:flex"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold whitespace-nowrap text-[#17142B]">
                      Menu QR
                    </span>
                    <span className="block text-[11px] leading-snug whitespace-nowrap text-[#4B4763]">
                      Scan at the table
                    </span>
                  </span>
                </Link>
                <Link
                  to="/tools/google-review-qr-generator"
                  className="absolute top-32 right-0 z-20 hidden w-40 items-center gap-2.5 rounded-2xl border border-[#E6E0FF] bg-white p-2.5 shadow-[0_1px_2px_rgba(23,20,43,0.06),0_16px_36px_-16px_rgba(23,20,43,0.28)] transition hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60 motion-safe:hover:-translate-y-0.5 xl:flex"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <Star className="h-5 w-5 fill-[#5738F5] text-[#5738F5]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold whitespace-nowrap text-[#17142B]">
                      Google Review
                    </span>
                    <span className="block text-[11px] leading-snug whitespace-nowrap text-[#4B4763]">
                      One scan to review
                    </span>
                  </span>
                </Link>
                <Link
                  to="/tools/upi-qr-generator"
                  className="absolute bottom-52 left-0 z-20 hidden w-40 items-center gap-2.5 rounded-2xl border border-[#E6E0FF] bg-white p-2.5 shadow-[0_1px_2px_rgba(23,20,43,0.06),0_16px_36px_-16px_rgba(23,20,43,0.28)] transition hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60 motion-safe:hover:-translate-y-0.5 xl:flex"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <IndianRupee className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold whitespace-nowrap text-[#17142B]">
                      UPI QR
                    </span>
                    <span className="block text-[11px] leading-snug whitespace-nowrap text-[#4B4763]">
                      0% platform fee
                    </span>
                  </span>
                </Link>
                <Link
                  to="/tools/link-in-bio-qr-generator"
                  className="absolute right-0 bottom-52 z-20 hidden w-40 items-center gap-2.5 rounded-2xl border border-[#E6E0FF] bg-white p-2.5 shadow-[0_1px_2px_rgba(23,20,43,0.06),0_16px_36px_-16px_rgba(23,20,43,0.28)] transition hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60 motion-safe:hover:-translate-y-0.5 xl:flex"
                >
                  {SAMPLE_QR_URL ? (
                    <img
                      src={SAMPLE_QR_URL}
                      alt=""
                      aria-hidden="true"
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="h-10 w-10 shrink-0 rounded-lg border border-[#EEEAFE] bg-white"
                    />
                  ) : null}
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold whitespace-nowrap text-[#17142B]">
                      Your page QR
                    </span>
                    <span className="block text-[11px] leading-snug whitespace-nowrap text-[#4B4763]">
                      Print-ready PNG
                    </span>
                  </span>
                </Link>

                {/* Phone mockup: link-in-bio profile preview. Width
                    matches PhoneFrame size=hero at every breakpoint;
                    on mobile it is min(340px, 90vw), so it dominates
                    the stacked layout without ever overflowing. */}
                <figure
                  className="relative mx-auto block w-[min(340px,90vw)] max-w-full flex-none sm:w-[364px] lg:w-[384px] xl:w-[400px]"
                  aria-label="QRslice profile on a phone"
                >
                  {/* Layered ground shadow the phone actually sits on:
                      a wide violet wash under a tighter dark core. */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-10 h-14 rounded-[100%] bg-[#5738F5]/25 blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-10 bottom-12 h-9 rounded-[100%] bg-[#17142B]/35 blur-xl"
                  />
                  <div className="relative z-10 block min-h-[662px] sm:min-h-[706px] lg:min-h-[742px] xl:min-h-[772px]">
                    <PhoneFrame size="hero">
                      <PublicPageView
                        profile={sampleProfile(selectedTheme)}
                        blocks={sampleBlocks}
                        products={[]}
                        preview
                      />
                    </PhoneFrame>
                  </div>
                  <figcaption className="relative z-10 mt-9 text-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#E6E0FF] bg-white px-4 py-2 text-[13px] font-semibold tracking-tight text-[#4B4763] shadow-[0_1px_2px_rgba(23,20,43,0.06),0_12px_28px_-14px_rgba(23,20,43,0.3)]">
                      <QrCode className="h-4 w-4 text-[#5738F5]" aria-hidden="true" />
                      qrslice.com/<span className="font-bold text-[#17142B]">aaravcreates</span>
                    </span>
                  </figcaption>
                </figure>

                {/* Tool pills below xl: the floating cards, stacked cleanly
                    under the phone instead of covering its screen. */}
                <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-2 xl:hidden">
                  <Link
                    to="/tools/menu-qr-generator"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E6E0FF] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[0_1px_2px_rgba(23,20,43,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60"
                  >
                    <UtensilsCrossed className="h-4 w-4 text-[#4328D9]" aria-hidden="true" />
                    Menu QR
                  </Link>
                  <Link
                    to="/tools/google-review-qr-generator"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E6E0FF] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[0_1px_2px_rgba(23,20,43,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60"
                  >
                    <Star className="h-4 w-4 fill-[#5738F5] text-[#5738F5]" aria-hidden="true" />
                    Google Review
                  </Link>
                  <Link
                    to="/tools/upi-qr-generator"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E6E0FF] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[0_1px_2px_rgba(23,20,43,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60"
                  >
                    <IndianRupee className="h-4 w-4 text-[#4328D9]" aria-hidden="true" />
                    UPI QR
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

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

        {/* Use cases: one QR for each job, linked to the real tool */}
        <section className="qs-band-lavender section-y">
          <div className="container-app">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4328D9]">
                Built for how India scans
              </p>
              <h2 className="qs-h2 mt-2">One code on the counter. Every job done.</h2>
              <p className="mt-3 text-base text-[#4B4763]">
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
                    className="qs-card group flex flex-col p-6 transition duration-200 hover:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5738F5] text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold tracking-tight text-[#17142B]">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B4763]">
                      {item.desc}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#4328D9]">
                      {item.cta}
                      <ArrowRight
                        className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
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
                className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                onClick={() => openAuthModal("sign-up")}
              >
                Claim your free page
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="text-sm font-medium text-[#4B4763]">
                Free plan included — start there, upgrade later.
              </p>
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section className="qs-band-lavender section-y">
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
        <section className="bg-white section-y">
          <div className="container-app">
            <LiveMiniQrDemo />
          </div>
        </section>

        {/* Theme Customizer Showcase */}
        <section className="qs-band-lavender section-y">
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
                      {theme.swatches.map((swatch) => (
                        <span
                          key={swatch}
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
        <section className="qs-band-white section-y">
          <div className="container-app">
            <LiveEarningsSimulator />
          </div>
        </section>

        {/* Free Creator Tools Suite Showcase (Clean Light Cards) */}
        <section className="qs-band-lavender section-y">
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
        <section className="bg-white section-y">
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
        <section className="bg-white section-y">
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
              <div className="mx-auto max-w-3xl rounded-xl border border-[#E4DEFF] bg-[#F4F1FF] p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[#5738F5]" aria-hidden="true" />
                <p className="mt-3 font-bold text-[#17142B]">Guides are on the way</p>
                <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#4B4763]">
                  New guides will appear here as soon as they are published. Until then, the free
                  tools explain each step as you go.
                </p>
              </div>
            )}
            <div className="mt-8 text-center">
              <a
                href="/guides"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
              >
                Browse all guides
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="qs-band-lavender section-y">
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
        <section className="bg-[#5738F5] section-y">
          <div className="container-app text-center">
            <h2 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              Your next customer is already holding a phone.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/85">
              Give that scan somewhere good to land — your menu, your reviews, your UPI, your links.
              Start free, print the QR, and update the page whenever life changes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                className="h-12 rounded-lg bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
                onClick={() => openAuthModal("sign-up")}
              >
                Claim your free page
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-lg border-white/50 bg-transparent px-6 text-base font-bold text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/tools">Try the free tools first</Link>
              </Button>
            </div>
            <p className="mt-5 text-sm font-medium text-white/75">
              Free ₹0 · Pro ₹149/mo · Business ₹299/mo · 0% platform fee on UPI tips
            </p>
          </div>
        </section>
        <AdSlot placement="homepage" />
      </main>

      <MarketingFooter />
    </div>
  );
}
