import React, { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  Calendar,
  Printer,
  Share2,
  Check,
  Building2,
  Mail,
  Clock,
  ExternalLink,
  ChevronRight,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { openCookiePreferences } from "./cookie-preferences";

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
  category = "Legal Compliance",
  sections = [],
  children,
}: LegalLayoutProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (typeof window !== "undefined") {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(window.location.href);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore clipboard error in non-secure context
      }
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      {/* Top Breadcrumb & Hero Header */}
      <div className="border-b border-border bg-gradient-to-b from-primary/5 via-background to-background pt-10 pb-12">
        <div className="container-app">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
            <Link to="/" className="hover:text-primary transition">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-muted-foreground">Legal</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-foreground">{title}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-3">
                <FileText className="h-3.5 w-3.5" />
                {category}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-ink">
                {title}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-muted-foreground leading-relaxed">
                {subtitle}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="h-4 w-4 text-primary" />
                  Effective: {lastUpdated}
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  DPDP Act 2023 & GDPR Compliant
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
                className="text-xs border-border"
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5 text-success" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 className="mr-1.5 h-3.5 w-3.5" />
                    Share Link
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="text-xs border-border"
              >
                <Printer className="mr-1.5 h-3.5 w-3.5" />
                Print Document
              </Button>
            </div>
          </div>

          {/* Quick Legal Navigation Strip */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4 text-xs font-medium">
            <span className="text-muted-foreground mr-1">Other Policies:</span>
            <Link
              to="/terms"
              className="rounded-lg px-2.5 py-1 text-foreground hover:bg-muted hover:text-primary transition"
              activeProps={{ className: "bg-primary/10 text-primary font-bold" }}
            >
              Terms of Service
            </Link>
            <Link
              to="/privacy"
              className="rounded-lg px-2.5 py-1 text-foreground hover:bg-muted hover:text-primary transition"
              activeProps={{ className: "bg-primary/10 text-primary font-bold" }}
            >
              Privacy Policy
            </Link>
            <Link
              to="/refund-policy"
              className="rounded-lg px-2.5 py-1 text-foreground hover:bg-muted hover:text-primary transition"
              activeProps={{ className: "bg-primary/10 text-primary font-bold" }}
            >
              Refund Policy
            </Link>
            <Link
              to="/cookie-policy"
              className="rounded-lg px-2.5 py-1 text-foreground hover:bg-muted hover:text-primary transition"
              activeProps={{ className: "bg-primary/10 text-primary font-bold" }}
            >
              Cookie Policy
            </Link>
            <Link
              to="/contact"
              className="rounded-lg px-2.5 py-1 text-foreground hover:bg-muted hover:text-primary transition"
              activeProps={{ className: "bg-primary/10 text-primary font-bold" }}
            >
              Contact & Grievance
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="rounded-lg px-2.5 py-1 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
            >
              Cookie Preferences
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="container-app py-12 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Table of Contents (Sticky on desktop) */}
          {sections.length > 0 && (
            <aside className="lg:col-span-4 xl:col-span-3 hidden lg:block">
              <div className="sticky top-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Contents
                </h2>
                <nav className="space-y-1 text-xs">
                  {sections.map((section, idx) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="block rounded-lg px-2.5 py-1.5 text-muted-foreground hover:bg-muted hover:text-primary transition"
                    >
                      <span className="font-semibold text-primary/70 mr-1.5">{idx + 1}.</span>
                      {section.title}
                    </a>
                  ))}
                </nav>

                <div className="mt-6 border-t border-border pt-4">
                  <div className="rounded-xl bg-pale/70 p-3 text-[11px] text-muted-foreground space-y-1.5">
                    <p className="font-semibold text-ink flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      Statutory Compliance
                    </p>
                    <p>Meets India DPDP Act 2023, IT Rules 2021, and EU GDPR standards.</p>
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Right Policy Content */}
          <div
            className={
              sections.length > 0
                ? "lg:col-span-8 xl:col-span-9 min-w-0 max-w-4xl space-y-10"
                : "lg:col-span-12 min-w-0 max-w-4xl mx-auto space-y-10"
            }
          >
            {children}

            {/* Grievance & Compliance Officer Contact Box */}
            <div
              id="grievance-officer"
              className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-6 sm:p-8 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">
                    Statutory Grievance & Data Protection Officer
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    In compliance with Rule 3(2) of the Information Technology Rules, 2021 & Section
                    10 of DPDP Act, 2023
                  </p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                If you have questions, disputes, or wish to exercise your rights of data access,
                rectification, nomination, or erasure under the Digital Personal Data Protection
                Act, you may contact our designated Grievance Officer:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                  <p className="font-bold text-ink">Privacy &amp; Support Contact</p>
                  <p className="text-muted-foreground">QRslice Support Team</p>
                  <p className="text-muted-foreground">
                    Submit privacy, data-erasure, or account inquiries via our{" "}
                    <Link to="/contact" className="text-primary underline">
                      contact form
                    </Link>
                    .
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-ink">grievance@qrslice.com</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span className="text-muted-foreground">
                      Working Hours: Mon–Fri, 9:30 AM – 6:30 PM IST
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-success" />
                    <span className="text-muted-foreground">
                      Acknowledgment SLA: Within 24 hours
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                <span>Resolution Timeframe: Maximum 15 calendar days</span>
                <Link
                  to="/contact"
                  className="font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  Contact Help Center <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
