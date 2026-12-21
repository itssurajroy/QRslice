import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/legal/LegalLayout";
import { Cookie, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openCookiePreferences } from "@/components/legal/cookie-preferences";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/cookie-policy")({
  head: () =>
    buildPageHead({
      title: "Cookie Policy | QRslice",
      description:
        "Discover how QRslice uses strictly necessary cookies, anonymous scan telemetry, and local storage to provide a fast, secure creator platform.",
      path: "/cookie-policy",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Cookie Policy", path: "/cookie-policy" },
        ]),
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
      subtitle="Cookies and browser storage QRslice uses, and how to control them."
      lastUpdated="December 20, 2026"
      category="Cookies & Telemetry"
      sections={SECTIONS}
    >
      {/* Cookie Quick Actions Box */}
      <div className="rounded-3xl border border-[#5738F5]/20 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold tracking-tight text-[#17142B] flex items-center gap-2">
            <Cookie className="h-5 w-5 text-primary" />
            Manage Your Cookie Preferences
          </h2>
          <p className="text-[13px] leading-relaxed text-[#4B4763]">
            You can customize or withdraw consent for optional telemetry cookies at any time.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCookiePreferences}
          size="sm"
          className="h-11 shrink-0 rounded-full bg-[#5738F5] hover:bg-[#4328D9] px-6 font-extrabold text-white transition-colors flex items-center gap-1.5"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Manage cookie preferences
        </Button>
      </div>

      {/* Section 1 */}
      <section
        id="what-are-cookies"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          1. What Are Cookies & Web Storage Technologies
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          Cookies are small text files placed on your device (computer, smartphone, or tablet) by
          websites that you visit. Alongside HTTP cookies, modern web applications utilize{" "}
          <strong>Local Storage</strong> and <strong>Session Storage</strong> within your browser to
          securely persist user states without transmitting data over every single network request.
        </p>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice utilizes these web storage mechanisms strictly to keep you securely signed in,
          remember your layout preferences, and generate privacy-friendly scan telemetry for
          creators.
        </p>
      </section>

      {/* Section 2 */}
      <section
        id="why-we-use"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          2. Why QRslice Uses Web Storage
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          QRslice's own cookies and storage keys serve a distinct utility, listed below. The one
          exception is advertising: where ads are shown on public pages through Google AdSense,
          Google and its partners may set their own third-party cookies to serve and measure ads
          and, with your consent, personalize them. That category is described separately below and
          you can decline it in the cookie banner.
        </p>
        <ul className="space-y-2 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            Authenticating your account session and preventing CSRF cross-site request forgery.
          </li>
          <li>Throttling and mitigating malicious bot scans on public creator QR codes.</li>
          <li>Remembering your cookie consent decisions so you aren't prompted repeatedly.</li>
          <li>Preserving creator dashboard states like collapsed sidebars and active tabs.</li>
        </ul>
      </section>

      {/* Section 3 */}
      <section
        id="categories"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          3. Cookie Categories on QRslice
        </h2>
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 1: Strictly Necessary (Required)
              </h3>
              <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                Always Active
              </span>
            </div>
            <p className="text-[13px] leading-[1.75] text-[#4B4763]">
              These cookies and storage items are essential for the operation of the website. They
              enable core features such as Supabase authentication, session security, and route
              protection. You cannot disable these via our preference manager without disabling your
              ability to sign in.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 2: Performance & Anonymous Telemetry (Optional)
              </h3>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                User Configurable
              </span>
            </div>
            <p className="text-[13px] leading-[1.75] text-[#4B4763]">
              These items help us measure unique visits to public creator pages, aggregate scan
              device types (mobile vs desktop), and protect against automated click-fraud. No
              personal identity or precise GPS data is ever collected or tied to this telemetry.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 3: Attribution & Campaigns (Optional)
              </h3>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                User Configurable
              </span>
            </div>
            <p className="text-[13px] leading-[1.75] text-[#4B4763]">
              Used when a creator shares a custom UTM campaign link or affiliate link. It remembers
              which marketing channel or social handle brought the visitor to the platform so
              creators can evaluate campaign ROI.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EEEAFE] bg-[#FBFAFF] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                Category 4: Advertising - Google AdSense (Optional)
              </h3>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                User Configurable
              </span>
            </div>
            <p className="text-[13px] leading-[1.75] text-[#4B4763]">
              Where ads are shown on public pages, Google and its partners may set third-party
              cookies to serve ads, limit how often you see the same ad, measure ad performance, and
              - only with your consent - personalize ads based on your visits to this and other
              websites. You can turn personalized advertising off at{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
              >
                adssettings.google.com
              </a>{" "}
              or decline this category in the cookie banner.
            </p>
          </div>
        </div>
      </section>

      {/* Section 4 */}
      <section
        id="cookie-table"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          4. Detailed Storage Inventory Table
        </h2>
        <p className="text-xs font-bold text-[#4B4763] sm:hidden">
          Swipe sideways to see the full table
        </p>
        <div className="overflow-x-auto rounded-2xl border border-[#EEEAFE] shadow-sm">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <caption className="sr-only">
              Storage items QRslice uses, their purpose, and lifespan
            </caption>
            <thead className="bg-[#EEEAFE]/80 text-[#17142B] font-extrabold">
              <tr>
                <th scope="col" className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Key / Name
                </th>
                <th scope="col" className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Provider
                </th>
                <th scope="col" className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Category
                </th>
                <th scope="col" className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Purpose
                </th>
                <th scope="col" className="px-4 py-3.5 border-b border-[#DDD3FF]/70">
                  Lifespan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEAFE] text-[#4B4763]">
              <tr>
                <td className="px-4 py-3.5 font-mono font-semibold text-[#17142B]">
                  sb-*-auth-token
                </td>
                <td className="px-4 py-3.5 leading-relaxed">Supabase</td>
                <td className="px-4 py-3.5 font-bold text-[#5738F5]">Strictly Necessary</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Stores encrypted JSON Web Token for authenticated user sessions
                </td>
                <td className="px-4 py-3.5 leading-relaxed">Session / Refresh Token</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-mono font-semibold text-[#17142B]">
                  qrslice_cookie_consent_v1
                </td>
                <td className="px-4 py-3.5 leading-relaxed">QRslice</td>
                <td className="px-4 py-3.5 font-bold text-[#5738F5]">Strictly Necessary</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Remembers your cookie banner choices & timestamps
                </td>
                <td className="px-4 py-3.5 leading-relaxed">1 Year</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-mono font-semibold text-[#17142B]">
                  hit_rate_hash
                </td>
                <td className="px-4 py-3.5 leading-relaxed">QRslice Server</td>
                <td className="px-4 py-3.5 font-semibold">Performance / Telemetry</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Anonymous salted IP hash preventing duplicate QR scan counts
                </td>
                <td className="px-4 py-3.5 leading-relaxed">24 Hours</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-mono font-semibold text-[#17142B]">
                  qrslice_utm_cache
                </td>
                <td className="px-4 py-3.5 leading-relaxed">QRslice</td>
                <td className="px-4 py-3.5 font-semibold">Attribution</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Remembers UTM source parameters during sign-up onboarding
                </td>
                <td className="px-4 py-3.5 leading-relaxed">30 Days</td>
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-mono font-semibold text-[#17142B]">
                  Google advertising cookies (names vary, e.g. __gads, __gpi)
                </td>
                <td className="px-4 py-3.5 leading-relaxed">Google (AdSense)</td>
                <td className="px-4 py-3.5 font-semibold">Advertising</td>
                <td className="px-4 py-3.5 leading-relaxed">
                  Serve and measure ads on public pages; personalize ads only with consent. Opt out
                  at adssettings.google.com
                </td>
                <td className="px-4 py-3.5 leading-relaxed">Set by Google; varies</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5 */}
      <section
        id="how-to-manage"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          5. Managing Preferences & Browser Opt-Out
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          You have full control over the storage technologies we use:
        </p>
        <ul className="space-y-2.5 text-[15px] leading-[1.8] text-[#4B4763] list-disc pl-5 marker:text-[#5738F5]">
          <li>
            <strong>In-App Controls:</strong> Click the{" "}
            <button
              onClick={openCookiePreferences}
              className="text-primary font-semibold underline cursor-pointer"
            >
              Cookie Preferences
            </button>{" "}
            button at any time to toggle performance, attribution, and advertising cookies on or
            off.
          </li>
          <li>
            <strong>Google Ad Settings:</strong> Turn personalized advertising off at{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
            >
              adssettings.google.com
            </a>
            . This applies to Google ads across websites, not only QRslice.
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
      <section
        id="dnt-gpc"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          6. Global Privacy Control (GPC) & Do-Not-Track (DNT)
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          You can turn optional telemetry and attribution storage off at any time from{" "}
          <button
            onClick={openCookiePreferences}
            className="text-primary font-semibold underline cursor-pointer"
          >
            Cookie Preferences
          </button>
          , and your browser&apos;s own cookie controls and privacy signals (such as Global Privacy
          Control) also apply to what your browser stores.
        </p>
      </section>

      {/* Section 7 */}
      <section
        id="contact-cookies"
        className="scroll-mt-28 space-y-4 rounded-3xl border border-[#EEEAFE] bg-white p-6 sm:p-9 shadow-sm"
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#17142B]">
          7. Questions & Policy Updates
        </h2>
        <p className="text-[15px] leading-[1.85] text-[#4B4763]">
          We may update this Cookie Policy periodically to reflect technological adjustments or
          statutory updates. Material revisions will be highlighted on this page with an updated
          effective date. For questions, use the{" "}
          <Link
            to="/contact"
            className="font-semibold text-[#5738F5] underline decoration-[#DDD3FF] underline-offset-4 transition hover:text-[#4328D9]"
          >
            contact form
          </Link>{" "}
          and pick the privacy category.
        </p>
      </section>
    </LegalLayout>
  );
}
