import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Shield, Zap, Users, Award, ArrowRight, Sparkles, CheckCircle } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us & Our Mission — QRslice" },
      {
        name: "description",
        content:
          "Learn about QRslice's mission: building the most creator-friendly platform with 0% fees, blazing fast mobile profiles, and audience ownership.",
      },
    ],
  }),
  component: AboutPage,
});

const PRINCIPLES = [
  {
    title: "No platform commission",
    desc: "QRslice does not take a percentage of creator tips or digital product sales. Standard payment gateway fees apply where a gateway is used.",
  },
  {
    title: "Built for mobile and UPI",
    desc: "Pages are designed for phone screens first, with direct UPI deep-links and downloadable QR codes ready for print or video outros.",
  },
  {
    title: "Portable audience data",
    desc: "View counts, link clicks, and collected email leads belong to your account and can be exported to CSV from the dashboard.",
  },
];

const VALUES = [
  {
    icon: Heart,
    title: "Creator-First Pricing",
    desc: "Start on Free with core link-in-bio, UPI tip, and QR tools. Upgrade to Pro or Business only when you need store, analytics, or custom domain features.",
  },
  {
    icon: Zap,
    title: "Focused, Fast Pages",
    desc: "Lightweight public pages without clutter or ad pop-ups so visitors reach your links, store, or payment button quickly.",
  },
  {
    icon: Shield,
    title: "Audience Ownership",
    desc: "Your contact lists, products, and analytics live inside your dashboard with CSV export whenever you need a backup.",
  },
  {
    icon: Users,
    title: "Quick Setup",
    desc: "Claim a handle, pick a theme, add links or UPI details, and publish directly from your phone or desktop browser.",
  },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/70 bg-pale/40 pt-16 pb-14 md:pt-24 md:pb-20 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-lavender px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              About QRslice
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#17142B] sm:text-5xl md:text-6xl">
              Simple link-in-bio tools for <span className="text-primary">Indian creators</span>.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground md:text-xl leading-relaxed">
              QRslice brings your links, digital downloads, UPI support button, media kit, and
              printable QR codes into one clean page — without adding extra platform commissions.
            </p>
          </div>
        </section>

        {/* Core Values */}
        <section className="py-16 md:py-24">
          <div className="container-app">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                What we focus on
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Straightforward tools built around creator ownership and INR + UPI payments.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.title}
                    className="rounded-3xl border border-border bg-card p-6 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary mb-5">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-[#17142B]">{val.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{val.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How QRslice Is Designed */}
        <section className="border-t border-border bg-pale/40 py-16 md:py-24">
          <div className="container-app max-w-3xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-extrabold text-[#17142B] sm:text-4xl">
                Built around three principles
              </h2>
            </div>

            <div className="space-y-4">
              {PRINCIPLES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border bg-card p-6 shadow-xs"
                >
                  <h3 className="text-lg font-bold text-[#17142B]">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-violet-ink py-16 text-primary-foreground md:py-20">
          <div className="container-app flex flex-col items-center gap-6 text-center">
            <h2 className="text-3xl font-extrabold sm:text-4xl text-primary-foreground">
              Ready to keep 100% of your earnings?
            </h2>
            <p className="max-w-xl text-lg text-primary-foreground/80">
              Set up your link in bio in 60 seconds. Free forever with 0% platform cuts.
            </p>
            <Button asChild size="lg" variant="ink" className="rounded-full px-8 font-semibold">
              <Link to="/sign-up">
                Claim Your Profile Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
