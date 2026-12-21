import React, { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ContentRenderer } from "@/components/site/ContentRenderer";
import { getPublishedContent } from "@/lib/site-settings.functions";
import { LEGAL_SLUGS } from "@/lib/site-settings";
import {
  ShieldCheck,
  Calendar,
  Printer,
  Share2,
  Check,
  Mail,
  ExternalLink,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";

export interface LegalSection {
  id: string;
  title: string;
}

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  category?: string;
  sections?: LegalSection[];
  children: ReactNode;
}

export function LegalLayout({
  title,
  subtitle,
  lastUpdated,
  category: _category = "Legal",
  sections = [],
  children,
}: LegalLayoutProps) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  // Admin-published override (Admin > Integrations & Site > Legal & Guides)
  // replaces the built-in text below. No override = built-in text, unchanged.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const legalSlug = LEGAL_SLUGS.find((slug) => pathname === `/${slug}`);
  const overrideQuery = useQuery({
    queryKey: ["legal-override", legalSlug],
    queryFn: () => getPublishedContent({ data: { kind: "legal", slug: legalSlug! } }),
    enabled: Boolean(legalSlug),
    staleTime: 60_000,
  });
  const override = overrideQuery.data?.bodyMarkdown ? overrideQuery.data : null;
  const effectiveDate = override
    ? new Date(override.updatedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : lastUpdated;

  const handleCopyLink = async () => {
    if (typeof window !== "undefined") {
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(window.location.href);
        setCopied("copied");
        setTimeout(() => setCopied("idle"), 2000);
      } catch {
        setCopied("failed");
        setTimeout(() => setCopied("idle"), 3000);
      }
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] flex flex-col">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col">
        {/* Top Breadcrumb & Hero Header */}
        <section className="bg-[#F4F1FF] pt-10 pb-10">
          <div className="container-app">
            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[#4B4566] mb-5"
            >
              <Link
                to="/"
                className="rounded px-1 py-0.5 font-medium transition hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
              >
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span>Legal</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span aria-current="page" className="font-bold text-[#17142B]">
                {title}
              </span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl">
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[#17142B]">
                  {title}
                </h1>
                <p className="mt-4 text-base text-[#4B4566] leading-relaxed">{subtitle}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4B4566]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Calendar className="h-4 w-4 text-[#4328D9]" />
                    Effective: {effectiveDate}
                    {override ? ` · Version ${override.version}` : ""}
                  </span>
                </div>
              </div>

              {/* Utility actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="h-10 rounded-full border-[#E4DEFF] bg-white px-4 text-xs font-bold text-[#4328D9] transition hover:bg-[#EEEAFE]"
                >
                  {copied === "copied" ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-success" />
                      Copied
                    </>
                  ) : copied === "failed" ? (
                    <>
                      <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
                      Copy failed — use the address bar
                    </>
                  ) : (
                    <>
                      <Share2 className="mr-1.5 h-3.5 w-3.5" />
                      Copy link
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handlePrint}
                  className="h-10 rounded-full border-[#E4DEFF] bg-white px-4 text-xs font-bold text-[#4328D9] transition hover:bg-[#EEEAFE]"
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5" />
                  Print
                </Button>
              </div>
            </div>

            {/* Quick Legal Navigation Strip */}
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#E4DEFF] pt-5 text-xs font-semibold">
              <span className="text-[#4B4566] mr-1">Policies:</span>
              <Link
                to="/terms"
                className="rounded-full border border-[#E4DEFF] bg-white px-3.5 py-1.5 text-[#4B4566] transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                activeProps={{
                  className: "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] font-bold",
                }}
              >
                Terms of Service
              </Link>
              <Link
                to="/privacy"
                className="rounded-full border border-[#E4DEFF] bg-white px-3.5 py-1.5 text-[#4B4566] transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                activeProps={{
                  className: "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] font-bold",
                }}
              >
                Privacy Policy
              </Link>
              <Link
                to="/refund-policy"
                className="rounded-full border border-[#E4DEFF] bg-white px-3.5 py-1.5 text-[#4B4566] transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                activeProps={{
                  className: "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] font-bold",
                }}
              >
                Refund Policy
              </Link>
              <Link
                to="/cookie-policy"
                className="rounded-full border border-[#E4DEFF] bg-white px-3.5 py-1.5 text-[#4B4566] transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                activeProps={{
                  className: "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] font-bold",
                }}
              >
                Cookie Policy
              </Link>
              <Link
                to="/contact"
                className="rounded-full border border-[#E4DEFF] bg-white px-3.5 py-1.5 text-[#4B4566] transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                activeProps={{
                  className: "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] font-bold",
                }}
              >
                Contact & Grievance
              </Link>
            </div>
          </div>
        </section>

        {/* Main Content Area */}
        <div className="container-app py-10 sm:py-14 flex-1 w-full">
          {sections.length > 0 && (
            <nav
              aria-label="Contents"
              className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-2 lg:hidden"
            >
              {sections.map((section, idx) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="shrink-0 rounded-full border border-[#DDD3FF] bg-white px-3.5 py-2.5 text-xs font-bold text-[#4328D9] shadow-sm transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                >
                  {idx + 1}. {section.title}
                </a>
              ))}
            </nav>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Table of Contents (Sticky on desktop) */}
            {sections.length > 0 && (
              <aside className="lg:col-span-4 xl:col-span-3 hidden lg:block">
                <div className="sticky top-24 rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm">
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5738F5] mb-4">
                    Contents
                  </h2>
                  <nav className="space-y-1 text-xs">
                    {sections.map((section, idx) => (
                      <a
                        key={section.id}
                        href={`#${section.id}`}
                        className="flex items-start gap-2.5 rounded-xl px-3 py-2 font-medium text-[#4B4763] transition hover:bg-[#EEEAFE]/80 hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      >
                        <span className="mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEEAFE] text-[10px] font-extrabold text-[#5738F5]">
                          {idx + 1}
                        </span>
                        {section.title}
                      </a>
                    ))}
                  </nav>

                  <div className="mt-6 border-t border-border pt-4">
                    <div className="rounded-2xl bg-[#F4F1FF] p-4 text-xs leading-relaxed text-[#4B4566] space-y-1.5">
                      <p className="font-semibold text-ink flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        Questions about this policy?
                      </p>
                      <p>
                        Use the{" "}
                        <Link
                          to="/contact"
                          className="font-bold text-primary underline underline-offset-2"
                        >
                          contact form
                        </Link>{" "}
                        and pick the category that fits.
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            )}

            {/* Right Policy Content */}
            <div
              className={
                sections.length > 0
                  ? "lg:col-span-8 xl:col-span-9 min-w-0 max-w-4xl space-y-6"
                  : "lg:col-span-12 min-w-0 max-w-4xl mx-auto space-y-6"
              }
            >
              {override ? (
                <div className="rounded-3xl border border-[#E4DEFF] bg-white p-6 sm:p-8 shadow-sm">
                  <ContentRenderer markdown={override.bodyMarkdown} />
                </div>
              ) : (
                children
              )}

              {/* Questions contact box. No named officer, mailbox, hours, or
                response-time promise is published until the owner confirms
                them; the contact form is the working route. */}
              <div
                id="grievance-officer"
                className="scroll-mt-28 rounded-3xl border border-[#E4DEFF] bg-white p-6 sm:p-8 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold tracking-tight text-[#17142B]">
                      Questions, privacy requests, or grievances
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Use the contact form so your request is routed by category
                    </p>
                  </div>
                </div>

                <p className="text-[15px] text-[#4B4763] leading-[1.85]">
                  For questions about this policy, data access or erasure requests, billing
                  disputes, or reporting abuse, send the contact form and pick the category that
                  fits. Include your QRslice username and, for billing questions, your invoice or
                  order reference.
                </p>

                <Link
                  to="/contact"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#5738F5] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                >
                  Contact QRslice <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MarketingFooter hideCta />
    </div>
  );
}
