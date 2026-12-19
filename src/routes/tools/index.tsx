import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { QrCode, Sparkles, ArrowRight, Search, CheckCircle2 } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PanelPending } from "@/components/PanelPending";
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools, type ToolCategoryId } from "@/lib/tools-catalog";
import { PUBLIC_HOST } from "@/lib/validation";

const canonicalToolsUrl = `https://${PUBLIC_HOST}/tools`;

export const Route = createFileRoute("/tools/")({
  head: () => ({
    meta: [
      { title: "Free QR & Creator Tools Suite — 14 Free Tools | QRslice" },
      {
        name: "description",
        content:
          "Explore all 14 free QR and creator growth tools: URL QR, UPI payment QR, WiFi, WhatsApp, vCard, custom QR designer, QR scanner, UTM builder, bio generator, and income calculators.",
      },
      { property: "og:title", content: "Free QR & Creator Tools Suite | QRslice" },
      {
        property: "og:description",
        content:
          "Explore 14 free QR, audience, and monetization tools for creators and modern businesses. 100% free with zero sign-up required.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonicalToolsUrl },
      { property: "og:site_name", content: "QRslice" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Free QR & Creator Tools Suite | QRslice" },
      {
        name: "twitter:description",
        content:
          "Explore 14 free QR, audience, and monetization tools for creators. 100% free with zero sign-up required.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: canonicalToolsUrl }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Free QR & Creator Growth Tools Directory",
          url: canonicalToolsUrl,
          description:
            "Complete directory of 14 free QR code generators, scanners, UTM builders, and creator calculators.",
          provider: {
            "@type": "Organization",
            name: "QRslice",
            url: `https://${PUBLIC_HOST}`,
          },
        }),
      },
    ],
  }),
  pendingComponent: PanelPending,
  component: ToolsDirectoryPage,
});

export function ToolsDirectoryPage() {
  const [activeCategory, setActiveCategory] = useState<ToolCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTools = useMemo(() => {
    return searchTools(ALL_TOOLS, activeCategory, searchQuery);
  }, [activeCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Directory Hero */}
        <section className="relative overflow-hidden pt-12 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="container-app max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free Creator Suite • 14 Free Tools • Zero Sign-Up Required
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-violet-ink sm:text-5xl md:text-6xl">
              Free QR Code Tools
            </h1>
            <p className="mt-4 text-lg text-muted-foreground md:text-xl max-w-2xl mx-auto">
              Create, customize, scan, and share QR codes, calculate sponsorships, and track
              campaigns — completely free.
            </p>

            {/* Search Bar */}
            <div className="mt-8 mx-auto max-w-md">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  aria-label="Search free QR and creator tools"
                  placeholder="Search tools (e.g. WiFi, UPI, vCard, Scanner, UTM, Invoice)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-11 pr-4 py-6 rounded-2xl border-2 border-border bg-card shadow-sm text-sm focus:border-primary"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {TOOL_CATEGORIES.map((c) => {
                const count =
                  c.id === "all"
                    ? ALL_TOOLS.length
                    : ALL_TOOLS.filter((t) => t.categoryLabel === c.label).length;
                const isActive = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-pale"
                    }`}
                  >
                    <span>{c.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tools Grid */}
        <section className="pb-20 md:pb-28">
          <div className="container-app">
            {filteredTools.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border py-16 text-center">
                <QrCode className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-base font-bold text-foreground">No matching QR tools found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try searching for something else like "WiFi", "UPI", "vCard", "Scanner", "UTM", or
                  "Invoice".
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                  className="mt-4 rounded-xl text-xs font-bold"
                >
                  Reset Search
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {filteredTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <div
                      key={tool.id}
                      className="group flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-200">
                            <Icon className="h-6 w-6" />
                          </div>
                          <Badge variant="secondary" className="text-[10px] font-bold">
                            {tool.badge}
                          </Badge>
                        </div>

                        <h3 className="text-lg font-bold text-violet-ink group-hover:text-primary transition-colors">
                          {tool.name}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-foreground/80">
                          {tool.tagline}
                        </p>
                        <p className="mt-2.5 text-xs text-muted-foreground leading-relaxed">
                          {tool.description}
                        </p>

                        <ul className="mt-4 space-y-1.5 border-t border-border/60 pt-4 text-[11px] text-muted-foreground">
                          {tool.features.map((f, i) => (
                            <li key={i} className="flex items-center gap-1.5">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 pt-4 border-t border-border/60">
                        <Button
                          asChild
                          className="w-full rounded-2xl py-5 text-xs font-bold group-hover:bg-primary group-hover:text-primary-foreground transition-all shadow-xs"
                        >
                          <Link to={tool.href}>
                            {tool.ctaLabel}
                            <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Call to Action Banner */}
            <div className="mt-20 rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-lavender/40 to-card p-8 md:p-12 text-center shadow-xl shadow-primary/5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-4 py-1 text-xs font-bold text-primary mb-3">
                <Sparkles className="h-3.5 w-3.5" />
                Dynamic Creator Platform
              </span>
              <h2 className="text-2xl font-black text-violet-ink sm:text-3xl md:text-4xl">
                Turn your QR codes into a full-time creator business
              </h2>
              <p className="mt-3 text-sm text-muted-foreground md:text-base max-w-xl mx-auto">
                Share your links, sell digital downloads, and accept direct UPI payments with 0%
                platform cuts.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 font-bold shadow-lg shadow-primary/20"
                >
                  <Link to="/sign-up">
                    Create Your Free QRslice Page
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-full px-8 font-semibold"
                >
                  <Link to="/pricing">View Pricing Plans</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
