import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useRef } from "react";
import { QrCode, ArrowRight, Search, X } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { AdSlot } from "@/components/ads/AdSlot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolsPending } from "@/components/states/StateViews";
import {
  ALL_TOOLS,
  TOOL_CATEGORIES,
  POPULAR_TOOLS,
  getCategoryCounts,
  getToolsByPrimaryCategory,
  searchTools,
  type ToolCategoryId,
} from "@/lib/tools-catalog";
import { ToolCard } from "@/components/tools/RelatedTools";
import { CategoryArt } from "@/components/illustrations/CategoryArt";
import { QrDesignGallery } from "@/components/tools/QrToolKit";
import { PUBLIC_HOST } from "@/lib/validation";

const canonicalToolsUrl = "https://www.qrslice.com/tools";
const toolsOgImage = "https://www.qrslice.com/og-image.png";
const toolsOgAlt = "QRslice — Free QR & Creator Tools Directory";

// Single source of truth for the tool count shown in titles and badges.
const TOOL_COUNT = ALL_TOOLS.length;

const TOOLS_FAQS = [
  {
    q: "Are the QR code tools on QRslice free to use?",
    a: `Yes. All ${TOOL_COUNT} tools in the QRslice directory are free to use in your browser with no sign-up required for basic downloads. Four QR design presets are free in every generator; Pro includes extra designs, gradients, logo overlays, and high-res exports.`,
  },
  {
    q: "Do QRslice QR codes expire or show ads on scan?",
    a: "Static QR codes generated in the free tools do not expire. Your QRslice public page does not show ads when visitors scan your code.",
  },
  {
    q: "Which QR tool should I use for UPI payments or a restaurant menu?",
    a: "Use the UPI QR Code Generator for direct GPay, PhonePe, or Paytm payments with 0% platform fee on tips. Use the Menu QR Code Generator for restaurant tables so you can update prices without reprinting the code.",
  },
  {
    q: "Can I edit a printed QR code later?",
    a: "If your QR code points to your QRslice page or a dynamic QR link, you can change the destination or page content anytime from your dashboard and the same printed code keeps working.",
  },
] as const;

export const Route = createFileRoute("/tools/")({
  head: () => ({
    meta: [
      { title: `Free QR Code Generator & Creator Tools — ${TOOL_COUNT} Tools | QRslice` },
      {
        name: "description",
        content: `Explore all ${TOOL_COUNT} free QR, business, social and calculator tools: Google review QR, menu QR, UPI, WiFi, WhatsApp, Instagram, QR scanner and safety checker, GST and EMI calculators, UTM builder and more.`,
      },
      { property: "og:title", content: "Free QR & Creator Tools Suite | QRslice" },
      {
        property: "og:description",
        content: `Explore ${TOOL_COUNT} QR tools grouped by use: link and content, social and messaging, music, Google, business, payments, hospitality, apps and fun. Basic tools are free with no sign-up; premium QR designs are a Pro feature.`,
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonicalToolsUrl },
      { property: "og:site_name", content: "QRslice" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: toolsOgImage },
      { property: "og:image:alt", content: toolsOgAlt },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: toolsOgImage },
      { name: "twitter:image:alt", content: toolsOgAlt },
      { name: "twitter:title", content: "Free QR & Creator Tools Suite | QRslice" },
      {
        name: "twitter:description",
        content: `Explore ${TOOL_COUNT} QR tools grouped by use for creators and businesses. Basic tools are free with no sign-up; premium QR designs are a Pro feature.`,
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: canonicalToolsUrl }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Free QR & Creator Growth Tools Directory",
          url: canonicalToolsUrl,
          description: `Complete directory of ${TOOL_COUNT} free QR code generators grouped by use: link and content, social media and messaging, music and streaming, Google Suite, business and productivity, e-commerce and payments, hospitality, apps and code, and fun and creator tools.`,
          provider: {
            "@type": "Organization",
            name: "QRslice",
            url: `https://${PUBLIC_HOST}`,
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: TOOLS_FAQS.map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.a,
            },
          })),
        }),
      },
    ],
  }),
  pendingComponent: ToolsPending,
  component: ToolsDirectoryPage,
});

const WIDE = "mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10";

export function ToolsDirectoryPage() {
  const [activeCategory, setActiveCategory] = useState<ToolCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTools = useMemo(() => {
    return searchTools(ALL_TOOLS, activeCategory, searchQuery);
  }, [activeCategory, searchQuery]);

  const chipRailRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<ToolCategoryId, HTMLButtonElement>());
  const resultsRef = useRef<HTMLElement>(null);
  const firstChipSync = useRef(true);

  // Keep the active chip visible inside the horizontal rail without
  // scrolling the page itself.
  useEffect(() => {
    if (firstChipSync.current) {
      firstChipSync.current = false;
      return;
    }
    const rail = chipRailRef.current;
    const chip = chipRefs.current.get(activeCategory);
    if (!rail || !chip) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({
      left: chip.offsetLeft - (rail.clientWidth - chip.clientWidth) / 2,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [activeCategory]);

  const selectCategory = (id: ToolCategoryId) => {
    setActiveCategory(id);
    // If the reader had scrolled deep into the directory, filtering can
    // leave them past the (now shorter) results. Bring the results
    // heading back under the sticky header + chip bar; near the top,
    // leave the page exactly where it is.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const results = resultsRef.current;
        if (results && results.getBoundingClientRect().top < 152) {
          const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          results.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "start",
          });
        }
      });
    });
  };

  const categoryCounts = useMemo(() => getCategoryCounts(), []);
  const showPopular = activeCategory === "all" && searchQuery.trim() === "";
  const categorySections = useMemo(
    () =>
      TOOL_CATEGORIES.filter((c) => c.id !== "all").map((c) => ({
        ...c,
        tools: getToolsByPrimaryCategory(c.id),
      })),
    [],
  );

  const stats = [
    { value: `${TOOL_COUNT} tools`, label: "Grouped by use, from social to payments" },
    { value: "Free to use", label: "Basic tools need no sign-up" },
    { value: "PNG + SVG", label: "Free 512px PNG, Pro 1024px with no caption" },
    { value: "Runs in your browser", label: "Codes are generated on your device" },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F1FF] text-[#17142B] antialiased selection:bg-[#5738F5] selection:text-white [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <section className="pt-12 pb-8 text-center md:pt-16">
          <div className={WIDE}>
            <h1 className="text-balance text-[2rem] font-black leading-[1.05] tracking-tight text-[#17142B] sm:text-5xl lg:text-6xl">
              Free QR Code Tools
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#4B4566] md:text-lg">
              {TOOL_COUNT} tools grouped by use: social, music, Google, business, payments,
              hospitality, apps and fun. Basic tools are free with no sign-up; premium QR designs
              are a Pro feature.
            </p>

            <div className="mx-auto mt-8 max-w-xl">
              <div className="relative">
                <Search
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#4328D9]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search QR and creator tools"
                  placeholder="Search tools: Google review, menu, GST, Instagram…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-12 rounded-xl border-2 border-[#17142B] bg-white pl-12 pr-12 text-base font-semibold text-[#17142B] shadow-[3px_3px_0_#5738F5] placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#4328D9] transition-colors duration-200 hover:bg-[#EEEAFE] focus-visible:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                  >
                    <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <dl className="mx-auto mt-10 grid max-w-5xl grid-cols-2 overflow-hidden rounded-2xl border-2 border-[#17142B] bg-white text-left shadow-[4px_4px_0_#E4DEFF] lg:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.value}
                  className="border-[#E4DEFF] p-4 odd:border-r max-lg:[&:nth-child(-n+2)]:border-b sm:p-5 lg:border-r lg:last:border-r-0"
                >
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="text-base font-black leading-snug tracking-tight text-[#17142B] sm:text-lg">
                    {stat.value}
                  </dd>
                  <dd className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Sticky category filter: sits directly under the sticky header
            (72px, 76px from sm up). One horizontal rail on every width —
            contained scroll, no page-level horizontal overflow, no drag
            handlers, so touch/wheel/trackpad all behave natively. */}
        <div className="sticky top-[72px] z-40 border-b border-[#E4DEFF]/80 bg-[#F4F1FF]/95 backdrop-blur sm:top-[76px]">
          <div className={WIDE}>
            <div
              ref={chipRailRef}
              role="group"
              aria-label="Filter tools by category"
              className="no-scrollbar relative -mx-4 flex snap-x snap-proximity gap-2 overflow-x-auto overscroll-x-contain px-4 py-3 scroll-px-4 select-none [touch-action:pan-x] [-webkit-overflow-scrolling:touch] sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:-mx-10 lg:px-10 lg:scroll-px-10"
            >
              {TOOL_CATEGORIES.map((c) => {
                const count = categoryCounts[c.id] ?? 0;
                const isActive = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    ref={(el) => {
                      if (el) chipRefs.current.set(c.id, el);
                      else chipRefs.current.delete(c.id);
                    }}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={isActive}
                    onClick={() => selectCategory(c.id)}
                    className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full border-2 py-1.5 pl-1.5 pr-4 text-sm font-extrabold outline-none transition-all duration-150 focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none ${
                      isActive
                        ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B] hover:bg-[#4328D9]"
                        : "border-[#DDD6FE] bg-white text-[#4328D9] hover:border-[#17142B] hover:bg-[#EEEAFE]"
                    }`}
                  >
                    <CategoryArt category={c.id} size={26} className="h-[26px] w-[26px] shrink-0" />
                    <span>{c.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-black tabular-nums ${
                        isActive ? "bg-white/25 text-white" : "bg-[#EEEAFE] text-[#4328D9]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <section ref={resultsRef} className="scroll-mt-[152px] pb-16 pt-8 md:pb-24 md:pt-10">
          <div className={WIDE}>
            {showPopular ? (
              <>
                <div className="rounded-3xl border border-[#DDD6FE] bg-[#EEEAFE] p-5 sm:p-6 lg:p-8">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <CategoryArt
                        category="all"
                        size={56}
                        className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
                      />
                      <div className="min-w-0">
                        <h2 className="text-2xl font-black tracking-tight text-[#17142B]">
                          Popular tools
                        </h2>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                          The {POPULAR_TOOLS.length} tools most people start with.
                        </p>
                      </div>
                    </div>
                    <a
                      href="#all-tools"
                      className="group inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#5738F5] px-4 py-2 text-sm font-extrabold text-white outline-none transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                    >
                      View all {TOOL_COUNT} tools
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                  <div className="mt-5 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {POPULAR_TOOLS.map((tool) => (
                      <ToolCard key={tool.id} tool={tool} />
                    ))}
                  </div>
                </div>

                <div id="all-tools" className="scroll-mt-[152px]">
                  {categorySections.map((section) => (
                    <section
                      key={section.id}
                      id={`tools-${section.id}`}
                      aria-labelledby={`tools-${section.id}-heading`}
                      className="mt-14 scroll-mt-[152px] first:mt-12"
                    >
                      <div className="flex items-start justify-between gap-4 border-b border-[#E4DEFF] pb-4">
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                          <CategoryArt
                            category={section.id}
                            size={56}
                            className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
                          />
                          <div className="min-w-0">
                            <h2
                              id={`tools-${section.id}-heading`}
                              className="text-2xl font-black tracking-tight text-[#17142B]"
                            >
                              {section.label}
                            </h2>
                            <p className="mt-1 max-w-2xl text-sm font-medium leading-relaxed text-[#4B4566]">
                              {section.description}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 rounded-full border border-[#DDD6FE] bg-white px-3 py-1 text-xs font-extrabold tabular-nums text-[#4328D9]">
                          {section.tools.length} tool
                          {section.tools.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="mt-5 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {section.tools.map((tool) => (
                          <ToolCard key={tool.id} tool={tool} />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#E4DEFF] pb-4">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <CategoryArt
                      category={activeCategory}
                      size={56}
                      className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
                    />
                    <div className="min-w-0">
                      <h2 className="text-2xl font-black tracking-tight text-[#17142B]">
                        {activeCategory === "all"
                          ? "All tools"
                          : TOOL_CATEGORIES.find((c) => c.id === activeCategory)?.label}
                      </h2>
                      <p
                        role="status"
                        className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]"
                      >
                        {filteredTools.length} tool{filteredTools.length === 1 ? "" : "s"} shown
                        {searchQuery.trim() && <> for &ldquo;{searchQuery.trim()}&rdquo;</>}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      selectCategory("all");
                    }}
                    className="inline-flex min-h-11 shrink-0 select-none items-center rounded-full border border-[#DDD6FE] bg-white px-4 py-2 text-sm font-extrabold text-[#4328D9] outline-none transition-colors duration-200 hover:border-[#5738F5] hover:bg-[#EEEAFE] focus-visible:border-[#5738F5] focus-visible:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                  >
                    Clear filters
                  </button>
                </div>

                {filteredTools.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#C9BFFB] bg-white px-5 py-12 text-center">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                      <QrCode className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <p className="mt-4 text-base font-extrabold tracking-tight text-[#17142B]">
                      No matching tools found
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#4B4566]">
                      Try &ldquo;Google review&rdquo;, &ldquo;menu&rdquo;, &ldquo;GST&rdquo;,
                      &ldquo;Instagram&rdquo;, &ldquo;scanner&rdquo; or &ldquo;poster&rdquo;.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveCategory("all");
                      }}
                      className="mt-5 min-h-11 rounded-xl border-[#DDD6FE] px-5 text-sm font-extrabold text-[#4328D9] transition-colors duration-200 hover:border-[#5738F5] hover:bg-[#EEEAFE] focus-visible:border-[#5738F5] focus-visible:bg-[#EEEAFE] motion-reduce:transition-none"
                    >
                      Reset search
                    </Button>
                  </div>
                ) : (
                  <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredTools.map((tool) => (
                      <ToolCard key={tool.id} tool={tool} />
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="mt-14 md:mt-16">
              <h2 className="text-2xl font-black tracking-tight text-[#17142B]">
                QR design examples
              </h2>
              <p className="mb-5 mt-1 max-w-2xl text-sm font-medium leading-relaxed text-[#4B4566]">
                Finished designs, not plain black squares. Four presets are Free in every QR tool;
                Pro includes the full library, gradients, logo overlays, and transparent exports.
              </p>
              <QrDesignGallery compact />
            </div>

            <div className="mt-14 rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-sm sm:p-6 md:mt-16 lg:p-8">
              <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B] sm:text-3xl">
                Frequently asked questions about free QR tools
              </h2>
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {TOOLS_FAQS.map((faq) => (
                  <div key={faq.q} className="rounded-xl border border-[#E4DEFF] bg-[#FBFAFF] p-4">
                    <h3 className="text-sm font-extrabold text-[#17142B]">{faq.q}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">{faq.a}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3 text-xs font-bold text-[#4328D9]">
                <Link to="/tools/upi-qr-generator" className="hover:underline">
                  UPI QR Generator
                </Link>
                <Link to="/tools/menu-qr-generator" className="hover:underline">
                  Menu QR Generator
                </Link>
                <Link to="/tools/google-review-qr-generator" className="hover:underline">
                  Google Review QR
                </Link>
                <Link to="/blog" className="hover:underline">
                  Guides &amp; Blog
                </Link>
                <Link to="/pricing" className="hover:underline">
                  Pricing
                </Link>
              </div>
            </div>

            <div className="mt-14 rounded-2xl border border-[#E4DEFF] bg-white p-5 text-center shadow-sm sm:p-6 md:mt-16 lg:p-8">
              <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B] sm:text-3xl">
                Put your links on one QRslice page
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base font-medium leading-relaxed text-[#4B4566]">
                Share your links and accept direct UPI support with 0% platform fees;
                payment-gateway charges can still apply.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button
                  asChild
                  className="group min-h-12 w-full rounded-xl bg-[#5738F5] px-6 text-base font-extrabold text-white outline-none transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none sm:w-auto"
                >
                  <Link to="/sign-up">
                    Create your free QRslice page
                    <ArrowRight
                      className="ml-2 h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="min-h-12 w-full rounded-xl border border-[#DDD6FE] bg-white px-6 text-base font-extrabold text-[#4328D9] outline-none transition-colors duration-200 hover:border-[#5738F5] hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:border-[#5738F5] focus-visible:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none sm:w-auto"
                >
                  <Link to="/pricing">View pricing</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
        <AdSlot placement="tools-directory" />
      </main>

      <MarketingFooter />
    </div>
  );
}
