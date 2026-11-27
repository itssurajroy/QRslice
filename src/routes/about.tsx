import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Heart,
  Shield,
  Zap,
  Users,
  Award,
  ArrowRight,
  Sparkles,
  CheckCircle,
} from "lucide-react";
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

const MILESTONES = [
  {
    year: "2024",
    title: "Zero-Fee Blueprint",
    desc: "Tired of platforms skimming 10–30% cuts and loading like molasses, we built QRslice with one rule: 0% platform fee.",
  },
  {
    year: "2025",
    title: "Direct-to-Bank Instant Payments",
    desc: "Shipped native UPI tipping straight to creator bank accounts with zero platform custody, and launched our real-time reactive dashboard.",
  },
  {
    year: "2026",
    title: "Digital Store & Media Kits",
    desc: "Shipped direct digital product downloads with Razorpay payment gateway integration, live media kits, and high-resolution vector QR exports.",
  },
];

const VALUES = [
  {
    icon: Heart,
    title: "0% Platform Cuts",
    desc: "You make it, you keep it. 100% of your product sales and fan tips go directly to your bank account. QRslice never stores, escrows, or holds your money.",
  },
  {
    icon: Zap,
    title: "Sub-300ms Edge Speed",
    desc: "Built for split-second attention spans. QRslice loads instantly on any phone, anywhere in the world, without clunky bloat.",
  },
  {
    icon: Shield,
    title: "100% Audience Ownership",
    desc: "Your fans, customer emails, and analytics belong strictly to you. One click to export everything to CSV whenever you want.",
  },
  {
    icon: Users,
    title: "60-Second Mobile Setup",
    desc: "No code, no complicated site builders. Claim your link, add your products, connect UPI, and launch right from your phone.",
  },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-14 md:pt-24 md:pb-20 text-center">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
        <div className="container-app max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Built for Independent Creators
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl md:text-6xl">
            Keep 100% of what you earn.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground md:text-xl leading-relaxed">
            Other platforms take 10% to 30% cuts of your sales and lock your data. We built QRslice
            with one non-negotiable rule: 0% platform commission. Fast bio links, direct UPI
            settlements into your account, and high-res QR codes you actually own.
          </p>
        </div>
      </section>

      {/* Platform Pillars */}
      <section className="border-y border-border bg-pale/50 py-10">
        <div className="container-app grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          <div>
            <div className="text-3xl font-black text-violet-ink md:text-4xl">0%</div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Platform Fee on Every Plan
            </p>
          </div>
          <div>
            <div className="text-3xl font-black text-violet-ink md:text-4xl">~2%</div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Gateway Fee Only
            </p>
          </div>
          <div>
            <div className="text-3xl font-black text-violet-ink md:text-4xl">&lt; 300ms</div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Global Edge Load Speed
            </p>
          </div>
          <div>
            <div className="text-3xl font-black text-violet-ink md:text-4xl">100%</div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Audience Data Ownership
            </p>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-16 md:py-24">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-extrabold text-violet-ink sm:text-4xl">
              How we do things differently
            </h2>
            <p className="mt-3 text-muted-foreground">
              Clean software built around creator autonomy, fair economics, and raw speed.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
                  <h3 className="text-lg font-bold text-violet-ink">{val.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{val.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Timeline Milestones */}
      <section className="border-t border-border bg-pale/40 py-16 md:py-24">
        <div className="container-app max-w-3xl">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-extrabold text-violet-ink sm:text-4xl">Our Journey</h2>
            <p className="mt-3 text-muted-foreground">
              Built from day one to strip away middlemen and platform fees.
            </p>
          </div>

          <div className="relative border-l border-primary/30 pl-8 ml-4 space-y-12">
            {MILESTONES.map((m) => (
              <div key={m.year} className="relative">
                <div className="absolute -left-[41px] top-1 h-5 w-5 rounded-full border-4 border-background bg-primary" />
                <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-bold text-violet-ink">
                  {m.year}
                </span>
                <h3 className="text-xl font-bold text-violet-ink mt-2">{m.title}</h3>
                <p className="mt-2 text-muted-foreground leading-relaxed text-sm">{m.desc}</p>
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

      <MarketingFooter />
    </div>
  );
}
