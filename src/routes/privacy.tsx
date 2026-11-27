import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { ShieldCheck, Lock, Eye, FileSpreadsheet, CheckCircle2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Privacy Policy | QRslice" },
      {
        name: "description",
        content:
          "Learn how QRslice protects your data under the India DPDP Act 2023, GDPR, and CCPA. Zero password harvesting, strict encryption, and clear data rights.",
      },
      { property: "og:title", content: "Privacy Policy | QRslice" },
      {
        property: "og:description",
        content:
          "Learn how QRslice protects your data under the India DPDP Act 2023, GDPR, and CCPA. Zero password harvesting, strict encryption, and clear data rights.",
      },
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
  { id: "retention", title: "Data Retention & Erasure" },
  { id: "dpdp-rights", title: "Your Rights under DPDP Act & GDPR" },
  { id: "security", title: "Security Measures & Standards" },
  { id: "minors", title: "Children's Privacy Protections" },
  { id: "grievance", title: "Grievance Officer & Contact" },
];

export function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="Your privacy is paramount. Discover how QRslice collects, handles, protects, and gives you complete sovereignty over your personal data."
      lastUpdated="November 17, 2026"
      category="Data Protection & Privacy"
      sections={SECTIONS}
    >
      {/* Privacy Highlights Box */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-sm text-foreground space-y-3">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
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
              brokers or advertising networks.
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
      <section id="statutory" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">1. Statutory Scope & Data Fiduciary</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This Privacy Policy applies to personal data processed by QrSlice Technologies Private
          Limited ("QRslice", "we", "us", or "our") as a <strong>Data Fiduciary</strong> under the
          Digital Personal Data Protection Act, 2023 (India) and as a{" "}
          <strong>Data Controller</strong> under the General Data Protection Regulation (Regulation
          (EU) 2016/679 - GDPR) and the California Consumer Privacy Act (CCPA).
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This Policy covers all visitors to our marketing pages, registered creators managing
          pages, and end-users scanning QR codes generated via our platform.
        </p>
      </section>

      {/* Section 2 */}
      <section id="data-collected" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">2. Categories of Data We Collect</h2>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>We collect data across three distinct categories:</p>
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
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
                gateway transaction tokens (processed via Razorpay or Stripe). For creators
                accepting direct UPI tips, we store your public UPI Virtual Payment Address (VPA)
                solely to render payment QR codes. We never access your banking credentials or PINs.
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
      <section id="scan-telemetry" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">3. QR Scan Telemetry & Privacy Safeguards</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          When an individual scans a QR code or opens a QRslice creator page, our servers record
          aggregated telemetry to provide analytics to creators (such as total scans, click counts,
          and peak traffic times).
        </p>
        <div className="rounded-xl border border-border bg-pale/50 p-4 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-ink">How we protect visitor privacy during scans:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>We do NOT track personal identity or persistent cross-site cookies of visitors.</li>
            <li>We do NOT request precise GPS or mobile location permissions.</li>
            <li>
              IP addresses are immediately one-way cryptographic salted-hashed into an anonymous
              hash ("hit_rate") used solely to detect bot attacks and count unique scans.
            </li>
          </ul>
        </div>
      </section>

      {/* Section 4 */}
      <section id="legal-basis" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          4. Legal Grounds for Processing (DPDP & GDPR)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-border rounded-xl">
            <thead className="bg-muted text-foreground font-semibold">
              <tr>
                <th className="p-3 border-b border-border">Purpose</th>
                <th className="p-3 border-b border-border">Legal Ground (DPDP Act)</th>
                <th className="p-3 border-b border-border">Legal Ground (GDPR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              <tr>
                <td className="p-3 font-medium text-ink">Account setup & page hosting</td>
                <td className="p-3">Consent & Legitimate Use</td>
                <td className="p-3">Performance of Contract (Art. 6(1)(b))</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">Subscription billing & tax records</td>
                <td className="p-3">Legal Obligation</td>
                <td className="p-3">Legal Obligation (Art. 6(1)(c))</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">DDoS mitigation & fraud prevention</td>
                <td className="p-3">Legitimate Use (Sec. 7)</td>
                <td className="p-3">Legitimate Interests (Art. 6(1)(f))</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-ink">Marketing newsletters (optional)</td>
                <td className="p-3">Affirmative Consent</td>
                <td className="p-3">Freely Given Consent (Art. 6(1)(a))</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5 */}
      <section id="data-usage" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">5. How We Use Your Information</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We use personal and operational data exclusively for legitimate operational purposes:
        </p>
        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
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
      <section id="sharing-storage" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">6. Sub-Processors & Data Storage</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We partner with vetted, industry-leading infrastructure providers under strict Data
          Processing Agreements (DPAs):
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
          <li>
            <strong>Supabase Inc.:</strong> Cloud database, authentication, and secure private file
            storage (SOC 2 Type II certified, encrypted at rest via AES-256).
          </li>
          <li>
            <strong>Cloudflare Inc.:</strong> Global edge network, DDoS protection, and SSL/TLS
            termination.
          </li>
          <li>
            <strong>Razorpay / Stripe:</strong> PCI-DSS Level 1 compliant payment gateway processors
            handling card, netbanking, and subscription charges.
          </li>
        </ul>
      </section>

      {/* Section 7 */}
      <section id="retention" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">7. Data Retention & Erasure Policy</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We retain your account data for as long as your account is active. When you delete your
          account via the Dashboard or request erasure:
        </p>
        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
          <li>Your public profile and bio links are taken offline immediately.</li>
          <li>All uploaded avatar images and media kit banners are purged within 30 days.</li>
          <li>
            Financial records and tax invoices are retained for the statutory period required by
            Indian tax authorities (typically 7 years) and subsequently permanently purged.
          </li>
        </ul>
      </section>

      {/* Section 8 */}
      <section id="dpdp-rights" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">8. Your Rights under DPDP Act 2023 & GDPR</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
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
              Lodge complaints with our designated Grievance Officer or the Data Protection Board.
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          To exercise any of these rights, email us at{" "}
          <a href="mailto:privacy@qrslice.com" className="text-primary font-semibold underline">
            privacy@qrslice.com
          </a>{" "}
          or contact our Grievance Officer below. We do not charge a fee for reasonable requests and
          respond within statutory SLAs.
        </p>
      </section>

      {/* Section 9 */}
      <section id="security" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          9. Security Safeguards & Encryption Standards
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We deploy robust administrative, technical, and physical safeguards designed to protect
          your data against unauthorized access, loss, or disclosure:
        </p>
        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
          <li>Full TLS 1.3 encryption across all public and authenticated endpoints.</li>
          <li>OWASP CWE-1236 mitigation preventing CSV injection in analytics exports.</li>
          <li>Database-level Row-Level Security (RLS) enforcing strict tenant separation.</li>
          <li>Private storage buckets with time-limited signed URLs for uploaded media assets.</li>
        </ul>
      </section>

      {/* Section 10 */}
      <section id="minors" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">10. Children's Privacy Protections</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          QRslice does not knowingly process personal data of children under 13 without verifiable
          parental consent, in accordance with Section 9 of the DPDP Act, 2023 and COPPA. If you
          believe a minor has submitted personal data to us, please notify{" "}
          <a href="mailto:safety@qrslice.com" className="text-primary underline">
            safety@qrslice.com
          </a>{" "}
          for immediate removal.
        </p>
      </section>

      {/* Cookie policy redirect */}
      <div className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-ink text-base">Want to review cookie usage?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Learn about session cookies, telemetry keys, and how to customize tracking preferences.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0 border-border">
          <Link to="/cookie-policy">View Cookie Policy</Link>
        </Button>
      </div>
    </LegalLayout>
  );
}
