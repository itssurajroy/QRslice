import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, QrCode, Smartphone, UtensilsCrossed, Briefcase, Sparkles } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { buildPageHead } from "@/lib/seo";

const PUBLIC_TEMPLATES = [
  {
    id: "creator",
    name: "Creator Bio",
    category: "Creators",
    icon: Smartphone,
    description:
      "Links, social handles, featured video embed, and a direct UPI support button in one clean vertical layout.",
    accent: "bg-[#EEEAFE] text-[#4328D9]",
  },
  {
    id: "cafe-menu",
    name: "Cafe & Menu",
    category: "Food & Drink",
    icon: UtensilsCrossed,
    description:
      "Digital price list, opening hours, WhatsApp ordering, and table QR code you can update without reprinting.",
    accent: "bg-[#ECFDF5] text-[#065F46]",
  },
  {
    id: "freelancer",
    name: "Freelancer & Consultant",
    category: "Business",
    icon: Briefcase,
    description:
      "Services overview, rate card, booking link, and contact card ready to share on email signatures and decks.",
    accent: "bg-[#FFF7ED] text-[#9A3412]",
  },
  {
    id: "event-card",
    name: "Event & Poster",
    category: "Events",
    icon: QrCode,
    description:
      "Schedule, venue directions, registration link, and high-contrast QR standee built for print posters.",
    accent: "bg-[#EFF6FF] text-[#1D4ED8]",
  },
  {
    id: "media-kit",
    name: "Brand Media Kit",
    category: "Creators",
    icon: Sparkles,
    description:
      "Bio, audience summary, past collaborations, and direct inquiry button you can send straight to brands.",
    accent: "bg-[#F5F3FF] text-[#5B21B6]",
  },
];

export const Route = createFileRoute("/templates")({
  head: () =>
    buildPageHead({
      title: "Page Templates | QRslice",
      description:
        "Browse ready-to-use link-in-bio and QR code page templates for creators, cafes, freelancers, and events. Customize inside your dashboard.",
      path: "/templates",
    }),
  component: PublicTemplatesPage,
});

function PublicTemplatesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="container-app py-14 sm:py-20">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-[#5738F5]" />
            Starter layouts
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-[#17142B] sm:text-5xl">
            Templates built to be customized, not cloned blindly.
          </h1>
          <p className="mt-4 text-base leading-[1.7] text-[#4B4763]">
            Pick a starting structure for your QRslice page, swap in your own links and UPI ID, and
            publish with one scannable QR code.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PUBLIC_TEMPLATES.map((template) => {
            const Icon = template.icon;
            return (
              <div
                key={template.id}
                className="flex flex-col rounded-2xl border border-[#E6E0FF] bg-white p-6 shadow-sm transition hover:border-[#5738F5]/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${template.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="rounded-full bg-[#F4F1FF] px-3 py-1 text-[11px] font-bold text-[#4328D9]">
                    {template.category}
                  </span>
                </div>

                <h2 className="mt-5 text-lg font-extrabold tracking-tight text-[#17142B]">
                  {template.name}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B4763]">
                  {template.description}
                </p>

                <div className="mt-6 pt-4 border-t border-[#F0ECFF]">
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 w-full justify-between rounded-xl border-[#DDD3FF] font-bold text-[#17142B] hover:bg-[#F4F1FF] hover:text-[#4328D9]"
                  >
                    <Link to="/dashboard/templates">
                      <span>Use in dashboard</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
