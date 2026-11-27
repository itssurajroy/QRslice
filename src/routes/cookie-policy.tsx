import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { Cookie, Settings2, ShieldCheck, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openCookiePreferences } from "@/components/legal/CookieConsentBanner";

export const Route = createFileRoute("/cookie-policy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Cookie Policy | QRslice" },
      {
        name: "description",
        content:
          "Discover how QRslice uses strictly necessary cookies, anonymous scan telemetry, and local storage to provide a fast, secure creator platform.",
      },
      { property: "og:title", content: "Cookie Policy | QRslice" },
      {
        property: "og:description",
        content:
          "Discover how QRslice uses strictly necessary cookies, anonymous scan telemetry, and local storage to provide a fast, secure creator platform.",
      },
    ],
  }),
  component: CookiePolicyPage,
});

const SECTIONS: LegalSection[] = [
  { id: "what-are-cookies", title: "What Are Cookies & Web Storage" },
  { id: "why-we-use", title: "Why QRslice Uses Storage" },
  { id: "categories", title: "Cookie Categories on QRslice" },
  { id: "cookie-table", title: "Detailed Storage Inventory Table" },
  { id: "how-to-manage", title: "Managing Preferences & Opt-Out" },
  { id: "dnt-gpc", title: "Global Privacy Control (GPC)" },
  { id: "contact-cookies", title: "Questions & Updates" },
];

export function CookiePolicyPage() {
  return (
    <LegalLayout
      title="Cookie Policy"
      subtitle="Transparent explanations of cookies, session storage, and anonymous telemetry keys used across the QRslice platform."
      lastUpdated="November 17, 2026"
      category="Cookies & Telemetry"
      sections={SECTIONS}
    >
      {/* Cookie Quick Actions Box */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-ink flex items-center gap-2">
            <Cookie className="h-5 w-5 text-primary" />
            Manage Your Cookie Preferences
          </h2>
          <p className="text-xs text-muted-foreground">
            You can customize or withdraw consent for optional telemetry cookies at any time.
          </p>
        </div>
        <Button
          onClick={openCookiePreferences}
          size="sm"
          className="shrink-0 flex items-center gap-1.5"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Open Cookie Settings
        </Button>
      </div>

      {/* Section 1 */}
      <section id="what-are-cookies" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          1. What Are Cookies & Web Storage Technologies
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Cookies are small text files placed on your device (computer, smartphone, or tablet) by
          websites that you visit. Alongside HTTP cookies, modern web applications utilize{" "}
          <strong>Local Storage</strong> and <strong>Session Storage</strong> within your browser to
          securely persist user states without transmitting data over every single network request.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          QRslice utilizes these web storage mechanisms strictly to keep you securely signed in,
          remember your layout preferences, and generate privacy-friendly scan telemetry for
          creators.
        </p>
      </section>

      {/* Section 2 */}
      <section id="why-we-use" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">2. Why QRslice Uses Web Storage</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Unlike ad-supported social networks,{" "}
          <strong>
            QRslice does not deploy third-party advertising trackers, cross-site profiling cookies,
            or data-broker pixels
          </strong>
          . Every cookie or storage key serves a distinct utility:
        </p>
        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
          <li>
            Authenticating your account session and preventing CSRF cross-site request forgery.
          </li>
          <li>Throttling and mitigating malicious bot scans on public creator QR codes.</li>
          <li>Remembering your cookie consent decisions so you aren't prompted repeatedly.</li>
          <li>Preserving creator dashboard states like collapsed sidebars and active tabs.</li>
        </ul>
      </section>

      {/* Section 3 */}
      <section id="categories" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">3. Cookie Categories on QRslice</h2>
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 1: Strictly Necessary (Required)
              </h3>
              <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                Always Active
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              These cookies and storage items are essential for the operation of the website. They
              enable core features such as Supabase authentication, session security, and route
              protection. You cannot disable these via our preference manager without disabling your
              ability to sign in.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 2: Performance & Anonymous Telemetry (Optional)
              </h3>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                User Configurable
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              These items help us measure unique visits to public creator pages, aggregate scan
              device types (mobile vs desktop), and protect against automated click-fraud. No
              personal identity or precise GPS data is ever collected or tied to this telemetry.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 3: Attribution & Campaigns (Optional)
              </h3>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                User Configurable
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Used when a creator shares a custom UTM campaign link or affiliate link. It remembers
              which marketing channel or social handle brought the visitor to the platform so
              creators can evaluate campaign ROI.
            </p>
          </div>
        </div>
      </section>

      {/* Section 4 */}
      <section id="cookie-table" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">4. Detailed Storage Inventory Table</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-border rounded-xl">
            <thead className="bg-muted text-foreground font-semibold">
              <tr>
                <th className="p-3 border-b border-border">Key / Name</th>
                <th className="p-3 border-b border-border">Provider</th>
                <th className="p-3 border-b border-border">Category</th>
                <th className="p-3 border-b border-border">Purpose</th>
                <th className="p-3 border-b border-border">Lifespan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              <tr>
                <td className="p-3 font-mono font-medium text-ink">sb-*-auth-token</td>
                <td className="p-3">Supabase</td>
                <td className="p-3 font-semibold text-primary">Strictly Necessary</td>
                <td className="p-3">
                  Stores encrypted JSON Web Token for authenticated user sessions
                </td>
                <td className="p-3">Session / Refresh Token</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-medium text-ink">qrslice_cookie_consent_v1</td>
                <td className="p-3">QRslice</td>
                <td className="p-3 font-semibold text-primary">Strictly Necessary</td>
                <td className="p-3">Remembers your cookie banner choices & timestamps</td>
                <td className="p-3">1 Year</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-medium text-ink">hit_rate_hash</td>
                <td className="p-3">QRslice Server</td>
                <td className="p-3 font-medium">Performance / Telemetry</td>
                <td className="p-3">
                  Anonymous salted IP hash preventing duplicate QR scan counts
                </td>
                <td className="p-3">24 Hours</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-medium text-ink">qrslice_utm_cache</td>
                <td className="p-3">QRslice</td>
                <td className="p-3 font-medium">Attribution</td>
                <td className="p-3">Remembers UTM source parameters during sign-up onboarding</td>
                <td className="p-3">30 Days</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5 */}
      <section id="how-to-manage" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">5. Managing Preferences & Browser Opt-Out</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          You have full control over the storage technologies we use:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
          <li>
            <strong>In-App Controls:</strong> Click the{" "}
            <button
              onClick={openCookiePreferences}
              className="text-primary font-semibold underline cursor-pointer"
            >
              Cookie Preferences
            </button>{" "}
            button at any time to toggle performance and attribution cookies on or off.
          </li>
          <li>
            <strong>Browser Settings:</strong> You can block or delete cookies entirely via your
            browser configuration:
            <ul className="list-circle pl-5 mt-1 space-y-1 text-xs">
              <li>Google Chrome: Settings &gt; Privacy and security &gt; Third-party cookies</li>
              <li>
                Mozilla Firefox: Settings &gt; Privacy &amp; Security &gt; Enhanced Tracking
                Protection
              </li>
              <li>Apple Safari: Preferences &gt; Privacy &gt; Manage Website Data</li>
              <li>Microsoft Edge: Settings &gt; Cookies and site permissions</li>
            </ul>
          </li>
        </ul>
      </section>

      {/* Section 6 */}
      <section id="dnt-gpc" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">
          6. Global Privacy Control (GPC) & Do-Not-Track (DNT)
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          QRslice respects the <strong>Global Privacy Control (GPC)</strong> signal emitted by
          modern browsers and privacy extensions. When our platform detects an active GPC signal, we
          automatically disable non-essential telemetry and attribution cookies for your session
          without requiring manual intervention.
        </p>
      </section>

      {/* Section 7 */}
      <section id="contact-cookies" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold text-ink">7. Questions & Policy Updates</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We may update this Cookie Policy periodically to reflect technological adjustments or
          statutory updates. Material revisions will be highlighted on this page with an updated
          effective date. For inquiries, please email{" "}
          <a href="mailto:privacy@qrslice.com" className="text-primary underline">
            privacy@qrslice.com
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
