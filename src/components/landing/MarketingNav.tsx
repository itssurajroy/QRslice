import { Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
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
import { openCookiePreferences } from "@/components/legal/cookie-preferences";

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
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolsOpen(false);
        setMobileOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-border bg-white/95 backdrop-blur-xl shadow-xs py-2.5"
          : "border-b border-border/60 bg-white/90 backdrop-blur-lg py-3.5"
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

            {/* Free QR Tools Mega-Dropdown (click + keyboard accessible) */}
            <div ref={toolsRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsOpen((open) => !open)}
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                aria-controls="free-tools-menu"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  toolsOpen
                    ? "bg-lavender text-violet-ink font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-pale"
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
                <div
                  id="free-tools-menu"
                  className="absolute -left-12 top-full pt-3 w-[660px] animate-in fade-in slide-in-from-top-1 duration-150 z-50"
                >
                  <div className="rounded-3xl border border-border bg-card p-5 shadow-2xl ring-1 ring-black/5">
                    {/* Header banner inside dropdown */}
                    <Link
                      to="/tools"
                      onClick={() => setToolsOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-4 py-3 bg-pale hover:bg-lavender text-violet-ink transition border border-lavender group mb-4"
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
            className="rounded-full px-6 py-2.5 bg-primary hover:bg-primary-deep text-primary-foreground font-bold shadow-sm transition-all"
          >
            <Link to="/sign-up" className="inline-flex items-center gap-2">
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="rounded-xl p-2.5 text-foreground lg:hidden hover:bg-pale transition border border-border min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-border/70 bg-card/95 backdrop-blur-2xl px-5 py-6 lg:hidden animate-in slide-in-from-top-2 duration-200 max-h-[85vh] overflow-y-auto"
        >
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
              About QRslice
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
                className="w-full justify-center rounded-xl py-5 font-bold bg-primary hover:bg-primary-deep text-primary-foreground shadow-sm"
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
  return (
    <footer className="relative border-t border-border bg-white pt-14 pb-10 text-[#17142B]">
      <div className="container-app">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <Logo size="md" />
            <p className="text-sm text-[#52525B] leading-relaxed max-w-xs">
              Link-in-bio pages, digital downloads, UPI support buttons, and printable QR codes for
              creators in India.
            </p>
          </div>

          {/* Column 2: Platform */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/features" className="text-[#17142B] hover:text-primary font-medium">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="text-[#17142B] hover:text-primary font-medium">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#17142B] hover:text-primary font-medium">
                  About QRslice
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#17142B] hover:text-primary font-medium">
                  Contact &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Free Tools */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
              Free Tools
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/tools" className="font-semibold text-primary hover:underline">
                  All Free Tools →
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/custom-qr-generator"
                  className="text-[#17142B] hover:text-primary font-medium"
                >
                  QR Code Designer
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/upi-qr-generator"
                  className="text-[#17142B] hover:text-primary font-medium"
                >
                  UPI QR Generator
                </Link>
              </li>
              <li>
                <Link
                  to="/tools/invoice-generator"
                  className="text-[#17142B] hover:text-primary font-medium"
                >
                  Invoice Generator
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
              Legal
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/terms" className="text-[#17142B] hover:text-primary font-medium">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-[#17142B] hover:text-primary font-medium">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="text-[#17142B] hover:text-primary font-medium">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="text-[#17142B] hover:text-primary font-medium">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className="text-[#52525B] hover:text-primary cursor-pointer text-left font-medium"
                >
                  Cookie Preferences
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-[#52525B] sm:flex-row">
          <p className="font-semibold text-[#17142B]">
            © {new Date().getFullYear()} QRslice. All rights reserved.
          </p>
          <p className="font-medium">Built for creators in India</p>
        </div>
      </div>
    </footer>
  );
}
