import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  IndianRupee,
  FileText,
  Mail,
  QrCode,
  ArrowRight,
  Check,
  ScanLine,
  ShieldCheck,
  Store,
} from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { openAuthModal } from "@/components/auth/AuthModal";
import { FREE_THEMES, THEME_DEFS } from "@/lib/themes";
import { POPULAR_TOOLS, TOOL_COUNT } from "@/lib/tools-catalog";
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
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";
import { SectionArt } from "@/components/illustrations/SectionArt";

export const Route = createFileRoute("/features")({
  head: () =>
    buildPageHead({
      title: "Features — Link in Bio, UPI Tips & QR Codes | QRslice",
      description:
        "Explore QRslice: a customizable link in bio, direct UPI support with 0% platform fee on tips, media kit, email lead capture, and high-resolution QR codes.",
      path: "/features",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
        ]),
      ],
    }),
  component: FeaturesPage,
});

function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white text-[#17142B] antialiased selection:bg-[#EEEAFE] selection:text-[#4328D9] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <MarketingNav />

      {/* Hero Section */}
      <main id="main-content" tabIndex={-1}>
        <section className="bg-[#F4F1FF] pt-14 pb-16 md:pt-20 md:pb-20 text-center">
          <div className="container-app">
            <h1 className="qs-display">Features</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4B4763] md:text-lg">
              One page for your links, media kit, and UPI support. 0% platform fee on tips.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Button
                type="button"
                size="lg"
                className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                onClick={() => openAuthModal("sign-up")}
              >
                Start free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-lg border border-[#E4DEFF] bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              >
                <Link to="/pricing">See pricing</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Feature 1: Link in Bio */}
        <section className="bg-white section-y">
          <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="qs-h2">Your links on one page</h2>
              <p className="mt-4 text-base text-muted-foreground leading-relaxed">
                Videos, podcasts, and socials on one mobile page.
              </p>

              <ul className="mt-7 space-y-3.5 text-[15px] font-medium text-[#17142B]">
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>
                    Up to 100 links and buttons, plus headers and price-list blocks on paid plans
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>YouTube video and Spotify audio embeds on paid plans</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Clean social icons bar for Instagram, YouTube, X, and LinkedIn</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Themes with a live phone preview as you edit</span>
                </li>
              </ul>

              <div className="mt-8">
                <Button
                  type="button"
                  className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                </Button>
              </div>
            </div>

            {/* Clean Vector Preview Card */}
            <div className="relative w-full overflow-hidden rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-4 shadow-card">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9] font-bold">
                  DC
                </div>
                <div>
                  <div className="text-sm font-bold text-foreground">
                    Demo Creator{" "}
                    <span className="ml-1 text-xs font-semibold text-[#4B4763]">(sample)</span>
                  </div>
                  <div className="text-xs text-muted-foreground">qrslice.com/demo_creator</div>
                </div>
              </div>
              <div className="space-y-2.5">
                {["Latest YouTube Video", "Latest Podcast Episode", "Book a Call"].map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-lg border border-[#E4DEFF] bg-[#F4F1FF] px-5 py-4 text-sm font-bold text-[#17142B]"
                  >
                    <span>{item}</span>
                    <ArrowRight className="h-4 w-4 text-primary" />
                  </div>
                ))}
              </div>
              <SectionArt kind="link-bio" className="h-40 w-full" />
            </div>
          </div>
        </section>

        {/* Feature 2: UPI Tip Jar */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
            {/* Clean Vector UPI Preview Card */}
            <div className="order-2 lg:order-1 relative w-full overflow-hidden rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-4 text-[#17142B] shadow-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  UPI Support (Demo)
                </div>
              </div>
              {[
                { title: "Support with ₹100", price: "₹100" },
                { title: "Support with ₹250", price: "₹250" },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-lg bg-[#EEEAFE] p-4 sm:p-5"
                >
                  <div>
                    <div className="text-sm font-bold text-foreground">{item.title}</div>
                    <div className="text-xs text-muted-foreground">Straight to your UPI ID</div>
                  </div>
                  <span className="text-sm font-bold text-[#4328D9]">{item.price}</span>
                </div>
              ))}
              <SectionArt kind="upi-payment" className="h-40 w-full" />
            </div>

            <div className="order-1 lg:order-2">
              <h2 className="qs-h2">Tips go straight to you</h2>
              <p className="mt-4 text-base font-medium text-[#4B4763] leading-relaxed">
                The button opens your visitor&apos;s UPI app, pointed at your UPI ID.
              </p>

              <ul className="mt-7 space-y-3.5 text-[15px] font-medium text-[#17142B]">
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>0% platform fee on every plan</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>QRslice never holds your money in a platform wallet</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Custom tip amounts with 1-tap quick preset buttons</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>No payout queue</span>
                </li>
              </ul>

              <div className="mt-8">
                <Button
                  type="button"
                  className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Feature 3: Auto-Updating Media Kit */}
        <section className="bg-white section-y">
          <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="min-w-0">
              <h2 className="qs-h2">Media kit</h2>
              <p className="mt-4 text-base text-muted-foreground leading-relaxed">
                Share a live link at{" "}
                <code className="rounded bg-lavender px-1.5 py-0.5 text-xs font-bold text-violet-ink break-all">
                  qrslice.com/username/media-kit
                </code>{" "}
                with your 30-day views, link clicks, and rate card in one place.
              </p>

              <ul className="mt-7 space-y-3.5 text-[15px] font-medium text-[#17142B]">
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>30-day profile views and link engagement counts</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Audience stats across Instagram, YouTube, X, and LinkedIn</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Creator bio, niche tags, and rate card for agencies</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                    aria-hidden="true"
                  />
                  <span>Print-ready one-sheet PDF layout for brand marketing teams</span>
                </li>
              </ul>

              <div className="mt-8">
                <Button
                  type="button"
                  className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                </Button>
              </div>
            </div>

            {/* Clean Media Kit Preview Card */}
            <div className="relative w-full overflow-hidden rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-4 shadow-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  Media Kit Layout (Demo)
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-pale p-4">
                  <div className="text-xs text-muted-foreground">30-Day Views</div>
                  <div className="mt-1 text-lg font-bold text-[#17142B]">Live count</div>
                </div>
                <div className="rounded-lg border border-border bg-pale p-4">
                  <div className="text-xs text-muted-foreground">Click Rate</div>
                  <div className="mt-1 text-lg font-bold text-[#17142B]">Auto-tracked</div>
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background p-4 text-xs text-muted-foreground">
                Rate card, creator bio, and social links formatted for brand outreach.
              </div>
              <SectionArt kind="media-kit" className="h-40 w-full" />
            </div>
          </div>
        </section>

        {/* Feature 4: Lead Capture & QR Tech */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <div className="mb-12 max-w-2xl">
              <h2 className="qs-h2">Email capture and QR codes</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Email Capture Card */}
              <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card flex flex-col justify-between">
                <div>
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-[#17142B]">
                    Email capture (Pro)
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    Collect emails on your page and export them to CSV.
                  </p>
                </div>

                <div className="mt-6 rounded-lg border border-border bg-pale/30 p-4">
                  <div className="text-xs font-semibold text-foreground mb-2">
                    Subscriber lead form <span className="font-bold text-[#4328D9]">(sample)</span>
                  </div>
                  <div className="flex gap-2" aria-hidden="true">
                    <div className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                      creator@example.com
                    </div>
                    <div className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">
                      Join
                    </div>
                  </div>
                </div>
              </div>

              {/* QR codes */}
              <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card flex flex-col justify-between overflow-hidden">
                <div>
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-[#17142B]">QR codes</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    Every page has a QR code. Free downloads are 512px PNG; Pro adds high-res export
                    and custom colours.
                  </p>
                </div>

                <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#EEEAFE] p-6">
                  <SectionArt kind="qr-standee" className="h-44 w-full max-w-sm" />
                  <span className="text-xs font-bold text-[#5738F5]">
                    Sample — yours is made from your page link
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-4">
                  <div className="text-xs">
                    <div className="font-bold text-foreground">Custom QR colours (Pro)</div>
                    <div className="text-muted-foreground">High-res PNG export</div>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-lg border border-[#E4DEFF] bg-white px-5 text-sm font-bold text-[#4328D9] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                  >
                    <Link to="/tools/qr-generator">Try the generator</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Theme gallery: real registry swatches, Free vs Pro as gated */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="qs-h2">
                  {`${THEME_DEFS.length} themes, ${FREE_THEMES.length} of them free`}
                </h2>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B4763]">
                  Every classic theme is on Free. Pro adds the animated and bold set, plus a custom
                  background colour.
                </p>
              </div>
              <Button
                type="button"
                className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                onClick={() => openAuthModal("sign-up")}
              >
                Start free
              </Button>
            </div>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {THEME_DEFS.map((theme) => (
                <li
                  key={theme.id}
                  className="rounded-xl border border-[#E4DEFF] bg-white p-4 shadow-card"
                >
                  <span className="flex gap-1.5" aria-hidden="true">
                    {theme.swatches.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-10 flex-1 rounded-xl border border-black/5"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </span>
                  <span className="mt-3 flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-[#17142B]">{theme.name}</span>
                    <span className="flex-none text-[11px] font-bold uppercase tracking-wide text-[#4328D9]">
                      {theme.pro ? "Pro" : "Free"}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-[#4B4763]">
                    {theme.tagline}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Free tools strip */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="qs-h2">{`${TOOL_COUNT} free tools, no account for the basics`}</h2>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B4763]">
                  QR generators, a scanner, and creator calculators that run in your browser.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="group h-12 rounded-lg border border-[#E4DEFF] bg-white px-6 text-base font-bold text-[#4328D9] transition-colors duration-200 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
              >
                <Link to="/tools">
                  {`View all ${TOOL_COUNT} tools`}
                  <ArrowRight
                    className="ml-2 h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {POPULAR_TOOLS.slice(0, 8).map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.id}
                    to={tool.href}
                    className="group flex flex-col rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card transition duration-200 hover:border-[#5738F5]/50 focus-visible:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9] transition-colors duration-200 group-hover:bg-[#5738F5] group-hover:text-white group-focus-visible:bg-[#5738F5] group-focus-visible:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="mt-4 text-base font-bold text-[#17142B] transition-colors duration-200 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9]">
                      {tool.name}
                    </span>
                    <span className="mt-1 text-sm leading-relaxed text-[#4B4763]">
                      {tool.tagline}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-[#4328D9]">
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
          </div>
        </section>
        {/* Hosted pages: nine types on the creator's own link */}
        <section className="bg-white section-y">
          <div className="container-app">
            <div className="mb-12 max-w-3xl">
              <h2 className="qs-h2">{`${HOSTED_TYPES.length} extra pages on your link`}</h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B4763]">
                A menu, price list, pay page, or booking form does not need a separate website.
                Hosted pages live under your username — qrslice.com/yourname/menu and so on — so a
                printed QR opens exactly the right page. Free includes {FREE_PAGES_PER_TYPE} page of
                each type with up to {FREE_ITEMS_PER_PAGE} items; Pro and Business make pages and
                items unlimited and remove the footer branding.
              </p>
            </div>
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
              <div className="rounded-xl border border-[#E4DEFF] bg-[#F4F1FF] p-6">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                  <ScanLine className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  Menu photo to hosted menu
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">
                  Photograph a printed menu and the scan drafts categories, items, prices, and veg /
                  non-veg marks for your review. The OCR runs in your browser, nothing publishes
                  until you approve it, and Free includes {scanAllowance("free")} scans (paid plans{" "}
                  {scanAllowance("pro")}). Editing a price later never changes the QR on the table.
                </p>
                <SectionArt kind="menu-phone" className="mt-5 h-36 w-full" />
              </div>
              <div className="rounded-xl border border-[#E4DEFF] bg-[#F4F1FF] p-6">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                  <Mail className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  Feedback and bookings in your inbox
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B4763]">
                  Feedback ratings and appointment requests land in your dashboard inbox. Bookings
                  are requests you confirm manually — nothing is auto-booked — and a guest WiFi
                  password shows only if you choose to publish it.
                </p>
                <SectionArt kind="review-stars" className="mt-5 h-36 w-full" />
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic assignable printed QR for shops */}
        <section className="bg-[#F4F1FF] section-y">
          <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-start">
            <div>
              <h2 className="qs-h2">Print once, re-point any time</h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B4763]">
                A dynamic printed code points at a short QRslice link, not a frozen destination.
                Claim a standee, card, or sticker with the PIN on its back label, assign where it
                goes, and change that destination whenever the menu, offer, or handle changes — no
                reprinting.
              </p>
              <ul className="mt-7 space-y-3.5 text-[15px] font-medium text-[#17142B]">
                {[
                  `Claimed codes you manage: Free ${dynamicQrLimit("free")}, Pro ${dynamicQrLimit("pro")}, Business ${dynamicQrLimit("business")}`,
                  "Scan counts per code, so you know which counter or table works",
                  "Pause a code without losing its destination",
                  "Your free profile QR always points at your page — reprint it if you change username",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check
                      className="mt-0.5 h-4 w-4 flex-none text-[#4328D9] stroke-[2.5]"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button
                  type="button"
                  className="h-12 rounded-lg bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9]"
                  onClick={() => openAuthModal("sign-up")}
                >
                  Start free
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-lg border border-[#E4DEFF] bg-white px-6 text-base font-bold text-[#4328D9] hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                >
                  <Link to="/pricing">See plan limits</Link>
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17142B]">
                  <Store className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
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
                  A code can point at a{" "}
                  {Object.values(QR_DESTINATION_META)
                    .map((destination) => destination.label.toLowerCase())
                    .join(", ")}
                  .
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                  <BarChart3 className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-bold text-[#17142B]">Counts, not profiles</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B4763]">
                    Views, clicks, and scans are simple counts. Free shows basic counts for the last
                    7 days; paid plans add full analytics and CSV export.
                  </p>
                  <SectionArt kind="analytics" className="mt-4 h-28 w-full" />
                </div>
                <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 shadow-card">
                  <ShieldCheck className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-bold text-[#17142B]">Check before you open</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B4763]">
                    The free scanner and safety checker decode QR codes in your browser and preview
                    the destination, so a suspicious code can be inspected without visiting it
                    blind.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
