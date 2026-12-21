import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Code2,
  Lock,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RazorpayCheckoutButton } from "@/components/payment/RazorpayCheckoutButton";
import { supabase } from "@/integrations/supabase/client";
import { checkAccess } from "@/lib/admin";
import type { RazorpaySuccessResponse, RazorpayVerifyResponse } from "@/lib/razorpay.client";

function RazorpayGatePending() {
  return (
    <div
      role="status"
      aria-label="Checking admin access"
      className="flex min-h-screen items-center justify-center gap-2 bg-background px-4 text-sm font-semibold text-muted-foreground"
    >
      <Loader2 className="h-4 w-4 animate-spin text-[#5738F5]" aria-hidden />
      Checking admin access...
    </div>
  );
}

export const Route = createFileRoute("/tools/razorpay-checkout")({
  // Admin-only sandbox: resolve the signed-in user's role on the client
  // (same checkAccess gate as /admin) before any checkout UI renders.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user ?? null;
    if (!user) return { user, access: null };
    const access = await checkAccess();
    return { user, access };
  },
  pendingComponent: RazorpayGatePending,
  head: () => ({
    meta: [
      { title: "Razorpay Standard Checkout Sandbox & Gateway | QRslice" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Test and explore Razorpay Standard Web Checkout with automated order creation, modal checkout, and HMAC-SHA256 signature verification.",
      },
    ],
  }),
  component: RazorpayCheckoutToolPage,
});

function RazorpayCheckoutToolPage() {
  const { user, access } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = Boolean(user && access?.admin && !access.suspended);

  useEffect(() => {
    if (!user) {
      void navigate({
        to: "/sign-in",
        search: { redirect: "/tools/razorpay-checkout" } as any,
        replace: true,
      });
    } else if (!isAdmin) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [user, isAdmin, navigate]);

  const [amountRupees, setAmountRupees] = useState("100");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [description, setDescription] = useState("QRslice Pro & Digital Downloads");
  const [authErrorPrompt, setAuthErrorPrompt] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [paymentResult, setPaymentResult] = useState<{
    payment: RazorpaySuccessResponse;
    verification: RazorpayVerifyResponse;
  } | null>(null);

  const amountNumber = Number(amountRupees);
  const amountValid =
    amountRupees.trim() !== "" &&
    Number.isFinite(amountNumber) &&
    amountNumber >= 1 &&
    amountNumber <= 100000;
  const emailValid =
    customerEmail.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
  const phoneValid =
    customerPhone.trim() === "" || /^[+\d][\d\s-]{7,14}$/.test(customerPhone.trim());
  const formValid = amountValid && emailValid && phoneValid && description.trim().length >= 3;
  const amountPaise = amountValid ? Math.round(amountNumber * 100) : 100;

  const handleSuccess = (data: {
    payment: RazorpaySuccessResponse;
    verification: RazorpayVerifyResponse;
  }) => {
    setAuthErrorPrompt(false);
    setPaymentResult(data);
  };

  const handleError = (err: Error) => {
    const msg = (err?.message || "").toLowerCase();
    if (
      msg.includes("401") ||
      msg.includes("unauthorized") ||
      msg.includes("sign in") ||
      msg.includes("authentication")
    ) {
      setAuthErrorPrompt(true);
    } else {
      setPaymentError(err?.message || "Payment could not be started. Please try again.");
    }
  };

  // Signed-out visitors go to sign-in and signed-in non-admins go to
  // their dashboard (effect above); never render the sandbox for them.
  if (!isAdmin) {
    return <RazorpayGatePending />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12 md:py-16"
      >
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-violet-200 bg-[#EEEAFE] px-3 py-1 text-center text-xs font-semibold text-[#4328D9]">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Razorpay Standard Web Checkout Integration</span>
          </div>
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            Razorpay Payment Gateway Sandbox
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Test the complete 3-step payment flow: backend order creation, frontend popup modal, and
            cryptographic HMAC-SHA256 signature verification.
          </p>
        </div>

        {authErrorPrompt && (
          <div
            role="alert"
            className="mb-8 flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <Lock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-foreground">
                  Sign in required to create Razorpay orders
                </p>
                <p className="text-muted-foreground mt-0.5">
                  <code className="font-mono">/api/create-order</code> requires an authenticated
                  QRslice session to protect merchant order creation.
                </p>
              </div>
            </div>
            <Button asChild size="sm" className="min-h-11 shrink-0 rounded-xl">
              <Link to="/sign-in" search={{ redirect: "/tools/razorpay-checkout" } as any}>
                Sign in to test
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Form Controls */}
          <div className="md:col-span-6 bg-card border border-border rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Checkout Parameters</span>
            </h2>

            <div>
              <label
                htmlFor="rzp-amount"
                className="text-xs font-bold text-foreground block mb-1.5"
              >
                Amount (INR ₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="rzp-amount"
                  type="number"
                  inputMode="numeric"
                  aria-invalid={!amountValid}
                  aria-describedby="rzp-amount-hint"
                  min="1"
                  step="1"
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="pl-8 text-sm font-semibold rounded-2xl h-11"
                  placeholder="100"
                />
              </div>
              <p id="rzp-amount-hint" className="mt-1 text-xs tabular-nums text-muted-foreground">
                {amountValid ? `Converted to ${amountPaise} paise.` : "Enter ₹1 to ₹1,00,000."}
              </p>
            </div>

            <div>
              <label
                htmlFor="rzp-description"
                className="text-xs font-bold text-foreground block mb-1.5"
              >
                Product / Description
              </label>
              <Input
                id="rzp-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-sm rounded-2xl h-11"
                placeholder="Digital Download"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rzp-customer-name"
                  className="text-xs font-bold text-foreground block mb-1.5"
                >
                  Customer Name
                </label>
                <Input
                  id="rzp-customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="text-sm rounded-2xl h-11"
                  placeholder="Full Name"
                />
              </div>
              <div>
                <label
                  htmlFor="rzp-customer-email"
                  className="text-xs font-bold text-foreground block mb-1.5"
                >
                  Customer Email
                </label>
                <Input
                  id="rzp-customer-email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={!emailValid}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="text-sm rounded-2xl h-11"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="rzp-customer-phone"
                className="text-xs font-bold text-foreground block mb-1.5"
              >
                Phone Number (Optional)
              </label>
              <Input
                id="rzp-customer-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={!phoneValid}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="text-sm rounded-2xl h-11"
                placeholder="+91 90000 00000"
              />
            </div>

            {!formValid && (
              <div
                role="alert"
                className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive"
              >
                {!amountValid
                  ? "Enter an amount between ₹1 and ₹1,00,000."
                  : !emailValid
                    ? "Enter a valid customer email, or leave it blank."
                    : !phoneValid
                      ? "Enter a valid phone number, or leave it blank."
                      : "Enter a description of at least 3 characters."}
              </div>
            )}
            {paymentError && (
              <div
                role="alert"
                className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive"
              >
                {paymentError}
              </div>
            )}
            <div className="pt-2">
              {formValid ? (
                <RazorpayCheckoutButton
                  amountPaise={amountPaise}
                  currency="INR"
                  name="QRslice Creator Store"
                  description={description}
                  customerName={customerName}
                  customerEmail={customerEmail}
                  customerContact={customerPhone}
                  onSuccess={handleSuccess}
                  onError={handleError}
                />
              ) : (
                <Button type="button" disabled className="min-h-11 w-full rounded-2xl">
                  Fix the details above to continue
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border/60 pt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                Verified HMAC-SHA256
              </span>
              <span className="font-medium text-amber-800">
                Check your Razorpay mode before paying — live keys charge real money
              </span>
            </div>
          </div>

          {/* Flow & Verification Inspector */}
          <div className="md:col-span-6 space-y-4">
            <div className="bg-card border border-border rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-primary" />
                  <span>Architecture &amp; Integration Specs</span>
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-muted/40 rounded-2xl border border-border/70 space-y-1">
                  <p className="font-bold text-foreground">Step 1: Order Creation (Backend)</p>
                  <p className="text-muted-foreground font-mono text-xs">POST /api/create-order</p>
                  <p className="text-muted-foreground">
                    Requires authenticated session, validates amount &ge; 100 paise, authenticates
                    with Razorpay API, and returns order ID.
                  </p>
                </div>

                <div className="p-3 bg-muted/40 rounded-2xl border border-border/70 space-y-1">
                  <p className="font-bold text-foreground">Step 2: Web Checkout Modal (Frontend)</p>
                  <p className="text-muted-foreground">
                    Loads <code className="font-mono text-primary">checkout.js</code>, opens
                    Razorpay popup modal, and gathers payment credentials.
                  </p>
                </div>

                <div className="p-3 bg-muted/40 rounded-2xl border border-border/70 space-y-1">
                  <p className="font-bold text-foreground">
                    Step 3: Signature Verification (Backend)
                  </p>
                  <p className="text-muted-foreground font-mono text-xs">
                    POST /api/verify-payment
                  </p>
                  <p className="text-muted-foreground">
                    Computes{" "}
                    <code className="font-mono text-primary">
                      HMAC-SHA256(order_id + &quot;|&quot; + payment_id, secret)
                    </code>{" "}
                    and rejects invalid signatures with HTTP 400.
                  </p>
                </div>
              </div>
            </div>

            {/* Live Result Output */}
            {paymentResult && (
              <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-3xl p-4 sm:p-6 space-y-3 animate-in fade-in">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Payment Successfully Verified!</span>
                </div>
                <div className="space-y-1 break-all rounded-2xl border border-emerald-500/20 bg-background/80 p-3 font-mono text-xs text-foreground">
                  <p>
                    <span className="text-muted-foreground">Payment ID:</span>{" "}
                    {paymentResult.payment.razorpay_payment_id}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Order ID:</span>{" "}
                    {paymentResult.payment.razorpay_order_id}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Signature:</span>{" "}
                    {paymentResult.payment.razorpay_signature.slice(0, 16)}...
                  </p>
                  <p>
                    <span className="text-muted-foreground">Status:</span>{" "}
                    {paymentResult.verification.message}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
