import { useState } from "react";
import {
  Lock,
  ArrowRight,
  TrendingUp,
  Share2,
  FileText,
  DollarSign,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProBadge } from "./ProBadge";
import { CheckoutModal } from "./CheckoutModal";

interface PlanLockProps {
  title: string;
  feature?: "media-kit" | "campaigns" | "domains" | "leads" | string;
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
      <section className="relative overflow-hidden rounded-2xl border border-primary/10 bg-white p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Lock className="h-3.5 w-3.5" />
              <span>{requiredPlan === "business" ? "Business plan" : "Pro plan"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description ||
                (featureKey.includes("media")
                  ? "Share your profile analytics, follower counts and rates with brands."
                  : featureKey.includes("domain")
                    ? "Use your own domain or subdomain (for example links.yourbrand.com) after DNS setup."
                    : "Full analytics and customisation are included with Pro.")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                onClick={() => triggerUpgrade(requiredPlan)}
                className="gap-2 rounded-full bg-[#5738F5] hover:bg-[#4328D9] px-5 font-bold text-white shadow-sm"
              >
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
                  className="rounded-full px-4 font-bold text-xs"
                >
                  View Business (₹299/mo)
                </Button>
              )}
            </div>
          </div>

          {/* Price */}
          <div className="flex flex-col items-start md:items-end justify-center rounded-2xl border border-border/80 bg-background/80 p-5 min-w-[200px]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Starting at
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold text-foreground">
                {requiredPlan === "business" ? "₹299" : "₹149"}
              </span>
              <span className="text-xs text-muted-foreground font-semibold">/ month</span>
            </div>
            <span className="mt-2 text-[11px] text-muted-foreground">Cancel anytime</span>
          </div>
        </div>
      </section>

      {/* Feature Preview Mockups */}
      {featureKey.includes("media") && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6 space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-[#160B33]">
            <img
              src="/images/features/auto-media-kit.webp"
              alt="Auto-Updating Creator Media Kit"
              className="w-full h-44 sm:h-52 object-cover object-center"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#17142B]">Media kit preview</h3>
              <p className="text-xs text-muted-foreground">
                Sample numbers. Your media kit uses your recorded analytics.
              </p>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
              Preview
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
            {[
              { label: "Total reach", val: "185,000+", icon: Share2 },
              { label: "Engagement rate", val: "6.8%", icon: TrendingUp },
              { label: "Deliverable", val: "Instagram Reel", icon: FileText },
              { label: "Base rate", val: "₹15,000", icon: DollarSign },
            ].map((stat, i) => (
              <div key={i} className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {stat.label}
                  </span>
                  <stat.icon className="h-4 w-4" />
                </div>
                <p className="text-xl font-bold text-foreground mt-2">{stat.val}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => triggerUpgrade("pro")}
              className="rounded-full px-5 text-xs font-bold"
            >
              Create media kit with Pro
            </Button>
          </div>
        </div>
      )}

      {/* Feature Comparison Checklist */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold text-foreground">No commission</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            UPI payments go directly to your account. QRslice takes 0%.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold text-foreground">Activation</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Features are available as soon as the plan is active.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold text-foreground">Support</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Support tickets are answered in order received.
          </p>
        </div>
      </div>

      <CheckoutModal open={open} onOpenChange={setOpen} initialPlan={targetPlan} />
    </div>
  );
}
