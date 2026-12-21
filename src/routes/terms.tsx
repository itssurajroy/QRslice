import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () =>
    buildPageHead({
      title: "Terms of Service | QRslice",
      description:
        "Read the QRslice Terms of Service, user rights, acceptable use guidelines, and creator subscription terms.",
      path: "/terms",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terms of Service", path: "/terms" },
        ]),
      ],
    }),
  component: TermsPage,
});

const SECTIONS: LegalSection[] = [
  { id: "acceptance", title: "Acceptance & Eligibility" },
  { id: "services", title: "Description of Services" },
  { id: "accounts", title: "Accounts & Security" },
  { id: "acceptable-use", title: "Acceptable Use Policy" },
  { id: "subscriptions", title: "Subscriptions & Billing" },
  { id: "upi-payments", title: "Direct UPI Payments & Tips" },
  { id: "intellectual-property", title: "Intellectual Property Rights" },
  { id: "termination", title: "Suspension & Termination" },
  { id: "disclaimers", title: "Disclaimers & Liability Limits" },
  { id: "governing-law", title: "Governing Law & Disputes" },
  { id: "updates", title: "Modifications to Terms" },
];

export function TermsPage() {
  return (
    <LegalLayout
      title="Terms of Service"
      subtitle="The rules for using QRslice pages, QR tools, and UPI support buttons."
      lastUpdated="November 17, 2026"
      category="Terms & Legal Conditions"
      sections={SECTIONS}
    >
      {/* Overview callout */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-9 text-sm text-[#17142B] space-y-4 shadow-sm">
        <h2 className="text-lg font-extrabold tracking-tight text-[#17142B] flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-primary" />
          Summary of Key Commitments
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground list-disc pl-4">
          <li>You retain full ownership of all content, links, and media you publish.</li>
          <li>We never take a cut or charge hidden fees on direct creator UPI payments.</li>
          <li>You may cancel monthly or annual subscriptions anytime from your dashboard.</li>
          <li>Malicious QR redirects, phishing, and scam links result in immediate ban.</li>
        </ul>
      </div>

      {/* Section 1 */}
      <section
        id="acceptance"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          1. Acceptance & Eligibility
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Welcome to QRslice (&quot;Platform&quot;, &quot;we&quot;, &quot;us&quot;, or
          &quot;our&quot;). By accessing our website, creating an account, generating QR codes, or
          using our creator tools, you agree to be bound by these Terms of Service ("Terms") and our{" "}
          <Link to="/privacy" className="font-medium text-primary underline underline-offset-2">
            Privacy Policy
          </Link>
          . If you do not agree to all provisions, do not access or use the Platform.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          You must be at least 18 years of age, or the age of legal majority in your jurisdiction,
          to enter into a binding contract. If you are between 13 and 18 years of age, you may use
          the Platform only with the express consent and supervision of a parent or legal guardian.
        </p>
      </section>

      {/* Section 2 */}
      <section
        id="services"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          2. Description of Services
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice is a QR-first creator SaaS platform that enables creators, artists, businesses,
          and public figures to:
        </p>
        <ul className="space-y-2.5 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>Create and host customized, high-speed bio-link pages ("Creator Pages").</li>
          <li>
            Generate and manage dynamic, trackable QR codes that can be re-routed at any time
            without reprinting physical materials.
          </li>
          <li>
            Facilitate direct peer-to-peer and merchant UPI payments and tips with 0% platform fee.
          </li>
          <li>Access visitor analytics, device telemetry, and referral campaign insights.</li>
          <li>Display media embeds, digital products, and brand media kits.</li>
        </ul>
      </section>

      {/* Section 3 */}
      <section
        id="accounts"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          3. Accounts & Password Security
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          When registering an account, you must provide accurate, current, and complete information.
          You are solely responsible for safeguarding your login credentials and for any activities
          or actions under your account. Tell us through the{" "}
          <Link
            to="/contact"
            className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
          >
            contact form
          </Link>{" "}
          if you suspect unauthorized access, and change your password straight away.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We reserve the right to reclaim usernames that violate trademarks, impersonate public
          figures, or remain dormant without public content for over 180 consecutive days.
        </p>
      </section>

      {/* Section 4 */}
      <section
        id="acceptable-use"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          4. Acceptable Use Policy & Zero Tolerance
        </h2>
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-xs text-destructive space-y-2">
          <p className="font-bold flex items-center gap-1.5 text-sm">
            <AlertTriangle className="h-4 w-4" />
            Strictly Prohibited Activities
          </p>
          <p>
            Any violation of the following terms results in instantaneous, permanent account
            termination, revocation of dynamic QR redirects, and reporting to relevant cyber
            authorities:
          </p>
        </div>
        <ul className="space-y-2.5 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            <strong>Deceptive QR Redirects:</strong> Modifying a dynamic QR code destination to
            point to phishing pages, credential harvesters, or malware download payloads.
          </li>
          <li>
            <strong>Financial Scams & UPI Impersonation:</strong> Using QRslice to display
            fraudulent UPI payment IDs, pyramid schemes, unauthorized lotteries, or impersonating
            charities.
          </li>
          <li>
            <strong>Unlawful Content:</strong> Publishing child sexual abuse material (CSAM),
            non-consensual imagery, hate speech, terrorism recruitment, or violent extremist
            materials.
          </li>
          <li>
            <strong>Abuse & Infrastructure Attacks:</strong> Automated scraping, denial of service
            attacks, exploiting API rate limits, or reverse-engineering server functions.
          </li>
        </ul>
      </section>

      {/* Section 5 */}
      <section
        id="subscriptions"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          5. Subscriptions & Billing
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice offers a Free tier alongside paid Pro and Business subscriptions billed monthly or
          annually. Paid plans unlock dynamic QR redirection, custom domains, advanced analytics,
          and branded removals.
        </p>
        <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-ink">Renewal & Cancellation:</p>
          <p>
            Subscriptions automatically renew at the conclusion of each billing period unless
            cancelled prior via your Dashboard settings. For complete refund criteria and money-back
            guarantees, please consult our{" "}
            <Link to="/refund-policy" className="font-semibold text-primary underline">
              Refund Policy
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Section 6 */}
      <section
        id="upi-payments"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          6. Direct UPI Payments & Creator Tips
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice provides payment QR facilitation via the standard Unified Payments Interface (UPI)
          framework governed by the National Payments Corporation of India (NPCI).
        </p>
        <ul className="space-y-2.5 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            <strong>Direct Settlement:</strong> When a supporter scans your creator UPI QR code,
            funds are routed directly from their bank application to your registered Virtual Payment
            Address (VPA). QRslice is neither a bank, an escrow service, nor an intermediary payment
            aggregator.
          </li>
          <li>
            <strong>0% Platform Commission:</strong> We do not deduct or hold commissions on your
            peer-to-peer UPI tips.
          </li>
          <li>
            <strong>Creator Tax Compliance:</strong> You are solely responsible for calculating,
            collecting, reporting, and remitting any applicable Goods & Services Tax (GST) or income
            tax arising from funds received via your Creator Page.
          </li>
        </ul>
      </section>

      {/* Section 7 */}
      <section
        id="intellectual-property"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          7. Intellectual Property Rights
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          <strong>Your Content:</strong> You retain all copyright, trademark, and intellectual
          property rights in the logos, images, descriptions, and media you upload to QRslice. You
          grant QRslice a non-exclusive, worldwide, royalty-free license solely to host, cache,
          display, and format your content for public view.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          <strong>Platform IP:</strong> All platform code, designs, algorithms, QR styling engines,
          and trademarks are the exclusive property of QRslice. You may not copy, modify, or
          commercially resell our proprietary software.
        </p>
      </section>

      {/* Section 8 */}
      <section
        id="termination"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          8. Suspension & Termination
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          You may terminate your account at any time by navigating to Dashboard &gt; Settings &gt;
          Delete Account. Upon deletion, your profile and dynamic QR mappings will be deactivated.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We may suspend or terminate your account immediately without prior notice if you breach
          these Terms, violate legal regulations, or cause harm or liability to any third party or
          our platform infrastructure.
        </p>
      </section>

      {/* Section 9 */}
      <section
        id="disclaimers"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          9. Disclaimers & Limitation of Liability
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          THE PLATFORM IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY
          KIND, EXPRESS OR IMPLIED. WE DO NOT GUARANTEE THAT THE SERVICE WILL BE UNINTERRUPTED,
          ERROR-FREE, OR SECURE AT ALL TIMES.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, QRslice SHALL NOT BE LIABLE FOR ANY INDIRECT,
          INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES, INCLUDING LOSS OF PROFITS, DATA, OR
          GOODWILL, ARISING FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY SHALL NOT EXCEED THE
          AMOUNT PAID BY YOU TO QRslice DURING THE PRECEDING TWELVE (12) MONTHS.
        </p>
      </section>

      {/* Section 10 */}
      <section
        id="governing-law"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          10. Governing Law & Dispute Resolution
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          These Terms and any disputes arising out of or related to them shall be governed by and
          construed in accordance with the laws of India, without regard to conflict of law
          principles.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Before starting formal proceedings, please contact QRslice through the contact form so we
          can try to resolve the issue directly. Nothing in these Terms limits any consumer or
          statutory rights you have under applicable law.
        </p>
      </section>

      {/* Section 11 */}
      <section
        id="updates"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          11. Modifications to Terms
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We may revise these Terms from time to time. When significant updates occur, we will
          notify you via dashboard alert or email at least 15 days before changes take effect. Your
          continued use of the Platform after the effective date constitutes acceptance of the
          revised terms.
        </p>
      </section>

      {/* Bottom CTA to sign up */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="font-extrabold tracking-tight text-[#17142B] text-lg">
            Ready to build your QR-first page?
          </h3>
          <p className="text-[13px] leading-relaxed text-[#4B4763] mt-1">
            Share links, media, and direct UPI tips with 0% platform fees.
          </p>
        </div>
        <Button
          asChild
          className="h-11 shrink-0 rounded-full bg-[#5738F5] hover:bg-[#4328D9] px-6 font-extrabold text-white transition-colors"
        >
          <Link to="/sign-up">
            Create Free Account <ArrowRight className="ml-1.5 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </LegalLayout>
  );
}
