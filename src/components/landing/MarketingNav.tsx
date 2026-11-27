import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Menu,
  X,
  ChevronDown,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Link as LinkIcon,
  IndianRupee,
  Wifi,
  MessageSquare,
  Contact,
  Palette,
  Smartphone,
  Scan,
  LayoutGrid,
  Calculator,
  BarChart3,
  Type,
  AtSign,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { openCookiePreferences } from "@/components/legal/CookieConsentBanner";

const QR_TOOLS_NAV = [
  {
    name: "URL QR Generator",
    desc: "Website & landing page QR",
    to: "/tools/url-qr-generator",
    icon: LinkIcon,
    badge: "Popular",
  },
  {
    name: "UPI QR Generator",
    desc: "Google Pay, PhonePe, Paytm",
    to: "/tools/upi-qr-generator",
    icon: IndianRupee,
    badge: "0% Fee",
  },
  {
    name: "WiFi QR Generator",
    desc: "Passwordless guest connection",
    to: "/tools/wifi-qr-generator",
    icon: Wifi,
  },
  {
    name: "WhatsApp QR",
    desc: "Click-to-chat without saving",
    to: "/tools/whatsapp-qr-generator",
    icon: MessageSquare,
  },
  {
    name: "vCard QR Generator",
    desc: "Digital contact & business card",
    to: "/tools/vcard-qr-generator",
    icon: Contact,
  },
  {
    name: "Custom QR Designer",
    desc: "Branded logos, colors & frames",
    to: "/tools/custom-qr-generator",
    icon: Palette,
    badge: "Studio",
  },
  {
    name: "Link-in-Bio QR",
    desc: "Dynamic creator hub bridge",
    to: "/tools/link-in-bio-qr-generator",
    icon: Smartphone,
  },
  {
    name: "QR Code Scanner",
    desc: "Camera & image upload decode",
    to: "/tools/qr-code-scanner",
    icon: Scan,
    badge: "Web Cam",
  },
];

const CREATOR_TOOLS_NAV = [
  {
    name: "UTM Builder & Shortener",
    desc: "Campaign tracking simulator",
    to: "/tools/utm-builder",
    icon: BarChart3,
  },
  {
    name: "Bio & Caption Generator",
    desc: "High-converting social hooks",
    to: "/tools/bio-generator",
    icon: Type,
  },
  {
    name: "Sponsorship Calculator",
    desc: "Fair brand deal pricing",
    to: "/tools/rate-calculator",
    icon: Calculator,
  },
  {
    name: "Income Calculator",
    desc: "Simulate creator earnings",
    to: "/tools/income-calculator",
    icon: IndianRupee,
  },
];

export function MarketingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-border/60 bg-background/85 backdrop-blur-xl shadow-xs py-2.5"
          : "border-b border-border/30 bg-background/60 backdrop-blur-lg py-3.5"
      }`}
    >
      <div className="container-app flex items-center justify-between">
        {/* Left: Brand Logo & Desktop Navigation */}
        <div className="flex items-center gap-7 lg:gap-9">
          <Logo size="md" />

          {/* Desktop Nav Links */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
            <Link
              to="/features"
              activeProps={{ className: "text-primary font-semibold bg-primary/5" }}
              className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60"
            >
              Features
            </Link>

            <Link
              to="/pricing"
              activeProps={{ className: "text-primary font-semibold bg-primary/5" }}
              className="group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60"
            >
              Pricing
            </Link>

            {/* Free QR Tools Mega-Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setToolsOpen(true)}
              onMouseLeave={() => setToolsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setToolsOpen(!toolsOpen)}
                aria-expanded={toolsOpen}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  toolsOpen
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                Free Tools
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    toolsOpen ? "rotate-180 text-primary" : "text-muted-foreground"
                  }`}
                />
              </button>

              {toolsOpen && (
                <div className="absolute -left-12 top-full pt-3 w-[660px] animate-in fade-in slide-in-from-top-1 duration-150 z-50">
                  <div className="rounded-3xl border border-border/80 bg-card/98 p-5 shadow-2xl backdrop-blur-2xl ring-1 ring-black/5 dark:ring-white/10">
                    {/* Header banner inside dropdown */}
                    <Link
                      to="/tools"
                      onClick={() => setToolsOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-4 py-3 bg-gradient-to-r from-violet-600/10 via-purple-600/10 to-indigo-600/10 hover:from-violet-600/15 hover:to-indigo-600/15 text-violet-900 dark:text-violet-200 transition border border-violet-500/20 group mb-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                          <LayoutGrid className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1.5">
                            Free Creator & QR Tools Directory
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-black text-primary">
                              14 TOOLS
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            100% free with zero registration required.
                          </p>
                        </div>
                      </div>
                      <span className="flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                        Explore Directory
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>

                    {/* Columns: QR Generators + Creator Tools */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      {/* Left: Core QR Generators */}
                      <div>
                        <div className="px-2 pb-2 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                          QR Code Generators
                        </div>
                        <div className="space-y-1">
                          {QR_TOOLS_NAV.slice(0, 4).map((tool) => {
                            const Icon = tool.icon;
                            return (
                              <Link
                                key={tool.to}
                                to={tool.to}
                                onClick={() => setToolsOpen(false)}
                                className="flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-muted/70 group"
                              >
                                <div className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors mt-0.5">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                                      {tool.name}
                                    </span>
                                    {tool.badge && (
                                      <span className="rounded-sm bg-primary/10 px-1 py-0.2 text-[9px] font-bold text-primary">
                                        {tool.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {tool.desc}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right: Advanced QR & Creator Tools */}
                      <div>
                        <div className="px-2 pb-2 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                          Studio & Creator Tools
                        </div>
                        <div className="space-y-1">
                          {QR_TOOLS_NAV.slice(4, 6).map((tool) => {
                            const Icon = tool.icon;
                            return (
                              <Link
                                key={tool.to}
                                to={tool.to}
                                onClick={() => setToolsOpen(false)}
                                className="flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-muted/70 group"
                              >
                                <div className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors mt-0.5">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                                      {tool.name}
                                    </span>
                                    {tool.badge && (
                                      <span className="rounded-sm bg-primary/10 px-1 py-0.2 text-[9px] font-bold text-primary">
                                        {tool.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {tool.desc}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                          {CREATOR_TOOLS_NAV.slice(0, 2).map((tool) => {
                            const Icon = tool.icon;
                            return (
                              <Link
                                key={tool.to}
                                to={tool.to}
                                onClick={() => setToolsOpen(false)}
                                className="flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-muted/70 group"
                              >
                                <div className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors mt-0.5">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-semibold text-foreground group-hover:text-emerald-600 transition-colors">
                                    {tool.name}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {tool.desc}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/about"
              activeProps={{ className: "text-primary font-semibold bg-primary/5" }}
              className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60"
            >
              About
            </Link>

            <Link
              to="/contact"
              activeProps={{ className: "text-primary font-semibold bg-primary/5" }}
              className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60"
            >
              Contact
            </Link>
          </nav>
        </div>

        {/* Right CTA Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/sign-in"
            className="rounded-full px-4 py-2 text-sm font-semibold text-foreground/90 hover:text-foreground hover:bg-muted/70 transition-all"
          >
            Sign in
          </Link>

          <Button
            asChild
            className="rounded-full px-5 py-2.5 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-bold shadow-md shadow-violet-500/25 hover:shadow-lg hover:shadow-violet-500/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Link to="/sign-up">
              Get Started Free
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="rounded-xl p-2.5 text-foreground lg:hidden hover:bg-muted/70 transition border border-border/40"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-border/70 bg-card/95 backdrop-blur-2xl px-5 py-6 lg:hidden animate-in slide-in-from-top-2 duration-200 max-h-[85vh] overflow-y-auto">
          <nav className="flex flex-col gap-2">
            <Link
              to="/features"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              Features
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              to="/pricing"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              <span>Pricing</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            {/* Mobile Free Tools Section */}
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-3 my-1">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Free Tools Suite (14)
                </span>
                <Link
                  to="/tools"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View All Directory →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {QR_TOOLS_NAV.slice(0, 6).map((tool) => (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-card hover:text-primary transition"
                  >
                    <span>{tool.name}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </div>

            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              About QrSlice
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              Contact & Grievance
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            {/* Mobile Auth CTAs */}
            <div className="mt-4 flex flex-col gap-2.5 border-t border-border/60 pt-4">
              <Button
                asChild
                variant="outline"
                className="w-full justify-center rounded-xl py-5 font-bold"
              >
                <Link to="/sign-in" onClick={() => setMobileOpen(false)}>
                  Sign In
                </Link>
              </Button>
              <Button
                asChild
                className="w-full justify-center rounded-xl py-5 font-bold bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md"
              >
                <Link to="/sign-up" onClick={() => setMobileOpen(false)}>
                  Get Started Free
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter() {
  const [handle, setHandle] = useState("");
  const navigate = useNavigate();

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (clean) {
      navigate({
        to: "/sign-up",
        search: { username: clean },
      });
    } else {
      navigate({ to: "/sign-up" });
    }
  };

  return (
    <footer className="relative border-t border-[#E5E7EB] bg-white pt-16 pb-12 text-[#171714]">
      <div className="container-app relative z-10">
        {/* Top Handle Claim Quick-Banner */}
        <div className="mb-14 rounded-2xl border border-violet-900/20 bg-[#2E1065] p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="max-w-xl text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#EDE9FE] mb-2.5">
              <Sparkles className="h-3.5 w-3.5 text-[#EDE9FE]" />
              Claim Your Unique Identity
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Reserve your creator handle on QRslice today
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-purple-200">
              One fast page for your links, digital products, and direct UPI tips. 100% free with 0% platform fee.
            </p>
          </div>

          <form
            onSubmit={handleClaimSubmit}
            className="flex w-full lg:w-auto items-center gap-2 max-w-md rounded-xl bg-white p-1.5 border border-white/20 shadow-xs"
          >
            <span className="pl-3 text-xs font-bold text-muted-foreground select-none">qrslice.com/</span>
            <input
              type="text"
              placeholder="yourname"
              value={handle}
              onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#171714] placeholder:text-muted-foreground focus:outline-none"
            />
            <Button
              type="submit"
              size="sm"
              className="rounded-lg px-4 py-2 font-bold bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-xs transition-colors shrink-0"
            >
              Claim Free
            </Button>
          </form>
        </div>

        {/* 5-Column Navigation Grid */}
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {/* Column 1: Brand & Positioning */}
          <div className="space-y-4 sm:col-span-2 md:col-span-3 lg:col-span-1">
            <Logo size="lg" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              One lightning-fast page for your links, digital products, and direct UPI tips. Built
              for creators and independent businesses with 0% platform fee.
            </p>

            {/* Key Platform Value Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> 100% Free Static QR
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-700">
                <Zap className="h-3.5 w-3.5" /> 0% Platform Fee
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                <IndianRupee className="h-3.5 w-3.5" /> Direct UPI Tips
              </span>
            </div>

            {/* Social Links */}
            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Connect With QRslice
              </p>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <a
                  href="https://x.com/qrslice"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Twitter / X"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 hover:border-primary hover:text-primary hover:bg-violet-50 transition-colors"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="https://github.com/qrslice"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 hover:border-primary hover:text-primary hover:bg-violet-50 transition-colors"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                </a>
                <a
                  href="https://instagram.com/qrslice"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 hover:border-primary hover:text-primary hover:bg-violet-50 transition-colors"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Product & Platform */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/features"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Features Overview
                </Link>
              </li>
              <li>
                <Link
                  to="/pricing"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Pricing Plans
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  About QRslice
                </Link>
              </li>
              <li>
                <Link
                  to="/sign-up"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Claim Username
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Help & Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Free QR Generators */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Free QR Tools
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/tools" className="font-bold text-primary hover:underline transition-colors">
                  All 14 Tools Directory →
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/url-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  URL QR Generator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/upi-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  UPI Payment QR
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/wifi-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  WiFi QR Generator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/whatsapp-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  WhatsApp QR
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/vcard-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  vCard Contact QR
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/custom-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Custom QR Designer
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/qr-code-scanner"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  QR Code Scanner
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Creator Calculators & Growth */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Creator Tools
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/tools/link-in-bio-qr-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Bio Link QR
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/income-calculator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Income Calculator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/invoice-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Invoice Generator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/rate-calculator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Rate Calculator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/bio-generator"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  Bio & Caption Generator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/utm-builder"
                  className="text-foreground/80 hover:text-primary transition-colors"
                >
                  UTM Campaign Builder
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Legal & Compliance */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Legal & Trust
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/terms"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/refund-policy"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Refund & Cancellation
                </Link>
              </li>
              <li>
                <Link
                  to="/cookie-policy"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-foreground/80 hover:text-primary transition-colors font-medium"
                >
                  Contact & Grievance
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className="text-muted-foreground hover:text-primary transition-colors cursor-pointer text-left font-medium"
                >
                  Cookie Preferences
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, System Status & Statutory Notes */}
        <div className="mt-14 flex flex-col items-center justify-between gap-6 border-t border-[#E5E7EB] pt-8 text-xs text-muted-foreground lg:flex-row">
          {/* Left: Copyright */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <p className="font-semibold text-foreground">
              © {new Date().getFullYear()} QRslice Inc. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-muted-foreground">
              <Link to="/terms" className="hover:text-primary transition-colors">
                Terms
              </Link>
              <span>•</span>
              <Link to="/privacy" className="hover:text-primary transition-colors">
                Privacy
              </Link>
              <span>•</span>
              <Link to="/refund-policy" className="hover:text-primary transition-colors">
                Refunds
              </Link>
              <span>•</span>
              <Link to="/cookie-policy" className="hover:text-primary transition-colors">
                Cookies
              </Link>
              <span>•</span>
              <Link to="/contact" className="hover:text-primary transition-colors">
                Grievance
              </Link>
            </div>
          </div>

          {/* Right: Operational Status with radar pulse */}
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              All Systems Operational (99.99%)
            </div>
            <span className="hidden sm:inline text-border select-none">|</span>
            <span className="hidden sm:inline font-medium text-muted-foreground">
              Made in India for Creators Worldwide
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
