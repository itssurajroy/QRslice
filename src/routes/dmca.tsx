import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert, Mail, ArrowLeft } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { buildPageHead, breadcrumbJsonLd } from "@/lib/seo";

export const Route = createFileRoute("/dmca")({
  head: () =>
    buildPageHead({
      title: "DMCA & Copyright Notice | QRslice",
      description:
        "How to submit a copyright takedown notice, counter-notice, or repeat-infringer report for content hosted on QRslice.",
      path: "/dmca",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "DMCA Policy", path: "/dmca" },
        ]),
      ],
    }),
  component: DmcaPage,
});

function DmcaPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 pt-28 pb-20 space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>

        <header className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 text-violet-800 px-3 py-1 text-xs font-bold border border-violet-200">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Copyright &amp; Takedown
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            DMCA &amp; Copyright Policy
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            QRslice respects intellectual property rights. If you believe content hosted on a
            QRslice page infringes your copyright, send a written notice using the details below.
          </p>
        </header>

        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-xs">
          <h2 className="text-lg font-extrabold">Takedown Notice Contents</h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground leading-relaxed">
            <li>Your full name and contact email address.</li>
            <li>Identification of the copyrighted work claimed to be infringed.</li>
            <li>
              The exact QRslice URL(s) where the disputed material is located (for example,{" "}
              <code className="text-xs">https://www.qrslice.com/username</code>).
            </li>
            <li>
              A good-faith statement that use of the material is not authorized by the copyright
              owner, its agent, or the law.
            </li>
            <li>
              A statement that the information in your notice is accurate and that you are the
              copyright owner or authorized to act on the owner&apos;s behalf.
            </li>
          </ol>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-xs">
          <h2 className="text-lg font-extrabold">Counter-Notice</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            If content you posted was removed or disabled due to a mistake or misidentification, you
            may submit a counter-notice containing your name and contact email, the exact URL of the
            removed material, a statement explaining why you believe the removal was in error, and a
            statement that the information provided is accurate.
          </p>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-xs">
          <h2 className="text-lg font-extrabold">Repeat Infringers</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            In appropriate circumstances, QRslice may restrict or terminate accounts that are the
            subject of repeated, verified copyright complaints.
          </p>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-xs">
          <h2 className="text-lg font-extrabold">How to Contact Us</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Send takedown notices and counter-notices to{" "}
            <a href="mailto:support@qrslice.com" className="font-semibold text-primary underline">
              support@qrslice.com
            </a>{" "}
            or via our{" "}
            <Link to="/contact" className="font-semibold text-primary underline">
              contact page
            </Link>
            .
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="mailto:support@qrslice.com?subject=DMCA%20Notice"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-xs hover:opacity-95 transition"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              support@qrslice.com
            </a>
            <Link
              to="/contact"
              className="min-h-[44px] inline-flex items-center rounded-2xl border border-border bg-card px-5 text-sm font-bold hover:bg-muted transition"
            >
              Contact page
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
