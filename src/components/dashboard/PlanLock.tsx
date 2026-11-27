import { useState } from "react";
import {
  Lock,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Share2,
  FileText,
  DollarSign,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProBadge } from "./ProBadge";
import { CheckoutModal } from "./CheckoutModal";

interface PlanLockProps {
  title: string;
  feature?: "store" | "media-kit" | "campaigns" | "domains" | "leads" | string;
  description?: string;
  requiredPlan?: "pro" | "business";
}

export function PlanLock({ title, feature, description, requiredPlan = "pro" }: PlanLockProps) {
  const [open, setOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<"pro" | "business">(requiredPlan);

  const triggerUpgrade = (plan: "pro" | "business" = "pro") => {
    setTargetPlan(plan);
    setOpen(true);
  };

  // Feature-specific preview configurations
  const featureKey = feature || title.toLowerCase();

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Lock className="h-3.5 w-3.5" />
              <span>{requiredPlan === "business" ? "Business Feature" : "Pro Feature"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description ||
                (featureKey.includes("store")
                  ? "Sell digital downloads, e-books, presets, and consulting calls directly from your bio link with zero transaction fees."
                  : featureKey.includes("media")
                    ? "Showcase verified profile analytics, audience demographics, and an interactive rate card to pitch brand sponsorships."
                    : featureKey.includes("domain")
                      ? "Brand your link-in-bio with your own custom root or subdomain (e.g., links.yourbrand.com) with automated SSL."
                      : "Unlock full creator monetization, advanced customization, and growth features.")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                onClick={() => triggerUpgrade(requiredPlan)}
                className="gap-2 bg-primary font-bold shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {requiredPlan === "business"
                    ? "Upgrade to Business — ₹299/mo"
                    : "Upgrade to Pro — ₹149/mo"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              {requiredPlan !== "business" && (
                <Button
                  variant="outline"
                  onClick={() => triggerUpgrade("business")}
                  className="font-medium text-xs"
                >
                  View Business (₹299/mo)
                </Button>
              )}
            </div>
          </div>

          {/* Pricing Highlight Pill */}
          <div className="flex flex-col items-start md:items-end justify-center rounded-2xl border border-border/80 bg-background/80 p-5 min-w-[200px]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Starting at
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-black text-foreground">
                {requiredPlan === "business" ? "₹299" : "₹149"}
              </span>
              <span className="text-xs text-muted-foreground font-semibold">/ month</span>
            </div>
            <span className="mt-2 text-[11px] text-muted-foreground">
              Cancel anytime · No hidden commissions
            </span>
          </div>
        </div>
      </section>

      {/* Feature Preview Mockups */}
      {featureKey.includes("store") && (
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-[#160B33]">
            <img
              src="/images/features/digital-storefront.jpg"
              alt="Digital Storefront 0% Fee"
              className="w-full h-44 sm:h-52 object-cover object-center"
            />
          </div>

          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="font-bold text-foreground text-sm">Storefront Preview</h3>
              <p className="text-xs text-muted-foreground">
                How products look when published on your creator page
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600">
              0% Platform Commission
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            {[
              {
                title: "Creator Presets & LUTs Pack",
                price: "₹499",
                type: "Digital Download (ZIP)",
                sales: "142 orders",
              },
              {
                title: "1-on-1 Content Strategy Call",
                price: "₹1,499",
                type: "30-min Video Call",
                sales: "28 bookings",
              },
              {
                title: "YouTube Growth Blueprint",
                price: "₹299",
                type: "PDF E-Book (42 pgs)",
                sales: "310 orders",
              },
            ].map((p, i) => (
              <div
                key={i}
                className="rounded-2xl border border-border/70 bg-background/60 p-4 space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                    {p.type}
                  </span>
                  <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground">{p.title}</h4>
                  <p className="text-base font-extrabold text-primary mt-1">{p.price}</p>
                </div>
                <div className="flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                  <span>{p.sales}</span>
                  <span className="font-semibold text-emerald-600">Active</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => triggerUpgrade("pro")}
              className="text-xs font-bold"
            >
              Unlock Creator Store with Pro
            </Button>
          </div>
        </div>
      )}

      {featureKey.includes("media") && (
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-[#160B33]">
            <img
              src="/images/features/auto-media-kit.jpg"
              alt="Auto-Updating Creator Media Kit"
              className="w-full h-44 sm:h-52 object-cover object-center"
            />
          </div>

          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="font-bold text-foreground text-sm">Media Kit Pitch Deck Preview</h3>
              <p className="text-xs text-muted-foreground">
                Share verified analytics and rate cards with brands and agencies
              </p>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
              Live Brand Deck
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
            {[
              { label: "Total Audience Reach", val: "185,000+", icon: Share2 },
              { label: "Avg. Engagement Rate", val: "6.8%", icon: TrendingUp },
              { label: "Top Deliverable", val: "Instagram Reel", icon: FileText },
              { label: "Base Sponsorship Rate", val: "₹15,000", icon: DollarSign },
            ].map((stat, i) => (
              <div key={i} className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {stat.label}
                  </span>
                  <stat.icon className="h-4 w-4" />
                </div>
                <p className="text-xl font-black text-foreground mt-2">{stat.val}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => triggerUpgrade("pro")}
              className="text-xs font-bold"
            >
              Generate Your Live Media Kit with Pro
            </Button>
          </div>
        </div>
      )}

      {/* Feature Comparison Checklist */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-bold text-foreground">Zero Commission</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Direct UPI and digital sales go straight to your bank account with 0% platform cuts.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-bold text-foreground">Instant Activation</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Features unlock immediately on your account upon plan activation.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-bold text-foreground">Priority Creator Support</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Direct access to the creator success team and expedited ticket resolution.
          </p>
        </div>
      </div>

      <CheckoutModal open={open} onOpenChange={setOpen} initialPlan={targetPlan} />
    </div>
  );
}
