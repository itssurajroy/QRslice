import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { RefreshCw, CreditCard, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/refund-policy")({
  head: () =>
    buildPageHead({
      title: "Refund & Cancellation Policy | QRslice",
      description:
        "Clear, transparent refund and cancellation policy for QRslice subscriptions, creator UPI transactions, and billing disputes.",
      path: "/refund-policy",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Refund Policy", path: "/refund-policy" },
        ]),
      ],
    }),
  component: RefundPolicyPage,
});

const SECTIONS: LegalSection[] = [
  { id: "overview", title: "Overview & Principles" },
  { id: "subscriptions", title: "Subscriptions & Refunds" },
  { id: "cancellations", title: "Cancellation Process" },
  { id: "upi-tips", title: "Creator Direct UPI Tips" },
  { id: "request-refund", title: "How to Request a Refund" },
  { id: "chargebacks", title: "Disputes & Chargebacks" },
];

export function RefundPolicyPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      subtitle="How subscription refunds and cancellations work, and what happens with direct UPI payments to creators."
      lastUpdated="November 17, 2026"
      category="Billing & Cancellation"
      sections={SECTIONS}
    >
      {/* Policy highlights */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-9 text-sm text-[#17142B] space-y-4 shadow-sm">
        <h2 className="text-lg font-extrabold tracking-tight text-[#17142B] flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-primary" />
          At a Glance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Subscription Refunds:</strong> Refund requests are reviewed individually on
              a case-by-case basis through our support team.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Instant Cancellation:</strong> Cancel auto-renew anytime with 1 click from
              your billing dashboard. No phone calls or retention friction.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Direct UPI Tips:</strong> Since supporter UPI payments settle directly into
              the creator's bank account, tips are non-refundable by QRslice.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Refund Processing:</strong> Approved refunds are returned to your original
              payment method according to your payment provider's settlement schedule.
            </span>
          </div>
        </div>
      </div>

      {/* Section 1 */}
      <section
        id="overview"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          1. Overview & Principles
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          At QRslice, we strive to build software that creators love. If you ever feel that our paid
          tools have not met your expectations, we want to make the resolution straightforward and
          fair. This Refund & Cancellation Policy outlines the conditions under which refunds are
          issued for QRslice platform services.
        </p>
      </section>

      {/* Section 2 */}
      <section
        id="subscriptions"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          2. Subscriptions & Refunds
        </h2>
        <div className="space-y-3 text-[15px] leading-[1.8] text-[#4B4763]">
          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-2">
            <p className="font-semibold text-ink">Paid Subscriptions (Pro & Business):</p>
            <p className="text-xs">
              Paid plans provide immediate access to digital software features. You can cancel
              renewal at any time from your dashboard. Refund requests for duplicate charges,
              billing errors, or other eligible issues are reviewed case by case by contacting{" "}
              <a
                href="mailto:support@qrslice.com"
                className="font-semibold text-primary underline"
              >
                support@qrslice.com
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Section 3 */}
      <section
        id="cancellations"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          3. Cancellation Process & Plan Expiration
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          You may cancel your subscription at any time without penalty:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-muted-foreground">
          <li>
            Log in to your account and open the <strong>Dashboard</strong>.
          </li>
          <li>
            Navigate to <strong>Settings &gt; Billing</strong>.
          </li>
          <li>
            Click <strong>Cancel Subscription</strong> and confirm your choice.
          </li>
        </ol>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Upon cancellation, your subscription will not renew at the next billing date. You will
          retain full access to all Pro or Business features until the final day of your current
          paid cycle. Once the cycle concludes, your account gracefully transitions to the Free
          tier; your public link and basic QR code remain operational.
        </p>
      </section>

      {/* Section 4 */}
      <section
        id="upi-tips"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          4. Creator Direct UPI Tips
        </h2>
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-ink">Direct Bank Settlement Clarification:</p>
          <p>
            QRslice facilitates peer-to-peer and merchant UPI QR codes (via Google Pay, PhonePe,
            Paytm, BHIM, Cred, etc.). All funds sent by supporters transfer{" "}
            <strong>directly</strong> into the creator's linked bank account without passing through
            or being held in any QRslice wallet or escrow account.
          </p>
        </div>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Because QRslice does not handle or hold creator tip funds,{" "}
          <strong>
            QRslice cannot directly issue refunds for tips or donations paid through a creator's
            page
          </strong>
          . Supporters who require a refund must contact the creator directly via the social or
          email channels provided on their profile.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          <strong>Fraud & Scam Reports:</strong> If you believe a creator page is engaging in
          fraudulent fundraising, fake giveaways, or scam sales, please report the page through the{" "}
          <Link
            to="/contact"
            className="font-bold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
          >
            contact form
          </Link>{" "}
          so it can be reviewed.
        </p>
      </section>

      {/* Section 5 */}
      <section
        id="request-refund"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          5. How to Request a Refund
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          To initiate an eligible refund for your subscription, submit a request via one of the
          following channels:
        </p>
        <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            <span>
              <strong>Contact form:</strong>{" "}
              <Link
                to="/contact"
                className="font-bold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
              >
                Send a billing request
              </Link>{" "}
              and pick the refund category.
            </span>
          </div>
          <p>
            Please include your registered account email, subscription invoice ID, and a brief note
            explaining your reason for the refund request.
          </p>
          <div className="flex items-center gap-2 text-ink font-medium">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>Keep any reference shown after you submit, and include your invoice ID.</span>
          </div>
        </div>
      </section>

      {/* Section 7 */}
      <section
        id="chargebacks"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          7. Disputes & Chargebacks
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We strongly encourage reaching out to us directly before initiating a chargeback or
          dispute with your credit card provider or bank. Fraudulent or bad-faith chargebacks may
          result in suspension of your account and forfeiture of dynamic QR redirects. We are
          committed to resolving all legitimate grievances swiftly and amicably.
        </p>
      </section>

      {/* Contact box */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="font-extrabold tracking-tight text-[#17142B] text-lg">
            Have questions about an invoice?
          </h3>
          <p className="text-[13px] leading-relaxed text-[#4B4763] mt-1">
            Send the contact form with your invoice reference and we will take it from there.
          </p>
        </div>
        <Button
          asChild
          className="h-11 shrink-0 rounded-full bg-[#5738F5] hover:bg-[#4328D9] px-6 font-extrabold text-white transition-colors"
        >
          <Link to="/contact">Contact Support</Link>
        </Button>
      </div>
    </LegalLayout>
  );
}
