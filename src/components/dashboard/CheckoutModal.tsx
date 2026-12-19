import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClientOnlyFn, useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Check,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Loader2,
  AlertCircle,
  FlaskConical,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createSubscriptionOrder, verifySubscriptionPayment } from "@/lib/billing.functions";
import {
  CANONICAL_FEE_NOTE,
  PLANS,
  getPlanPrice,
  type BillingCycle,
  type SubscriptionPlan,
} from "@/lib/plans";

const loadRazorpayOnClient = createClientOnlyFn(async () => {
  const { loadRazorpayCheckoutScript } = await import("@/lib/razorpay.client");
  return await loadRazorpayCheckoutScript();
});

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPlan?: SubscriptionPlan;
  initialCycle?: BillingCycle;
  profileId?: string;
  onSuccess?: () => void;
}

interface SandboxOrderState {
  orderId: string;
  amountInr: number;
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  profileId?: string;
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sandboxOrder, setSandboxOrder] = useState<SandboxOrderState | null>(null);

  useEffect(() => {
    if (open) {
      if (initialPlan) setSelectedPlan(initialPlan);
      if (initialCycle) setBillingCycle(initialCycle);
      setErrorMessage(null);
      setSandboxOrder(null);
    }
  }, [open, initialPlan, initialCycle]);

  const createSubOrderFn = useServerFn(createSubscriptionOrder);
  const verifySubPaymentFn = useServerFn(verifySubscriptionPayment);

  const planInfo = PLANS.find((p) => p.id === selectedPlan) || PLANS[1]!;
  const amount = getPlanPrice(selectedPlan, billingCycle);
  const proPrice = getPlanPrice("pro", billingCycle);
  const businessPrice = getPlanPrice("business", billingCycle);

  const invalidateBillingQueries = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["my-profile"] }),
      qc.invalidateQueries({ queryKey: ["my-profiles"] }),
      qc.invalidateQueries({ queryKey: ["subscription-status"] }),
      qc.invalidateQueries({ queryKey: ["subscription-receipts"] }),
      qc.invalidateQueries({ queryKey: ["admin-data"] }),
    ]);
  };

  const handleConfirmSandboxUpgrade = async () => {
    if (!sandboxOrder) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const confirmed = await verifySubPaymentFn({
        data: {
          plan: sandboxOrder.plan,
          billingCycle: sandboxOrder.billingCycle,
          profileId: sandboxOrder.profileId,
          amountInr: sandboxOrder.amountInr,
          razorpayOrderId: sandboxOrder.orderId,
          razorpayPaymentId: `pay_sandbox_${Date.now()}`,
        },
      });

      if (confirmed?.success) {
        await invalidateBillingQueries();
        toast.success(`Subscribed to ${sandboxOrder.plan === "business" ? "Business" : "Pro"}!`, {
          description: `Your ${sandboxOrder.billingCycle} subscription of ₹${sandboxOrder.amountInr.toLocaleString("en-IN")} is now active.`,
        });
        setSandboxOrder(null);
        onOpenChange(false);
        onSuccess?.();
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to complete sandbox upgrade.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        toast.info("Please sign up or sign in to complete subscription checkout.");
        window.location.href = `/sign-up?plan=${selectedPlan}&cycle=${billingCycle}`;
        return;
      }

      // 1. Create server-validated subscription order
      const order = await createSubOrderFn({
        data: {
          plan: selectedPlan,
          billingCycle,
          profileId,
        },
      });

      // 2. If server signals non-production sandbox mode, present explicit sandbox opt-in UI
      if (order.sandbox) {
        setSandboxOrder({
          orderId: order.orderId,
          amountInr: order.amountInr,
          plan: order.plan,
          billingCycle: order.billingCycle,
          profileId: order.profileId,
        });
        setLoading(false);
        return;
      }

      // 3. Open live Razorpay checkout and verify HMAC-SHA256 signature on server
      const scriptLoaded = await loadRazorpayOnClient();
      if (!scriptLoaded || typeof window === "undefined" || !(window as any).Razorpay) {
        throw new Error(
          "Unable to load Razorpay checkout. Please check your connection or disable ad-blockers.",
        );
      }

      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: "QRslice",
        description: `${selectedPlan === "business" ? "Business" : "Pro"} Plan (${billingCycle})`,
        image: "/logo-icon.png",
        order_id: order.orderId,
        prefill: {
          name: order.customer.name,
          email: order.customer.email,
        },
        theme: { color: "#7C3AED" },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id?: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await verifySubPaymentFn({
              data: {
                plan: order.plan,
                billingCycle: order.billingCycle,
                profileId: order.profileId,
                amountInr: order.amountInr,
                razorpayOrderId: response.razorpay_order_id || order.orderId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            });

            if (verified?.success) {
              await invalidateBillingQueries();
              toast.success(`Subscribed to ${order.plan === "business" ? "Business" : "Pro"}!`, {
                description: `Your ${order.billingCycle} subscription of ₹${order.amountInr.toLocaleString("en-IN")} is now active.`,
              });
              onOpenChange(false);
              onSuccess?.();
            }
          } catch (verifyErr: any) {
            const msg = verifyErr?.message || "Payment verification failed.";
            setErrorMessage(msg);
            toast.error(msg);
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      });

      rzp.on("payment.failed", (resp: any) => {
        const msg = resp?.error?.description || "Payment failed. Please try again.";
        setErrorMessage(msg);
        toast.error(msg);
        setLoading(false);
      });

      rzp.open();
    } catch (err: any) {
      console.error("[Checkout] Error processing subscription:", err);
      const msg = err?.message || "Failed to initiate subscription. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-5 sm:p-8">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 shrink-0">
              <Sparkles className="h-4 w-4" />
            </span>
            <DialogTitle className="text-xl font-bold">
              Upgrade to {selectedPlan === "business" ? "Business" : "Pro"}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {CANONICAL_FEE_NOTE}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {sandboxOrder ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 shrink-0">
                  <FlaskConical className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">Sandbox Billing Mode</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Live Razorpay keys are not configured in this non-production environment.
                    Confirm below to activate{" "}
                    <strong className="text-foreground">
                      {sandboxOrder.plan === "business" ? "Business" : "Pro"} (
                      {sandboxOrder.billingCycle})
                    </strong>{" "}
                    for ₹{sandboxOrder.amountInr.toLocaleString("en-IN")} in sandbox mode.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSandboxOrder(null)}
                  disabled={loading}
                  className="sm:flex-1 h-11 rounded-xl"
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmSandboxUpgrade}
                  disabled={loading}
                  className="sm:flex-1 h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Activating...
                    </>
                  ) : (
                    "Complete Sandbox Upgrade"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Billing Cycle Toggle */}
              <div
                role="group"
                aria-label="Billing cycle"
                className="flex items-center justify-center rounded-xl bg-muted/60 p-1"
              >
                <button
                  type="button"
                  aria-pressed={billingCycle === "monthly"}
                  onClick={() => setBillingCycle("monthly")}
                  className={`flex-1 rounded-lg py-1.5 px-2 text-xs font-semibold transition-all cursor-pointer ${
                    billingCycle === "monthly"
                      ? "bg-white text-violet-900 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  type="button"
                  aria-pressed={billingCycle === "annual"}
                  onClick={() => setBillingCycle("annual")}
                  className={`flex-1 rounded-lg py-1.5 px-2 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    billingCycle === "annual"
                      ? "bg-white text-violet-900 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>Annual Billing</span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    Save 20%
                  </span>
                </button>
              </div>

              {/* Plan Selector Cards (Accessible Buttons) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={selectedPlan === "pro"}
                  onClick={() => setSelectedPlan("pro")}
                  className={`text-left cursor-pointer rounded-2xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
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
                    ₹{proPrice.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {billingCycle === "annual" ? "per year (₹119/mo • Save 20%)" : "per month"}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-slate-600">
                    Digital store, clicks analytics, audio/video embeds &amp; custom themes.
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={selectedPlan === "business"}
                  onClick={() => setSelectedPlan("business")}
                  className={`text-left cursor-pointer rounded-2xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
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
                    ₹{businessPrice.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {billingCycle === "annual" ? "per year (₹239/mo • Save 20%)" : "per month"}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-slate-600">
                    Up to 3 creator profiles, custom domain with SSL &amp; 0% fee commissions.
                  </p>
                </button>
              </div>

              {/* Included Features List */}
              <div className="rounded-2xl border border-border/80 bg-pale/40 p-4">
                <span className="text-xs font-bold text-foreground">
                  What&apos;s included in {selectedPlan === "business" ? "Business" : "Pro"}:
                </span>
                <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs text-muted-foreground">
                  {planInfo.features.slice(0, 6).map((feat) => (
                    <li key={feat} className="flex items-center gap-2 min-w-0">
                      <Check className="h-3.5 w-3.5 text-emerald-600 flex-none" />
                      <span className="truncate">{feat}</span>
                    </li>
                  ))}
                  {selectedPlan === "business" && (
                    <li className="flex items-center gap-2 text-violet-900 font-semibold min-w-0">
                      <Check className="h-3.5 w-3.5 text-violet-600 flex-none" />
                      <span>3 Profiles (Link Pages)</span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Canonical Pricing Rule Note */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-xs text-violet-900">
                {CANONICAL_FEE_NOTE}
              </div>

              {/* Primary Checkout CTA */}
              <Button
                type="button"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99]"
                onClick={handleCheckout}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting checkout...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Subscribe to {selectedPlan === "business" ? "Business" : "Pro"} — ₹
                    {amount.toLocaleString("en-IN")}/{billingCycle === "annual" ? "yr" : "mo"}
                  </span>
                )}
              </Button>
            </>
          )}

          <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>256-bit SSL encrypted • Verified via Razorpay • Cancel anytime</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
