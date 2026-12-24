import { createFileRoute, Link } from "@tanstack/react-router";
import { Code2, KeyRound, ShieldCheck } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { buildPageHead, breadcrumbJsonLd } from "@/lib/seo";

export const Route = createFileRoute("/docs")({
  head: () =>
    buildPageHead({
      title: "API Documentation | QRslice",
      description:
        "Overview of QRslice API key authentication, scopes, and rate limits for dynamic QR management.",
      path: "/docs",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "API Docs", path: "/docs" },
        ]),
      ],
    }),
  component: ApiDocsPage,
});

function ApiDocsPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="container-app max-w-4xl py-12 sm:py-16">
        <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
          <Code2 className="h-4 w-4" aria-hidden="true" />
          QRslice API Docs
        </span>
        <h1 className="mt-4 text-4xl font-black tracking-[-0.035em] text-[#17142B] sm:text-5xl">
          Authenticate with scoped API keys.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[#4B4763]">
          API keys are stored hashed (never in plaintext), scoped per capability, revocable at any
          time, and rate-limited per minute. Public REST endpoints are rolling out progressively;
          this page documents the key format and security model.
        </p>

        <section className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="qs-card rounded-2xl border-2 border-[#17142B] bg-white p-6 shadow-[4px_4px_0_#5738F5]">
            <KeyRound className="h-6 w-6 text-[#5738F5]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-black text-[#17142B]">Scopes</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#4B4763]">
              <li>
                <code>qr:read</code> — Read dynamic QR metadata and scan counts.
              </li>
              <li>
                <code>qr:write</code> — Update destination URLs, folders, and tags.
              </li>
              <li>
                <code>leads:read</code> — Export captured leads as CSV.
              </li>
            </ul>
          </div>

          <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-6 shadow-[3px_3px_0_#E4DEFF]">
            <ShieldCheck className="h-6 w-6 text-[#5738F5]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-black text-[#17142B]">Security &amp; Limits</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#4B4763]">
              <li>
                Pass keys in the <code>Authorization: Bearer qrs_...</code> header.
              </li>
              <li>Default rate limit: 60 requests per minute per key.</li>
              <li>
                All destination URLs must be public <code>http://</code> or <code>https://</code>.
              </li>
            </ul>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border-2 border-[#17142B] bg-[#17142B] p-6 text-sm text-[#EDE9FE]">
          <p className="text-xs font-bold tracking-wider text-[#A78BFA] uppercase">
            Example Request Header
          </p>
          <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed">
            {`Authorization: Bearer qrs_your_api_key_here
Accept: application/json`}
          </pre>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#17142B] transition hover:-translate-y-0.5"
          >
            Open Dashboard
          </Link>
          <Link
            to="/pricing"
            className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#17142B] bg-white px-5 text-sm font-bold text-[#17142B] shadow-[3px_3px_0_#5738F5] transition hover:-translate-y-0.5"
          >
            View Plans
          </Link>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
