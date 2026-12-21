import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { ShieldCheck, Lock, Eye, FileSpreadsheet, CheckCircle2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    buildPageHead({
      title: "Privacy Policy | QRslice",
      description:
        "How QRslice collects, uses, and protects creator and visitor data, and the choices you have over it.",
      path: "/privacy",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ]),
      ],
    }),
  component: PrivacyPage,
});

const SECTIONS: LegalSection[] = [
  { id: "statutory", title: "Statutory Scope & Fiduciary" },
  { id: "data-collected", title: "Data We Collect" },
  { id: "scan-telemetry", title: "Scan Telemetry & Privacy" },
  { id: "legal-basis", title: "Legal Grounds for Processing" },
  { id: "data-usage", title: "How We Use Your Information" },
  { id: "sharing-storage", title: "Sub-Processors & Data Storage" },
  { id: "advertising", title: "Advertising & Google AdSense" },
  { id: "retention", title: "Data Retention & Erasure" },
  { id: "dpdp-rights", title: "Your Rights under DPDP Act & GDPR" },
  { id: "security", title: "Security Measures & Standards" },
  { id: "minors", title: "Children's Privacy Protections" },
  { id: "grievance-officer", title: "Questions & Contact" },
];

export function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="What QRslice collects, why, and how to export or delete your data."
      lastUpdated="December 20, 2026"
      category="Data Protection & Privacy"
      sections={SECTIONS}
    >
      {/* Privacy Highlights Box */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-9 text-sm text-[#17142B] space-y-4 shadow-sm">
        <h2 className="text-lg font-extrabold tracking-tight text-[#17142B] flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Our Core Privacy Principles
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Zero Password Harvesting:</strong> Passwords are cryptographically salted and
              hashed via Supabase Auth; no plain text is ever accessible.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Privacy-Preserving Telemetry:</strong> Visitor IP addresses are immediately
              hashed for rate-limiting and fraud prevention; no raw IPs stored permanently.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>No Data Selling:</strong> We do not sell or rent personal information to data
              brokers. Advertising, where shown on public pages, is described in section 7.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>
              <strong>Full Data Portability:</strong> Export or delete your creator page data,
              links, and metrics at any time.
            </span>
          </div>
        </div>
      </div>

      {/* Section 1 */}
      <section
        id="statutory"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          1. Statutory Scope & Data Fiduciary
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          This Privacy Policy applies to personal data processed by QRslice (&quot;we&quot;,
          &quot;us&quot;, or &quot;our&quot;). QRslice is built for creators in India, and this
          policy is written with the Digital Personal Data Protection Act, 2023 (India) in mind.
          Where another privacy law applies to you, the rights described below apply to the extent
          that law requires.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          This Policy covers all visitors to our marketing pages, registered creators managing
          pages, and end-users scanning QR codes generated via our platform.
        </p>
      </section>

      {/* Section 2 */}
      <section
        id="data-collected"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          2. Categories of Data We Collect
        </h2>
        <div className="space-y-3 text-[15px] leading-[1.8] text-[#4B4763]">
          <p>We collect data across three distinct categories:</p>
          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-3">
            <div>
              <p className="font-semibold text-ink">A. Information You Voluntarily Provide:</p>
              <p className="text-xs mt-1">
                Account information (full name, email address, password hash), profile details
                (custom username, bio, avatar, background images), social links, products, media kit
                metrics, and contact form submissions.
              </p>
            </div>
            <div className="h-px bg-border/60" />
            <div>
              <p className="font-semibold text-ink">B. Financial & Subscription Metadata:</p>
              <p className="text-xs mt-1">
                Your selected subscription tier, billing period, invoice identifiers, and payment
                gateway transaction tokens (processed via Razorpay). For creators accepting direct
                UPI tips, we store your public UPI Virtual Payment Address (VPA) solely to render
                payment QR codes. We never access your banking credentials or PINs.
              </p>
            </div>
            <div className="h-px bg-border/60" />
            <div>
              <p className="font-semibold text-ink">C. Technical & Usage Diagnostics:</p>
              <p className="text-xs mt-1">
                Browser type, operating system, referrer URL, device category (mobile, desktop,
                tablet), and approximate geographic region (country/city level derived from IP, with
                raw IP discarded).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 */}
      <section
        id="scan-telemetry"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          3. QR Scan Telemetry & Privacy Safeguards
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          When an individual scans a QR code or opens a QRslice creator page, our servers record
          aggregated telemetry to provide analytics to creators (such as total scans, click counts,
          and peak traffic times).
        </p>
        <div className="rounded-xl border border-border bg-pale/50 p-4 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-ink">How we protect visitor privacy during scans:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>
              QRslice scan telemetry does not track personal identity or use persistent cross-site
              cookies. Advertising cookies, where ads are shown, are separate - see section 7.
            </li>
            <li>We do NOT request precise GPS or mobile location permissions.</li>
            <li>
              IP addresses are immediately one-way cryptographic salted-hashed into an anonymous
              hash ("hit_rate") used solely to detect bot attacks and count unique scans.
            </li>
          </ul>
        </div>
      </section>

      {/* Section 4 */}
      <section
        id="legal-basis"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          4. Legal Grounds for Processing (DPDP & GDPR)
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-[#EEEAFE] shadow-sm">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="bg-[#EEEAFE]/80 text-[#17142B] font-extrabold">
              <tr>
                <th className="px-4 py-3.5 border-b border-[#DDD3FF]/70">Purpose</th>
                <th className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Legal Ground (DPDP Act)
                </th>
                <th className="px-4 py-3.5 border-b border-[#DDD3FF]/70">Legal Ground (GDPR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              <tr>
                <td className="p-3 font-medium text-ink">Account setup & page hosting</td>
                <td className="px-4 py-3.5 leading-relaxed">Consent & Legitimate Use</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Performance of Contract (Art. 6(1)(b))
                </td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">Subscription billing & tax records</td>
                <td className="px-4 py-3.5 leading-relaxed">Legal Obligation</td>
                <td className="px-4 py-3.5 leading-relaxed">Legal Obligation (Art. 6(1)(c))</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">DDoS mitigation & fraud prevention</td>
                <td className="px-4 py-3.5 leading-relaxed">Legitimate Use (Sec. 7)</td>
                <td className="px-4 py-3.5 leading-relaxed">Legitimate Interests (Art. 6(1)(f))</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">Marketing newsletters (optional)</td>
                <td className="px-4 py-3.5 leading-relaxed">Affirmative Consent</td>
                <td className="px-4 py-3.5 leading-relaxed">Freely Given Consent (Art. 6(1)(a))</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5 */}
      <section
        id="data-usage"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          5. How We Use Your Information
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We use personal and operational data exclusively for legitimate operational purposes:
        </p>
        <ul className="space-y-2 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>Delivering dynamic QR code resolution and instant page redirection.</li>
          <li>Rendering your public creator page and generating branded offline QR assets.</li>
          <li>
            Displaying visitor scan volume, top links, and referrer sources in your analytics.
          </li>
          <li>Preventing spam, abuse, phishing attempts, and unauthorized account takeovers.</li>
          <li>
            Sending critical transactional notices, password reset links, and billing invoices.
          </li>
        </ul>
      </section>

      {/* Section 6 */}
      <section
        id="sharing-storage"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          6. Sub-Processors & Data Storage
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We use infrastructure providers to run the service, including:
        </p>
        <ul className="space-y-2.5 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            <strong>Supabase:</strong> Cloud database, authentication, and private file storage.
          </li>
          <li>
            <strong>Razorpay:</strong> Payment gateway for card, netbanking, UPI, and subscription
            charges where a gateway is used.
          </li>
          <li>
            <strong>Google (AdSense):</strong> Advertising on public pages, where ads are shown. See
            section 7 for the cookies Google may set and how to opt out.
          </li>
        </ul>
      </section>

      {/* Section 7 */}
      <section
        id="advertising"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          7. Advertising & Google AdSense
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice may show advertising on its public pages, such as the free tool pages, through
          Google AdSense. Ads are not shown inside your dashboard or on creator profile pages. When
          ads are shown, Google and its partners may place and read cookies or similar identifiers
          on your device to serve ads, measure ad performance, and - where you have consented -
          personalize ads based on your visits to this and other websites. These are third-party
          cookies set by Google, not by QRslice, and Google's use of that data is governed by
          Google's own policies.
        </p>
        <ul className="space-y-2 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            You can review and turn off personalized advertising at{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
            >
              adssettings.google.com
            </a>
            .
          </li>
          <li>
            How Google uses data from sites that use its services is explained at{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
            >
              policies.google.com/technologies/partner-sites
            </a>
            .
          </li>
          <li>
            You can also decline optional cookies in the QRslice cookie banner, or block and delete
            cookies in your browser settings. See our{" "}
            <Link
              to="/cookie-policy"
              className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
            >
              Cookie Policy
            </Link>{" "}
            for the advertising cookie category.
          </li>
        </ul>
      </section>

      {/* Section 8 */}
      <section
        id="retention"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          8. Data Retention & Erasure Policy
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We retain your account data for as long as your account is active. When you delete your
          account via the Dashboard or request erasure:
        </p>
        <ul className="space-y-2 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>Your public profile and bio links are taken offline immediately.</li>
          <li>All uploaded avatar images and media kit banners are purged within 30 days.</li>
          <li>
            Financial records and tax invoices are retained for the statutory period required by
            Indian tax authorities (typically 7 years) and subsequently permanently purged.
          </li>
        </ul>
      </section>

      {/* Section 8 */}
      <section
        id="dpdp-rights"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          9. Your Rights under DPDP Act 2023 & GDPR
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Depending on your location, you hold significant statutory rights regarding your personal
          data:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
            <p className="font-bold text-ink flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-primary" /> Right to Access & Summary
            </p>
            <p>Request a complete export of the personal data we hold about you.</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
            <p className="font-bold text-ink flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-primary" /> Right to Correction & Erasure
            </p>
            <p>Update inaccurate profile details or request complete deletion of your data.</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
            <p className="font-bold text-ink flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-primary" /> Right to Nominate (DPDP Sec. 14)
            </p>
            <p>
              Nominate an individual to exercise your rights in the event of death or incapacity.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-1">
            <p className="font-bold text-ink flex items-center gap-1.5">
              <FileSpreadsheet className="h-4 w-4 text-primary" /> Right to Grievance Redressal
            </p>
            <p>
              Raise a grievance with QRslice through the contact form, or with the Data Protection
              Board where applicable.
            </p>
          </div>
        </div>
        <p className="text-[13px] leading-relaxed text-[#4B4763]">
          To exercise any of these rights, use the{" "}
          <Link
            to="/contact"
            className="font-bold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
          >
            contact form
          </Link>{" "}
          and pick the privacy category. Include your QRslice username so the request can be matched
          to your account.
        </p>
      </section>

      {/* Section 9 */}
      <section
        id="security"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          10. Security Safeguards
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We deploy robust administrative, technical, and physical safeguards designed to protect
          your data against unauthorized access, loss, or disclosure:
        </p>
        <ul className="space-y-2 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>Encrypted connections (HTTPS) for public and authenticated pages.</li>
          <li>OWASP CWE-1236 mitigation preventing CSV injection in analytics exports.</li>
          <li>Database-level Row-Level Security (RLS) enforcing strict tenant separation.</li>
          <li>Private storage buckets with time-limited signed URLs for uploaded media assets.</li>
        </ul>
      </section>

      {/* Section 10 */}
      <section
        id="minors"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          11. Children's Privacy Protections
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice does not knowingly process personal data of children under 13 without verifiable
          parental consent, in accordance with Section 9 of the DPDP Act, 2023 and COPPA. If you
          believe a minor has submitted personal data to us, please report it through the{" "}
          <Link
            to="/contact"
            className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
          >
            contact form
          </Link>{" "}
          so it can be reviewed and removed.
        </p>
      </section>

      {/* Cookie policy redirect */}
      <div className="rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="font-extrabold tracking-tight text-[#17142B] text-lg">
            Want to review cookie usage?
          </h3>
          <p className="text-[13px] leading-relaxed text-[#4B4763] mt-1">
            Learn about session cookies, telemetry keys, and how to customize tracking preferences.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          className="h-11 shrink-0 rounded-full border-[#DDD3FF] px-5 font-bold text-[#4328D9] shadow-sm transition hover:bg-[#EEEAFE]"
        >
          <Link to="/cookie-policy">View Cookie Policy</Link>
        </Button>
      </div>
    </LegalLayout>
  );
}
