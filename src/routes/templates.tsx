import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, QrCode, Smartphone, UtensilsCrossed, Briefcase, Sparkles } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, buildPageHead, faqJsonLd } from "@/lib/seo";
import { getThemeAnimation } from "@/lib/theme-animations";

const CATEGORIES = ["All", "Creators", "Food & Drink", "Business", "Events"] as const;
type TemplateCategory = (typeof CATEGORIES)[number];

const PUBLIC_TEMPLATES = [
  {
    id: "creator",
    name: "Creator Bio",
    category: "Creators" as const,
    icon: Smartphone,
    description:
      "Links, social handles, featured video embed, and a direct UPI support button in one clean vertical layout.",
    accent: "bg-[#EEEAFE] text-[#4328D9]",
    blocks: ["Avatar + bio", "4 link rows", "UPI tip button"],
  },
  {
    id: "cafe-menu",
    name: "Cafe & Menu",
    category: "Food & Drink" as const,
    icon: UtensilsCrossed,
    description:
      "Digital price list, opening hours, WhatsApp ordering, and table QR code you can update without reprinting.",
    accent: "bg-[#ECFDF5] text-[#065F46]",
    blocks: ["Hours + address", "Price list", "WhatsApp order"],
  },
  {
    id: "freelancer",
    name: "Freelancer & Consultant",
    category: "Business" as const,
    icon: Briefcase,
    description:
      "Services overview, rate card, booking link, and contact card ready to share on email signatures and decks.",
    accent: "bg-[#FFF7ED] text-[#9A3412]",
    blocks: ["Service list", "Rate card", "Booking CTA"],
  },
  {
    id: "event-card",
    name: "Event & Poster",
    category: "Events" as const,
    icon: QrCode,
    description:
      "Schedule, venue directions, registration link, and high-contrast QR standee built for print posters.",
    accent: "bg-[#EFF6FF] text-[#1D4ED8]",
    blocks: ["Date + venue", "Schedule", "RSVP link"],
  },
  {
    id: "media-kit",
    name: "Brand Media Kit",
    category: "Creators" as const,
    icon: Sparkles,
    description:
      "Bio, audience summary, past collaborations, and direct inquiry button you can send straight to brands.",
    accent: "bg-[#F5F3FF] text-[#5B21B6]",
    blocks: ["Creator bio", "Packages", "Inquiry button"],
  },
];

export const Route = createFileRoute("/templates")({
  head: () =>
    buildPageHead({
      title: "Page Templates | QRslice",
      description:
        "Browse ready-to-use link-in-bio and QR code page templates for creators, cafes, freelancers, and events. Customize inside your dashboard.",
      path: "/templates",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Templates", path: "/templates" },
        ]),
        faqJsonLd([
          {
            q: "Are QRslice templates free to start with?",
            a: "Yes. You can start free on the ₹0 plan with 1 creator page, up to 100 links, and a direct UPI button.",
          },
          {
            q: "Can I customize colors and QR frames after picking a template?",
            a: "Yes. Every template can be customized with your links, brand colors, and 30 framed QR design presets.",
          },
        ]),
      ],
    }),
  component: PublicTemplatesPage,
});

function PublicTemplatesPage() {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory>("All");

  const visibleTemplates =
    activeCategory === "All"
      ? PUBLIC_TEMPLATES
      : PUBLIC_TEMPLATES.filter((t) => t.category === activeCategory);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header Band */}
        <section className="border-b-2 border-[#DDD3FF] bg-[#FBFAFF] py-12 sm:py-16">
          <div className="container-app flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl min-w-0">
              <span className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
                <span aria-hidden="true" className="h-px w-6 bg-[#5738F5]" />
                Starter layouts
              </span>
              <h1 className="mt-4 text-4xl font-black tracking-[-0.035em] text-[#17142B] sm:text-5xl">
                Templates built to be customized, not cloned blindly.
              </h1>
              <p className="mt-4 text-base leading-[1.7] text-[#4B4763]">
                Pick a starting structure for your QRslice page, swap in your own links and UPI ID,
                and publish with one scannable QR code.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                asChild
                className="h-12 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-6 text-sm font-bold text-white shadow-[3px_3px_0_#17142B] transition hover:-translate-y-0.5 hover:bg-[#4328D9]"
              >
                <Link to="/dashboard/templates">
                  <span>Open in dashboard</span>
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Filter Strip */}
          <div className="container-app mt-8 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-11 rounded-xl border-2 px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] ${
                    active
                      ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]"
                      : "border-[#DDD3FF] bg-white text-[#17142B] hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* Template Grid */}
        <section className="container-app py-12 sm:py-16">
          {visibleTemplates.length === 0 ? (
            <div className="qs-card flex flex-col items-center rounded-2xl border-2 border-[#DDD3FF] bg-white px-6 py-16 text-center shadow-[3px_3px_0_#E4DEFF]">
              <p className="text-lg font-extrabold text-[#17142B]">No templates in this category</p>
              <p className="mt-2 max-w-sm text-sm text-[#4B4763]">
                Switch back to all categories to browse every starter layout.
              </p>
              <Button
                type="button"
                onClick={() => setActiveCategory("All")}
                className="mt-6 h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 font-bold text-white shadow-[2px_2px_0_#17142B]"
              >
                Show all templates
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTemplates.map((template) => {
                const Icon = template.icon;
                const anim = getThemeAnimation(template.id);
                return (
                  <article
                    key={template.id}
                    className="qs-card flex min-w-0 flex-col overflow-hidden transition hover:-translate-y-1 hover:border-[#17142B] hover:shadow-[4px_4px_0_#5738F5]"
                  >
                    {/* Structural wireframe preview header with animated theme layer */}
                    <div className="relative overflow-hidden border-b-2 border-[#EEEAFE] bg-[#FBFAFF] p-5">
                      <div
                        aria-hidden="true"
                        data-theme-animation={anim.id}
                        className={`${anim.className} pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(87,56,245,0.12),transparent_48%),radial-gradient(circle_at_85%_80%,rgba(236,72,153,0.08),transparent_46%)]`}
                      />
                      <div className="relative flex items-center justify-between gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD3FF] ${template.accent}`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="rounded-full border border-[#DDD3FF] bg-white px-3 py-1 text-[11px] font-bold text-[#4328D9]">
                          {template.category}
                        </span>
                      </div>
                      <ul className="relative mt-4 flex flex-wrap gap-1.5">
                        {template.blocks.map((block) => (
                          <li
                            key={block}
                            className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4B4763] border border-[#E6E0FF]"
                          >
                            {block}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Card body */}
                    <div className="flex flex-1 flex-col p-6">
                      <h2 className="text-xl font-black tracking-tight text-[#17142B]">
                        {template.name}
                      </h2>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B4763]">
                        {template.description}
                      </p>

                      <div className="mt-6 pt-4 border-t border-[#F0ECFF]">
                        <Button
                          asChild
                          className="h-11 w-full justify-between rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white shadow-[2px_2px_0_#17142B] transition hover:bg-[#4328D9]"
                        >
                          <Link to="/dashboard/templates">
                            <span>Use in dashboard</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
