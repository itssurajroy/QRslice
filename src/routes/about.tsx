import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  Download,
  Heart,
  IndianRupee,
  Link2,
  Mail,
  Palette,
  Printer,
  QrCode,
  ScanLine,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  UtensilsCrossed,
  Wrench,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { openAuthModal } from "@/components/auth/AuthModal";
import { FREE_THEMES, THEME_DEFS } from "@/lib/themes";
import { TOOL_CATEGORIES, TOOL_COUNT, getToolsByPrimaryCategory } from "@/lib/tools-catalog";
import {
  FREE_ITEMS_PER_PAGE,
  FREE_PAGES_PER_TYPE,
  HOSTED_TYPES,
  HOSTED_TYPE_META,
  scanAllowance,
} from "@/lib/hosted";
import {
  QR_DESTINATION_META,
  QR_PRINT_FORMATS,
  QR_PRINT_FORMAT_META,
  QR_PRODUCT_TYPES,
  QR_PRODUCT_META,
  dynamicQrLimit,
} from "@/lib/qr-assignments";
import { PLANS } from "@/lib/plans";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";
import { SectionArt } from "@/components/illustrations/SectionArt";

export const Route = createFileRoute("/about")({
  head: () =>
    buildPageHead({
      title: "About QRslice — Built for Creators in India",
      description:
        "What QRslice is for: link-in-bio pages with 0% platform fee, UPI support, QR codes, and audience data you can export.",
      path: "/about",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
      ],
    }),
  component: AboutPage,
});

// Every number on this page is derived from the same registries the
// product itself reads (tools catalog, hosted page types, theme
// registry, plan definitions), so the copy cannot drift from what
// actually ships. No user counts, ratings, or testimonials: we do
// not publish numbers we cannot show you in the product.
const TOOL_CATEGORY_COUNT = TOOL_CATEGORIES.filter((c) => c.id !== "all").length;

const HERO_FACTS = [
  { value: `${TOOL_COUNT}`, label: `free QR tools in ${TOOL_CATEGORY_COUNT} categories` },
  { value: `${HOSTED_TYPES.length}`, label: "hosted page types on your link" },
  {
    value: `${THEME_DEFS.length}`,
    label: `page themes, ${FREE_THEMES.length} of them free`,
  },
  { value: "0%", label: "platform fee on UPI tips, every plan" },
  { value: "₹0", label: "to start — Pro ₹149/mo, Business ₹299/mo" },
];

const PILLARS = [
  {
    icon: Link2,
    art: "link-bio" as const,
    title: "A link-in-bio page that earns",
    desc: "One mobile page at qrslice.com/yourname for every link you share — videos, socials, bookings, a WhatsApp button, and a UPI support block that pays your UPI ID directly. No wallet in between, no payout queue, and no percentage taken out of a tip.",
    points: [
      "Up to 100 links and buttons on every plan, Free included",
      "UPI tips at 0% platform fee — the money never sits with QRslice",
      "Media kit, email lead capture, and analytics as you grow",
    ],
    href: "/features",
    cta: "See link-in-bio features",
  },
  {
    icon: Wrench,
    art: "qr-standee" as const,
    title: `${TOOL_COUNT} free QR tools`,
    desc: `Generators for links, WiFi, WhatsApp, UPI, menus, reviews and more, plus a QR scanner and safety checker — ${TOOL_COUNT} tools across ${TOOL_CATEGORY_COUNT} categories, built for the codes Indian shops, creators, and offices actually print. The basics need no account.`,
    points: [
      "QR generators for social, Google, payments, hospitality, and apps",
      "Scanner and safety checker that decode in your browser",
      "Creator calculators and caption, hashtag, and invoice helpers",
    ],
    href: "/tools",
    cta: "Browse the free tools",
  },
  {
    icon: Store,
    art: "menu-phone" as const,
    title: "Hosted pages and printed QR for offline",
    desc: `A QR on a table, counter, or packaging should open something useful, not a dead PDF. QRslice hosts ${HOSTED_TYPES.length} page types on your own link — menu, services, pay, offers, WiFi and more — and dynamic printed codes whose destination you can change after printing, without reprinting the standee.`,
    points: [
      "Menu, services, pay, contact, WiFi, offers, event, feedback, booking",
      "Printed standees, cards, and stickers you assign and re-assign",
      "Scan counts per code, so you know which table or counter works",
    ],
    href: "/features",
    cta: "See hosted pages and dynamic QR",
  },
];

const PAGE_BULLETS = [
  {
    title: "Links, blocks, and socials",
    desc: "Up to 100 links and buttons, text and header blocks, a clean social icons bar, and a WhatsApp button. Paid plans add price-list blocks, email capture, and video and audio embeds.",
  },
  {
    title: "UPI support with 0% fee",
    desc: "A support button opens the visitor's own UPI app, pointed at your UPI ID, with preset amounts or a custom amount. QRslice is not in the payment path, so there is nothing to withdraw and no commission to lose.",
  },
  {
    title: "A media kit brands can open",
    desc: "On Pro and Business, qrslice.com/yourname/media-kit shows your bio, niche tags, rate card, and 30-day view and click counts in one live link — no stale PDF screenshots.",
  },
  {
    title: "Counts you can export",
    desc: "Free shows basic view and click counts for the last 7 days. Pro and Business add full analytics with charts and CSV export, and email leads you collect export to CSV too. Your audience data leaves with you.",
  },
  {
    title: "A QR for every surface",
    desc: "Every page comes with its own QR code: a standard 512px PNG download on Free, high-resolution export with custom colours on Pro, and 300 DPI standee exports for print.",
  },
];

const WHO_FOR = [
  {
    icon: Sparkles,
    art: "link-bio" as const,
    title: "Creators and streamers",
    desc: "One link for every platform, UPI tips that arrive whole, a media kit for brand deals, and email capture so your audience is not rented from an algorithm. Start on Free; Pro is built for this.",
    uses: ["Link in bio", "UPI tip jar", "Media kit", "Email leads"],
  },
  {
    icon: UtensilsCrossed,
    art: "menu-phone" as const,
    title: "Restaurants, cafes, and dhabas",
    desc: "A hosted menu you can edit when prices change, a pay page for UPI, guest WiFi without shouting the password, and a feedback form that lands in your dashboard. Print one standee per table and update the menu behind it.",
    uses: ["Hosted menu", "Pay page", "Guest WiFi", "Feedback form"],
  },
  {
    icon: Store,
    art: "review-stars" as const,
    title: "Shops and local businesses",
    desc: "Services and price lists, offers and coupon codes, a contact card with a downloadable vCard, and printed QR codes for the counter — menu, Google review, UPI payment, Instagram — that you can re-point any time.",
    uses: ["Services & prices", "Offers", "Review QR", "Counter standees"],
  },
  {
    icon: Briefcase,
    art: "media-kit" as const,
    title: "Freelancers and professionals",
    desc: "A page that works like a visiting card and a booking desk: portfolio links, services with prices, an appointment request form you confirm manually, and a contact page people can save in one tap.",
    uses: ["Portfolio links", "Booking requests", "Contact card", "Event page"],
  },
];

const STEPS = [
  {
    title: "Claim your name",
    desc: "Create a free account, confirm your email, and pick your username. Your page lives at qrslice.com/yourname — that one link goes in every bio.",
  },
  {
    title: "Build the page",
    desc: "Add links, pick a theme with a live phone preview, drop in your UPI ID and WhatsApp number, and add hosted pages like a menu or services list if you need them.",
  },
  {
    title: "Share it online and offline",
    desc: "Paste the link in your bios, and download the page QR for posters, packaging, video outros, or a counter standee. Printed dynamic codes can be re-pointed later.",
  },
  {
    title: "Watch the counts, keep the data",
    desc: "See views, clicks, and scans as simple counts. Export leads and analytics to CSV on paid plans, and change anything on the page without changing the link or the print.",
  },
];

const PRINCIPLES = [
  {
    art: "upi-payment" as const,
    title: "No platform commission",
    desc: "QRslice does not take a percentage of creator UPI tips. Tips go directly from a visitor's UPI app to the creator's UPI ID — on Free, Pro, and Business alike. We earn from subscriptions, not from skimming your support.",
  },
  {
    art: "link-bio" as const,
    title: "Built for mobile and UPI",
    desc: "Pages are designed for phone screens first, because that is where bios get tapped and QR codes get scanned. UPI deep-links, WhatsApp buttons, and printable QR codes are first-class, not afterthoughts bolted onto a desktop tool.",
  },
  {
    art: "analytics" as const,
    title: "Portable audience data",
    desc: "View counts, link clicks, and collected email leads belong to your account and can be exported to CSV from the dashboard. If you ever leave, your list and your numbers leave with you.",
  },
];

const VALUES = [
  {
    icon: Heart,
    title: "Clear pricing",
    desc: "Free ₹0, Pro ₹149/mo, Business ₹299/mo, with annual plans that save 20%. Upgrade only when you need more; cancel from your dashboard.",
  },
  {
    icon: Zap,
    title: "Fast pages",
    desc: "No ad pop-ups on your page. Visitors reach your links, menu, or UPI button quickly, even on a mid-range phone and a patchy connection.",
  },
  {
    icon: Shield,
    title: "Your data",
    desc: "Your contact lists, leads, and analytics live inside your dashboard with CSV export whenever you need a backup. Delete your account and it is gone.",
  },
  {
    icon: Users,
    title: "Quick setup",
    desc: "Claim a handle, pick a theme, add links, publish. The dashboard checklist walks you through the first links, a UPI ID, and sharing your QR.",
  },
];

const TRUST_POINTS = [
  {
    icon: BarChart3,
    title: "Counts-only analytics",
    desc: "Analytics are counts — page views, link clicks, QR scans — so you can see what works without building profiles of the people who visited. That is the whole design, not a settings toggle.",
  },
  {
    icon: ScanLine,
    title: "Menu OCR runs in your browser",
    desc: `Photograph a printed menu and the scan that turns it into draft items runs on your device; you review and edit every item before anything is saved or published. Free includes ${scanAllowance("free")} scans, paid plans ${scanAllowance("pro")}.`,
  },
  {
    icon: ShieldCheck,
    title: "Scanner decodes locally",
    desc: "The free QR scanner and safety checker decode codes in your browser and preview the destination before you open it, so checking a suspicious code does not mean visiting it blind.",
  },
  {
    icon: IndianRupee,
    title: "Tips never touch us",
    desc: "A UPI tip goes from the supporter's app straight to your UPI ID. QRslice never holds the money, which also means tip refunds stay between you and the supporter — we cannot refund what we never received.",
  },
  {
    icon: Download,
    title: "Export, then decide",
    desc: "Email leads, analytics, and billing receipts export to CSV from the dashboard. Paid features stop at the end of a cancelled period, but your page and basic QR keep working on Free.",
  },
  {
    icon: Shield,
    title: "Published means published by you",
    desc: "A guest WiFi password shows only if you publish it. Feedback and booking forms land in your dashboard inbox, and bookings are requests you confirm manually — nothing is auto-booked in your name.",
  },
];

const ABOUT_FAQS = [
  {
    q: "Is QRslice only a link-in-bio tool?",
    a: `That is where it starts, not where it ends. Alongside the link-in-bio page you get ${TOOL_COUNT} free QR tools, ${HOSTED_TYPES.length} hosted page types (menu, services, pay, contact, WiFi, offers, event, feedback, booking), and dynamic printed QR codes for shops that can be re-pointed after printing.`,
  },
  {
    q: "What is actually free?",
    a: `A public page with up to 100 links, ${FREE_THEMES.length} classic themes, a UPI payment block and WhatsApp button, basic view and click counts, a 512px page QR with PNG download, hosted pages (${FREE_PAGES_PER_TYPE} per type, up to ${FREE_ITEMS_PER_PAGE} items each), and the free tools. No card is needed to start.`,
  },
  {
    q: "How does QRslice make money if UPI tips are 0% fee?",
    a: "Subscriptions. Pro is ₹149/month (₹1,430/year) and Business is ₹299/month (₹2,870/year), paid by UPI. Tips are between your supporter and you; taking a cut of them would make the product worse at the one job it exists for.",
  },
  {
    q: "I run a shop. What would I print?",
    a: "A standee, card, or sticker with a dynamic QR code — for your menu, Google review link, UPI payment, WiFi, or Instagram. You claim the printed code with its PIN, point it at a destination, and change that destination later without reprinting. Free manages 1 claimed code, Pro 10, Business 50.",
  },
  {
    q: "Can I use my own domain?",
    a: "Yes, on Business: your page can live on your own domain with SSL, alongside up to 3 creator pages, dynamic short links and redirect rules, and the countdown block.",
  },
  {
    q: "What happens if I cancel a paid plan?",
    a: "Cancellation stops renewal from Dashboard > Settings > Billing. Paid features stay active until the end of the current period, then the account returns to Free — your page, links, and basic QR keep working. Export anything you need first, such as leads or receipts.",
  },
];

function SectionHeading({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-12 max-w-3xl">
      <h2 className="qs-h2">{title}</h2>
      {desc ? (
        <p className="mt-4 text-base leading-relaxed text-[#4B4763] md:text-lg">{desc}</p>
      ) : null}
    </div>
  );
}

function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-[#17142B] antialiased selection:bg-[#EEEAFE] selection:text-[#4328D9] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero: what QRslice is, in one screen */}
        <section className="bg-[#F4F1FF] pt-14 pb-16 md:pt-20 md:pb-20">
          <div className="container-app">
            <div className="max-w-3xl">
              <h1 className="qs-display">One link and one QR for everything you do</h1>
              <p className="mt-6 text-base leading-relaxed text-[#4B4763] md:text-lg">
                QRslice is a link-in-bio and QR platform built for India. Creators get a page for
                their links with UPI support at 0% platform fee. Restaurants and shops get hosted
                menus, pay pages, and printed QR codes they can update after printing. And anyone
                can use {TOOL_COUNT} free QR tools — generators, a scanner, a safety checker, and
                creator calculators — without an account for the basics.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#4B4763] md:text-lg">
                The idea is simple: the link in your bio and the QR on your counter should open the
                same living page, priced in rupees, payable by UPI, and honest about what is free.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button
                  type="button"
                  size="lg"
                  className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-lg border border-[#E4DEFF] bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                >
                  <Link to="/tools">Try the free tools</Link>
                </Button>
              </div>
            </div>

            <dl className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {HERO_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="flex flex-col rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <dt className="order-2 mt-2 block text-sm leading-relaxed text-[#4B4763]">
                    {fact.label}
                  </dt>
                  <dd className="order-1 text-3xl font-bold tracking-tight text-[#4328D9]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* The three parts of the product */}
        <section className="bg-white section-y">
          <div className="container-app">
            <SectionHeading
              title="Three products that work as one"
              desc="A page people tap, tools people use every day, and printed codes that keep working after the ink dries. Each part stands on its own; together they cover the online bio and the offline counter."
            />
            <div className="grid gap-6 lg:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <article
                    key={pillar.title}
                    className="flex flex-col rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-[#17142B]">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#4B4763]">{pillar.desc}</p>
                    <ul className="mt-5 space-y-2.5">
                      {pillar.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-sm font-medium text-[#17142B]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <SectionArt kind={pillar.art} className="mt-6 h-36 w-full" />
                    <Link
                      to={pillar.href}
                      className="mt-auto inline-flex items-center gap-1.5 pt-7 text-sm font-bold text-[#4328D9] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                    >
                      {pillar.cta}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Link in bio, in detail, with real theme swatches */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <SectionHeading
              title="The page behind the link"
              desc={`Your page is a mobile-first home for everything you share, in ${THEME_DEFS.length} themes — ${FREE_THEMES.length} classic themes free, the animated and bold set on Pro. These are the real swatches from the theme registry, exactly as they render on a live page.`}
            />
            <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
              <ul className="space-y-4">
                {PAGE_BULLETS.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <h3 className="text-base font-bold tracking-tight text-[#17142B]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4B4763]">{item.desc}</p>
                  </li>
                ))}
              </ul>

              <div>
                <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#17142B]">
                    <Palette className="h-4 w-4 text-[#4328D9]" aria-hidden="true" />
                    {THEME_DEFS.length} themes, {FREE_THEMES.length} free
                  </div>
                  <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {THEME_DEFS.map((theme) => (
                      <li
                        key={theme.id}
                        className="rounded-lg border border-[#E4DEFF] bg-white p-3"
                      >
                        <span className="flex gap-1.5" aria-hidden="true">
                          {theme.swatches.map((swatch) => (
                            <span
                              key={swatch}
                              className="h-9 flex-1 rounded-lg border border-black/5"
                              style={{ backgroundColor: swatch }}
                            />
                          ))}
                        </span>
                        <span className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-[#17142B]">
                            {theme.name}
                          </span>
                          <span className="flex-none text-[10px] font-bold uppercase tracking-wide text-[#4328D9]">
                            {theme.pro ? "Pro" : "Free"}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 text-sm leading-relaxed text-[#4B4763]">
                    Free is deliberately generous: every classic theme is included, and your page QR
                    downloads as a 512px PNG with a QRslice watermark. Pro removes the branding,
                    adds custom background colour, high-resolution QR export in your colours, and
                    300 DPI standee files.
                  </p>
                </div>

                {/* Sample page preview, labelled as a sample */}
                <div className="mt-6 rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] font-bold text-[#4328D9]">
                      DC
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#17142B]">
                        Demo Creator{" "}
                        <span className="text-xs font-semibold text-[#4B4763]">(sample)</span>
                      </div>
                      <div className="text-xs text-[#4B4763]">qrslice.com/demo_creator</div>
                    </div>
                    <span className="ml-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEEAFE]">
                      <QrCode className="h-9 w-9 text-[#17142B]" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-5 space-y-2.5" aria-hidden="true">
                    {["Latest video", "Book a call", "Support via UPI — 0% fee"].map((item) => (
                      <div
                        key={item}
                        className="flex items-center justify-between rounded-lg border border-[#E4DEFF] bg-[#F4F1FF] px-5 py-3.5 text-sm font-bold text-[#17142B]"
                      >
                        <span>{item}</span>
                        <ArrowRight className="h-4 w-4 text-[#4328D9]" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Free tools, by category, counts derived from the catalog */}
        <section className="bg-white section-y">
          <div className="container-app">
            <SectionHeading
              title={`${TOOL_COUNT} tools in ${TOOL_CATEGORY_COUNT} categories`}
              desc="Every tool below is live and free to open. Counts are each category's primary tools from the same catalog that powers the tools directory, so they always add up to the real total."
            />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {TOOL_CATEGORIES.filter((category) => category.id !== "all").map((category) => {
                const tools = getToolsByPrimaryCategory(category.id);
                return (
                  <article
                    key={category.id}
                    className="flex flex-col rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold tracking-tight text-[#17142B]">
                        {category.label}
                      </h3>
                      <span className="flex-none text-xs font-bold tabular-nums text-[#4B4763]">
                        {tools.length} tools
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">
                      {category.description}
                    </p>
                    <ul className="mt-4 space-y-1">
                      {tools.slice(0, 4).map((tool) => (
                        <li key={tool.id}>
                          <Link
                            to={tool.href}
                            className="inline-flex min-h-9 items-center text-sm font-bold text-[#4328D9] transition-colors duration-200 hover:text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                          >
                            {tool.name}
                          </Link>
                        </li>
                      ))}
                      {tools.length > 4 ? (
                        <li className="flex min-h-9 items-center text-sm font-semibold text-[#4B4763]">
                          +{tools.length - 4} more
                        </li>
                      ) : null}
                    </ul>
                  </article>
                );
              })}
            </div>
            <div className="mt-10">
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-lg border border-[#E4DEFF] bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              >
                <Link to="/tools">
                  View all {TOOL_COUNT} tools
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Hosted pages: the nine types, from the registry */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <SectionHeading
              title={`${HOSTED_TYPES.length} page types on your own link`}
              desc={`Hosted pages live under your username — qrslice.com/yourname/menu, /services, /pay and so on — so one printed QR can open exactly the right page. Free includes ${FREE_PAGES_PER_TYPE} page of each type with up to ${FREE_ITEMS_PER_PAGE} items; Pro and Business make pages and items unlimited and remove the footer branding.`}
            />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {HOSTED_TYPES.map((type) => {
                const meta = HOSTED_TYPE_META[type];
                return (
                  <article
                    key={type}
                    className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-bold tracking-tight text-[#17142B]">
                        {meta.label}
                      </h3>
                      <code className="flex-none rounded-lg bg-[#EEEAFE] px-2 py-1 text-[11px] font-bold text-[#4328D9]">
                        /yourname/{meta.path}
                      </code>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">{meta.tagline}</p>
                  </article>
                );
              })}
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                  <ScanLine className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  From a photo of your menu to a hosted menu
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">
                  Scan a printed menu and QRslice drafts the categories, items, prices, and veg /
                  non-veg marks for you to review. The scan runs in your browser, nothing is
                  published until you approve the list, and editing a price later takes seconds —
                  the QR on the table never changes.
                </p>
              </div>
              <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                  <Mail className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  Forms that land in your inbox
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">
                  Feedback ratings and appointment requests from your hosted pages arrive in your
                  dashboard inbox. Bookings are requests you confirm manually — QRslice never
                  auto-books a slot or promises a customer something in your name.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic assignable printed QR for shops */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-14">
              <div>
                <SectionHeading
                  title="Print once. Change where it points, any time."
                  desc="A normal QR code freezes its destination at print time. A QRslice dynamic code points at a short QRslice link, so the standee on your counter can open today's menu, this month's offer, or a new UPI ID — without reprinting anything."
                />
                <ol className="space-y-4">
                  {[
                    {
                      title: "Get the printed code",
                      desc: "Standees, counter cards, and stickers are printed with a unique code and a claim PIN on the back label. The code itself never changes.",
                    },
                    {
                      title: "Claim it with the PIN",
                      desc: "The buyer claims the code into their QRslice account with the PIN. Until then it opens nothing of yours; after claiming, only your account manages it.",
                    },
                    {
                      title: "Point it where you need",
                      desc: "Assign a hosted page, your profile, a Google review link, Instagram, a UPI ID, or any https link. Change the destination whenever the offer, menu, or handle changes.",
                    },
                    {
                      title: "See the scans, pause when needed",
                      desc: `Scan counts are kept per code, and a code can be paused without losing its destination. Free manages ${dynamicQrLimit("free")} claimed code, Pro ${dynamicQrLimit("pro")}, Business ${dynamicQrLimit("business")}.`,
                    },
                  ].map((step, index) => (
                    <li key={step.title} className="flex items-start gap-4">
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#5738F5] text-base font-bold text-white">
                        {index + 1}
                      </span>
                      <span>
                        <span className="block text-base font-bold text-[#17142B]">
                          {step.title}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-[#4B4763]">
                          {step.desc}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-6">
                {/* Standee mock, built in code and labelled as a sample */}
                <div className="rounded-xl border border-[#E4DEFF] bg-[#F4F1FF] p-6 shadow-card">
                  <div className="mx-auto max-w-xs rounded-xl border border-[#E4DEFF] bg-white p-6 text-center shadow-card">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#4328D9]">
                      Our menu
                    </p>
                    <p className="mt-1 text-xl font-bold tracking-tight text-[#17142B]">
                      Scan for Menu
                    </p>
                    <span className="mx-auto mt-4 flex h-32 w-32 items-center justify-center rounded-xl bg-[#EEEAFE]">
                      <QrCode className="h-24 w-24 text-[#17142B]" aria-hidden="true" />
                    </span>
                    <p className="mt-4 text-xs font-semibold text-[#4B4763]">
                      Point your camera at the code to see the menu
                    </p>
                    <p className="mt-3 text-[11px] font-bold text-[#4328D9]">
                      Sample standee — yours carries your code
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                  <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                    <Printer className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                    What shops print
                  </h3>
                  <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">
                    {QR_PRODUCT_TYPES.map((type) => (
                      <li
                        key={type}
                        className="border-t border-[#EEEAFE] py-2.5 text-sm font-semibold text-[#17142B]"
                      >
                        {QR_PRODUCT_META[type].headline}
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-5 space-y-2.5">
                    {QR_PRINT_FORMATS.map((format) => (
                      <div
                        key={format}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                      >
                        <dt className="font-bold text-[#17142B]">
                          {QR_PRINT_FORMAT_META[format].label}
                        </dt>
                        <dd className="text-[#4B4763]">{QR_PRINT_FORMAT_META[format].sizes}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 text-sm leading-relaxed text-[#4B4763]">
                    Destinations a code can point at:{" "}
                    {Object.values(QR_DESTINATION_META)
                      .map((destination) => destination.label.toLowerCase())
                      .join(", ")}
                    . Your free profile QR always points at your page; if you change your username,
                    reprint that one.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Who it is for */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <SectionHeading
              title="Built for the way India shares"
              desc="A bio link, a WhatsApp number, a UPI ID, and a QR on the counter — that is how customers actually reach a creator or a shop here. QRslice is shaped around those four things."
            />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {WHO_FOR.map((audience) => {
                const Icon = audience.icon;
                return (
                  <article
                    key={audience.title}
                    className="flex flex-col rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold tracking-tight text-[#17142B]">
                      {audience.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{audience.desc}</p>
                    <SectionArt kind={audience.art} className="mt-5 h-32 w-full" />
                    <p className="mt-auto pt-5 text-sm font-semibold text-[#4B4763]">
                      {audience.uses.join(" · ")}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-white section-y">
          <div className="container-app">
            <SectionHeading title="From sign-up to scanned, in four steps" />
            <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#5738F5] text-base font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-[#17142B]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing philosophy */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <SectionHeading
              title="Priced in rupees, paid by UPI, free where it counts"
              desc="Most link-in-bio tools price in dollars and take a cut of your tips. QRslice does the opposite: a genuinely useful Free plan, flat rupee subscriptions for the extras, and 0% platform fee on UPI tips on every plan — because a tip is support, not a transaction to tax."
            />
            <div className="grid gap-6 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`flex flex-col rounded-xl bg-white p-6 shadow-card ${
                    plan.id === "pro" ? "ring-2 ring-[#5738F5]" : "border border-[#E4DEFF]"
                  }`}
                >
                  <h3 className="text-lg font-bold tracking-tight text-[#17142B]">{plan.name}</h3>
                  <p className="mt-3 text-4xl font-bold tracking-tight text-[#17142B]">
                    {plan.price}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#4B4763]">
                    {plan.id === "free"
                      ? "Free forever, no card needed"
                      : `or ${plan.annualFormatted}`}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm font-medium text-[#17142B]"
                      >
                        <Check
                          className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button
                asChild
                className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
              >
                <Link to="/pricing">
                  Compare plans in detail
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <p className="max-w-xl text-sm leading-relaxed text-[#4B4763]">
                Cancel any time from your dashboard; paid features run to the end of the period you
                paid for, then your page continues on Free. No surprise commission, no payout
                thresholds, no dollar conversion.
              </p>
            </div>
          </div>
        </section>

        {/* Principles and values */}
        <section className="bg-white section-y">
          <div className="container-app">
            <SectionHeading title="Three principles" />
            <div className="grid gap-6 lg:grid-cols-3">
              {PRINCIPLES.map((item) => (
                <article
                  key={item.title}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <SectionArt kind={item.art} className="mb-5 h-32 w-full" />
                  <h3 className="text-lg font-bold tracking-tight text-[#17142B]">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4B4763]">{item.desc}</p>
                </article>
              ))}
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <article
                    key={val.title}
                    className="rounded-xl border border-[#E4DEFF] bg-[#F4F1FF] p-6"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#4328D9]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold tracking-tight text-[#17142B]">{val.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{val.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Privacy and trust */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <SectionHeading
              title="What we collect, and what we deliberately do not"
              desc="Trust claims are easy to print and hard to check, so these are written to match how the product is actually built. The full detail is in the Privacy Policy; the short version is below."
            />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {TRUST_POINTS.map((point) => {
                const Icon = point.icon;
                return (
                  <article
                    key={point.title}
                    className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold tracking-tight text-[#17142B]">
                      {point.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{point.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white section-y">
          <div className="container-app">
            <SectionHeading
              title="About QRslice, answered plainly"
              desc="More answers live in the Help Centre, including billing, cancellation, and account deletion."
            />
            <div className="grid gap-6 lg:grid-cols-2">
              {ABOUT_FAQS.map((faq) => (
                <article
                  key={faq.q}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card"
                >
                  <h3 className="text-base font-bold tracking-tight text-[#17142B]">{faq.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{faq.a}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contact CTA */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <div className="rounded-xl bg-[#5738F5] px-6 py-12 text-center shadow-card sm:px-10 md:py-16">
              <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Start free, or ask us anything first
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#DDD3FF]">
                Claim your name and publish a page in minutes, try a free tool with no account, or
                write to us about plans, printed QR for your shop, billing, or privacy — pick the
                category on the contact form and it reaches the right place.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Button
                  type="button"
                  size="lg"
                  className="h-12 rounded-lg bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-lg border border-white/60 bg-transparent px-6 text-base font-bold text-white hover:bg-white/10 hover:text-white"
                >
                  <Link to="/contact">Contact us</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-lg border border-white/60 bg-transparent px-6 text-base font-bold text-white hover:bg-white/10 hover:text-white"
                >
                  <Link to="/help">Visit the Help Centre</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
