import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import {
  RefreshCw,
  CreditCard,
  ShieldCheck,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Refund & Cancellation Policy | QRslice" },
      {
        name: "description",
        content:
          "Clear, transparent refund and cancellation policy for QRslice subscriptions, creator UPI transactions, and billing disputes.",
      },
      { property: "og:title", content: "Refund & Cancellation Policy | QRslice" },
      {
        property: "og:description",
        content:
          "Clear, transparent refund and cancellation policy for QRslice subscriptions, creator UPI transactions, and billing disputes.",
      },
    ],
  }),
  component: RefundPolicyPage,
});

const SECTIONS: LegalSection[] = [
  { id: "overview", title: "Overview & Principles" },
  { id: "subscriptions", title: "SaaS Subscriptions & 7-Day Guarantee" },
  { id: "cancellations", title: "Cancellation Process" },
  { id: "upi-tips", title: "Creator Direct UPI Tips & Store Items" },
  { id: "merchandise", title: "Custom QR Prints & Physical Assets" },
  { id: "request-refund", title: "How to Request a Refund" },
  { id: "chargebacks", title: "Disputes & Chargebacks" },
];

export function RefundPolicyPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      subtitle="We believe in fair, predictable, and transparent billing. Understand our 7-day money-back guarantee, subscription cancellation guidelines, and UPI mediation policies."
      lastUpdated="November 17, 2026"
      category="Billing & Cancellation"
      sections={SECTIONS}
    >
      {/* Policy highlights */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-sm text-foreground space-y-3">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-primary" />
          At a Glance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>7-Day Money-Back Guarantee:</strong> Full 100% refund for first-time annual
              Pro and Business subscribers within 7 days.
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
              <strong>Fast Bank Processing:</strong> Approved refunds are credited back to your
              original payment method within 5–7 business days.
            </span>
          </div>
        </div>
      </div>

      {/* Section 1 */}
      <section id="overview" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">1. Overview & Principles</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          At QRslice, we strive to build software that creators love. If you ever feel that our paid
          tools have not met your expectations, we want to make the resolution straightforward and
          fair. This Refund & Cancellation Policy outlines the conditions under which refunds are
          issued for QRslice platform services.
        </p>
      </section>

      {/* Section 2 */}
      <section id="subscriptions" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          2. SaaS Subscriptions & 7-Day Money-Back Guarantee
        </h2>
        <div className="space-y-3 text-sm text-muted-foreground">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <p className="font-semibold text-ink">Annual Subscriptions (Pro & Business):</p>
            <p className="text-xs">
              If you purchase a new annual subscription and decide that QRslice is not right for
              your needs, you may request a{" "}
              <strong>100% full refund within seven (7) calendar days</strong> of your initial
              purchase date. No questions asked.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <p className="font-semibold text-ink">Monthly Subscriptions:</p>
            <p className="text-xs">
              Monthly subscriptions provide immediate access to premium features (dynamic QR
              routing, custom domains, white-label attribution). Because server resources and edge
              bandwidth are provisioned immediately upon upgrade, monthly payments are generally
              non-refundable for the active billing month. However, if platform service downtime
              exceeds 12 consecutive hours or billing occurred due to a verifiable technical glitch,
              a full or prorated refund will be promptly issued.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3 */}
      <section id="cancellations" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">3. Cancellation Process & Plan Expiration</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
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
        <p className="text-sm text-muted-foreground leading-relaxed">
          Upon cancellation, your subscription will not renew at the next billing date. You will
          retain full access to all Pro or Business features until the final day of your current
          paid cycle. Once the cycle concludes, your account gracefully transitions to the Free
          tier; your public link and basic QR code remain operational.
        </p>
      </section>

      {/* Section 4 */}
      <section id="upi-tips" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          4. Creator Direct UPI Tips & Digital Store Transactions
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
        <p className="text-sm text-muted-foreground leading-relaxed">
          Because QRslice does not handle or hold creator tip funds,{" "}
          <strong>
            QRslice cannot directly issue refunds for tips, donations, or merchandise purchased
            through a creator's page
          </strong>
          . Supporters who require a refund must contact the creator directly via the social or
          email channels provided on their profile.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          <strong>Fraud & Scam Reports:</strong> If you believe a creator page is engaging in
          fraudulent fundraising, fake giveaways, or scam sales, please report the page to{" "}
          <a href="mailto:safety@qrslice.com" className="text-primary font-semibold underline">
            safety@qrslice.com
          </a>
          . We promptly investigate and ban fraudulent accounts.
        </p>
      </section>

      {/* Section 5 */}
      <section id="merchandise" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          5. Custom Dynamic QR Merchandise & Physical Stickers
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Physical merchandise, NFC cards, or customized dynamic QR stickers produced via partner
          print facilities are custom-manufactured on demand. Once a print job has been sent to
          production, orders cannot be cancelled or refunded, except in instances where items arrive
          physically damaged or with printing defects. In such cases, contact us with photographic
          evidence within 48 hours of delivery for a free reprint or full credit.
        </p>
      </section>

      {/* Section 6 */}
      <section id="request-refund" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">6. How to Request a Refund</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          To initiate an eligible refund for your subscription, submit a request via one of the
          following channels:
        </p>
        <div className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            <span>
              <strong>Email:</strong>{" "}
              <a href="mailto:billing@qrslice.com" className="text-primary font-medium underline">
                billing@qrslice.com
              </a>
            </span>
          </div>
          <p>
            Please include your registered account email, subscription invoice ID, and a brief note
            explaining your reason for the refund request.
          </p>
          <div className="flex items-center gap-2 text-ink font-medium">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>Our billing team will review and respond within 24–48 business hours.</span>
          </div>
        </div>
      </section>

      {/* Section 7 */}
      <section id="chargebacks" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">7. Disputes & Chargebacks</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We strongly encourage reaching out to us directly before initiating a chargeback or
          dispute with your credit card provider or bank. Fraudulent or bad-faith chargebacks may
          result in suspension of your account and forfeiture of dynamic QR redirects. We are
          committed to resolving all legitimate grievances swiftly and amicably.
        </p>
      </section>

      {/* Contact box */}
      <div className="rounded-2xl border border-border bg-pale/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-ink text-base">Have questions about an invoice?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Our finance and creator billing team is ready to assist you.
          </p>
        </div>
        <Button asChild size="sm" className="shrink-0">
          <Link to="/contact">Contact Support</Link>
        </Button>
      </div>
    </LegalLayout>
  );
}
