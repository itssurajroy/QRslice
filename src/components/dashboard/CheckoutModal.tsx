import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Check,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Zap,
  ArrowRight,
  Layers,
  Lock,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import {
  createCheckoutSession,
  confirmSubscriptionMock,
  getPlanPrice,
  type BillingCycle,
  type SubscriptionPlan,
} from "@/lib/billing.functions";
import { PLANS } from "@/lib/plans";

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPlan?: SubscriptionPlan;
  initialCycle?: BillingCycle;
  profileId?: string;
  onSuccess?: () => void;
}

export function CheckoutModal({
  open,
  onOpenChange,
  initialPlan = "pro",
  initialCycle = "monthly",
  profileId,
  onSuccess,
}: CheckoutModalProps) {
  const qc = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialCycle);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialPlan) setSelectedPlan(initialPlan);
      if (initialCycle) setBillingCycle(initialCycle);
    }
  }, [open, initialPlan, initialCycle]);

  const createSessionFn = useServerFn(createCheckoutSession);
  const confirmMockFn = useServerFn(confirmSubscriptionMock);

  const planInfo = PLANS.find((p) => p.id === selectedPlan) || PLANS[1]!;
  const amount = getPlanPrice(selectedPlan, billingCycle);

  const handleCheckout = async () => {
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        toast.info("Please sign up or sign in to complete subscription checkout.");
        window.location.href = `/sign-up?plan=${selectedPlan}&cycle=${billingCycle}`;
        return;
      }

      // 1. Create checkout session intent
      const session = await createSessionFn({
        data: {
          plan: selectedPlan,
          billingCycle,
          profileId,
        },
      });

      // 2. Direct activation & verification
      const confirmed = await confirmMockFn({
        data: {
          plan: selectedPlan,
          billingCycle,
          profileId,
        },
      });

      if (confirmed?.success) {
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["my-profile"] }),
          qc.invalidateQueries({ queryKey: ["my-profiles"] }),
          qc.invalidateQueries({ queryKey: ["subscription-status"] }),
          qc.invalidateQueries({ queryKey: ["admin-data"] }),
        ]);

        toast.success(
          `🎉 Successfully subscribed to ${selectedPlan === "business" ? "Business" : "Pro"}!`,
          {
            description: `Your ${billingCycle} subscription of ₹${amount} is now active.`,
          },
        );

        onOpenChange(false);
        onSuccess?.();
      }
    } catch (err: any) {
      console.error("[Checkout] Error processing subscription:", err);
      toast.error(err?.message || "Failed to initiate subscription. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <DialogTitle className="text-xl font-bold">Pro — billing opens soon</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            0% platform fees on every plan. Only your payment gateway's ~2% applies. Monthly
            billing, pay by UPI, GST invoice included.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-5">
          {/* Billing Cycle Toggle */}
          <div className="flex items-center justify-center rounded-xl bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                billingCycle === "monthly"
                  ? "bg-white text-violet-900 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("annual")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                billingCycle === "annual"
                  ? "bg-white text-violet-900 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Annual Billing
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                Save 20%
              </span>
            </button>
          </div>

          {/* Plan Selector Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Pro Card */}
            <div
              onClick={() => setSelectedPlan("pro")}
              className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                selectedPlan === "pro"
                  ? "border-violet-600 bg-violet-50/50 shadow-sm ring-2 ring-violet-500/20"
                  : "border-border bg-card hover:border-violet-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                  Pro
                </span>
                {selectedPlan === "pro" && <Check className="h-4 w-4 text-violet-600" />}
              </div>
              <div className="mt-2 text-2xl font-black text-foreground">
                {billingCycle === "annual" ? "₹1,430" : "₹149"}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {billingCycle === "annual" ? "per year (₹119/mo • Save 20%)" : "per month"}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-600">
                Digital store, clicks analytics, audio/video embeds & custom themes.
              </p>
            </div>

            {/* Business Card */}
            <div
              onClick={() => setSelectedPlan("business")}
              className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                selectedPlan === "business"
                  ? "border-violet-600 bg-violet-50/50 shadow-sm ring-2 ring-violet-500/20"
                  : "border-border bg-card hover:border-violet-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                  Business
                </span>
                {selectedPlan === "business" && <Check className="h-4 w-4 text-violet-600" />}
              </div>
              <div className="mt-2 text-2xl font-black text-foreground">
                {billingCycle === "annual" ? "₹2,870" : "₹299"}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {billingCycle === "annual" ? "per year (₹239/mo • Save 20%)" : "per month"}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-600">
                Up to 3 creator profiles, custom domain with SSL & 0% fee commissions.
              </p>
            </div>
          </div>

          {/* Included Features List */}
          <div className="rounded-2xl border border-border/80 bg-pale/40 p-4">
            <span className="text-xs font-bold text-foreground">
              What's included in {selectedPlan === "business" ? "Business" : "Pro"}:
            </span>
            <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs text-muted-foreground">
              {planInfo.features.slice(0, 6).map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-emerald-600 flex-none" />
                  <span className="truncate">{feat}</span>
                </li>
              ))}
              {selectedPlan === "business" && (
                <li className="flex items-center gap-2 text-violet-900 font-semibold">
                  <Check className="h-3.5 w-3.5 text-violet-600 flex-none" />
                  <span>3 Profiles (Link Pages)</span>
                </li>
              )}
            </ul>
          </div>

          {/* Canonical Pricing Rule Note */}
          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-xs text-violet-900">
            0% platform fees on every plan. Only your payment gateway's ~2% applies. Monthly
            billing, pay by UPI, GST invoice included.
          </div>

          {/* Submit Action Button */}
          <Button
            className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99]"
            onClick={() => {
              toast.info("Pro — billing opens soon. You are on the early access priority list!");
              onOpenChange(false);
            }}
          >
            <span className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4" />
              Pro — billing opens soon (Notify me)
            </span>
          </Button>

          <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            256-bit SSL encrypted • Early priority notification • Cancel anytime
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
