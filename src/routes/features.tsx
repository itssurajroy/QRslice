import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Link as LinkIcon,
  ShoppingBag,
  FileText,
  Mail,
  QrCode,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Percent,
  CheckCircle2,
  Share2,
  Smartphone,
  Eye,
  Download,
  IndianRupee,
  Layers,
} from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features & Solutions — QRslice" },
      {
        name: "description",
        content:
          "Explore the complete QRslice creator platform: customizable Link in Bio, 0% fee Digital Store, live Media Kit, Email Lead Capture, and high-res QR technology.",
      },
    ],
  }),
  component: FeaturesPage,
});

function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-14 md:pt-24 md:pb-20 text-center">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lavender/50 via-background to-background" />
        <div className="container-app max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            The All-in-One Creator Platform
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-5xl md:text-6xl">
            Turn followers into direct buyers.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground md:text-xl">
            One lightning-fast mobile page for your links, digital products, and zero-fee UPI tips.
            Everything you need to monetize without middlemen taking a cut.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="rounded-full px-7 font-semibold shadow-lg shadow-primary/20"
            >
              <Link to="/sign-up">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-7 font-semibold">
              <Link to="/pricing">Compare Plans</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Feature 1: Link in Bio */}
      <section className="py-16 md:py-24 border-t border-border">
        <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-lavender px-3 py-1 text-xs font-bold text-violet-ink">
              <LinkIcon className="h-3.5 w-3.5 text-primary" />
              Link in Bio
            </div>
            <h2 className="mt-4 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              One fast link for all your content
            </h2>
            <p className="mt-4 text-base text-muted-foreground leading-relaxed">
              Ditch slow, bloated link trees. QRslice delivers an ultra-fast mobile page that puts
              your latest YouTube videos, podcasts, affiliate links, and socials front and center in
              under 300ms.
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>
                  Unlimited blocks: Links, headers, images, videos, audio, and price lists
                </span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Responsive YouTube video & Spotify audio embeds with zero lag</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Clean social icons bar for Instagram, YouTube, X, and LinkedIn</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>7+ designer themes with instant live mobile preview</span>
              </li>
            </ul>

            <div className="mt-8">
              <Button asChild className="rounded-full font-semibold">
                <Link to="/sign-up">Create Your Link in Bio</Link>
              </Button>
            </div>
          </div>

          {/* Visual Showcase Card with Gemini 3D Illustration */}
          <div className="relative mx-auto max-w-md w-full overflow-hidden rounded-3xl border border-border bg-[#160B33] shadow-xl group">
            <img
              src="/images/features/dynamic-link-in-bio.jpg"
              alt="Dynamic Link in Bio for Modern Creators"
              className="w-full h-64 sm:h-72 object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="p-5 bg-card border-t border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-foreground">Aarav Sharma (@aaravcreates)</div>
                <div className="text-xs text-muted-foreground">120k Followers • 300ms Load Speed</div>
              </div>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                Active Bio Page
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature 2: Digital Store & UPI Tip Jar */}
      <section className="py-16 md:py-24 border-t border-border bg-pale/40">
        <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
          {/* Gemini 3D Digital Storefront & UPI Render */}
          <div className="order-2 lg:order-1 relative mx-auto max-w-md w-full overflow-hidden rounded-3xl border border-border bg-[#160B33] shadow-xl group">
            <img
              src="/images/features/digital-storefront.jpg"
              alt="0% Commission Digital Storefront"
              className="w-full h-64 sm:h-72 object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="p-5 bg-card border-t border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-foreground">Digital Products &amp; Instant UPI</div>
                <div className="text-xs text-muted-foreground">Keep 100% of your earnings • Zero fees</div>
              </div>
              <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs font-bold text-primary">
                0% Platform Fee
              </span>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div className="inline-flex items-center gap-2 rounded-lg bg-lavender px-3 py-1 text-xs font-bold text-violet-ink">
              <ShoppingBag className="h-3.5 w-3.5 text-primary" />
              Digital Store & Direct Payments
            </div>
            <h2 className="mt-4 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Monetize your audience with 0% platform cuts
            </h2>
            <p className="mt-4 text-base text-muted-foreground leading-relaxed">
              Sell presets, PDFs, templates, and courses directly on your bio page. Collect fan tips
              instantly via Google Pay, PhonePe, and Paytm straight into your bank account.
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Keep 100% of your earnings — ₹0 QRslice cut on all transactions</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>
                  All payments transfer directly into your bank account — QRslice never stores or holds creator funds
                </span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Custom tip amounts with 1-tap quick preset buttons</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Instant digital downloads delivered automatically after payment</span>
              </li>
            </ul>

            <div className="mt-8">
              <Button asChild className="rounded-full font-semibold">
                <Link to="/sign-up">Start Selling Free</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature 3: Auto-Updating Media Kit */}
      <section className="py-16 md:py-24 border-t border-border">
        <div className="container-app grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-lavender px-3 py-1 text-xs font-bold text-violet-ink">
              <FileText className="h-3.5 w-3.5 text-primary" />
              Media Kit
            </div>
            <h2 className="mt-4 text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Auto-updating media kit that closes brand deals
            </h2>
            <p className="mt-4 text-base text-muted-foreground leading-relaxed">
              Stop sending outdated pitch decks. Share a live link at{" "}
              <code className="rounded bg-lavender px-1.5 py-0.5 text-xs font-bold text-violet-ink">
                qrslice.com/username/media-kit
              </code>{" "}
              with verified 30-day views, click-through rates, and your transparent rate card.
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>30-day verified profile views and link engagement counts</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Audience stats across Instagram, YouTube, X, and LinkedIn</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Creator bio, niche tags, and audience demographics for agencies</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-success flex-none" />
                <span>Print-ready one-sheet PDF layout for brand marketing teams</span>
              </li>
            </ul>

            <div className="mt-8">
              <Button asChild className="rounded-full font-semibold">
                <Link to="/sign-up">Build Your Media Kit</Link>
              </Button>
            </div>
          </div>

          {/* Media Kit Gemini 3D Visual Card */}
          <div className="relative mx-auto max-w-md w-full overflow-hidden rounded-3xl border border-border bg-[#160B33] shadow-xl group">
            <img
              src="/images/features/auto-media-kit.jpg"
              alt="Auto-Updating Creator Media Kit"
              className="w-full h-64 sm:h-72 object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="p-5 bg-card border-t border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-foreground">Priya Varma • Live Media Kit</div>
                <div className="text-xs text-muted-foreground">84.2K Verified Views • 23.1% CTR</div>
              </div>
              <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs font-bold text-primary">
                Live Brand Deck
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature 4: Lead Capture & QR Tech */}
      <section className="py-16 md:py-24 border-t border-border bg-pale/40">
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-extrabold text-violet-ink sm:text-4xl">
              Own your audience with direct email capture &amp; HD QR codes
            </h2>
            <p className="mt-3 text-muted-foreground">
              Turn offline scans and social traffic into an audience you own forever.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            {/* Email Capture Card */}
            <div className="rounded-3xl border border-border bg-card p-8 shadow-sm flex flex-col justify-between">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary mb-5">
                  <Mail className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-violet-ink">
                  Direct Email &amp; Lead Capture
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Never lose touch when algorithm changes occur. Place an email capture block on
                  your page to collect fan emails, leads, and newsletter signups with 1-click CSV
                  export.
                </p>
              </div>

              <div className="mt-6 rounded-2xl border border-border bg-pale/30 p-4">
                <div className="text-xs font-semibold text-foreground mb-2">
                  Subscriber Lead Form
                </div>
                <div className="flex gap-2">
                  <div className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                    creator@example.com
                  </div>
                  <div className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">
                    Join
                  </div>
                </div>
              </div>
            </div>

            {/* Branded QR Technology with Gemini 3D Illustration */}
            <div className="rounded-3xl border border-border bg-card p-8 shadow-sm flex flex-col justify-between overflow-hidden group">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary mb-5">
                  <QrCode className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-violet-ink">Branded QR Technology</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Every page comes with a high-res, vector-ready QR code. Download PNGs up to 2048px
                  for packaging, business cards, YouTube video overlays, and pop-up events.
                </p>
              </div>

              <div className="mt-6 overflow-hidden rounded-2xl border border-border/80 bg-[#160B33]">
                <img
                  src="/images/features/high-res-qr-tech.jpg"
                  alt="High-Resolution Vector QR Codes"
                  className="w-full h-44 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-4">
                <div className="text-xs">
                  <div className="font-bold text-foreground">Custom Color QR</div>
                  <div className="text-muted-foreground">PNG &amp; Vector Export (Up to 2048px)</div>
                </div>
                <Button asChild size="sm" variant="outline" className="rounded-xl text-xs">
                  <Link to="/tools/qr-generator">Try Generator</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-violet-ink py-16 text-primary-foreground md:py-20">
        <div className="container-app flex flex-col items-center gap-6 text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl text-primary-foreground">
            Start with QRslice in 60 seconds
          </h2>
          <p className="max-w-xl text-lg text-primary-foreground/80">
            Set up your link in bio right from your phone. Free forever with 0% platform cuts.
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
