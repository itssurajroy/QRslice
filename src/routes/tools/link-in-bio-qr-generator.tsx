import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Sparkles,
  Smartphone,
  ExternalLink,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { PhoneFrame } from "@/components/landing/PhoneFrame";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { sampleProfile, sampleBlocks, sampleProducts } from "@/components/landing/sample";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/link-in-bio-qr-generator")({
  head: () => buildToolHead("link-in-bio-qr-generator"),
  component: LinkInBioQrGeneratorPage,
});

function LinkInBioQrGeneratorPage() {
  const [handle, setHandle] = useState("demo_creator");
  const [copiedUrl, setCopiedUrl] = useState(false);

  const cleanHandle =
    handle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "") || "creator";
  const fullProfileUrl = `https://qrslice.com/${cleanHandle}`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(fullProfileUrl);
    setCopiedUrl(true);
    toast.success("Page link copied to clipboard!");
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="link-in-bio-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Smartphone className="h-3.5 w-3.5 text-primary" />
              Creator Growth • Offline to Online Bridge
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Link-in-Bio QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Generate an instant branded QR code for your link-in-bio page. Print it on
              merchandise, event badges, posters, and YouTube video outros.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-6 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <label
                    htmlFor="handle-input"
                    className="block text-sm font-bold text-foreground mb-1.5"
                  >
                    Your QRslice Page Username or URL *
                  </label>
                  <div className="flex items-center rounded-2xl border-2 border-primary/30 bg-background p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <span className="pl-2.5 sm:pl-3 text-xs sm:text-sm font-bold text-muted-foreground select-none shrink-0">
                      qrslice.com/
                    </span>
                    <Input
                      id="handle-input"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="yourhandle"
                      className="border-0 shadow-none focus-visible:ring-0 text-sm font-bold min-w-0"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={handleCopyUrl}
                      className="gap-1 text-xs text-primary shrink-0"
                    >
                      {copiedUrl ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedUrl ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>

                {/* Dynamic vs Static explanation */}
                <div className="rounded-2xl border border-primary/20 bg-lavender/40 p-4">
                  <div className="flex items-center gap-2 font-bold text-violet-ink text-xs mb-1">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>Why a Link-in-Bio QR is superior to single links</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    When you print a standard link QR, changing the destination requires reprinting
                    everything. When you print your QRslice page QR, you can update your links,
                    products, and videos in your dashboard anytime without changing the printed QR.
                  </p>
                </div>

                {/* Live Interactive Mobile Page Preview */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Live Creator Mobile Preview (What Fans See)
                  </span>
                  <div className="overflow-hidden rounded-2xl border border-border bg-background p-2">
                    <div className="h-72 overflow-y-auto no-scrollbar">
                      <PublicPageView
                        profile={sampleProfile("violet")}
                        blocks={sampleBlocks.slice(0, 3)}
                        products={sampleProducts.slice(0, 1)}
                        preview
                      />
                    </div>
                  </div>
                </div>

                {/* Claim or Create CTA */}
                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Don&apos;t have a QRslice page yet?
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Claim your free handle in 60 seconds.
                    </p>
                  </div>
                  <Button asChild size="sm" className="rounded-xl font-bold">
                    <Link to="/sign-up">Claim @{cleanHandle}</Link>
                  </Button>
                </div>
              </div>

              {/* Right Live Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={fullProfileUrl}
                  darkColor="#2E1065"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="H"
                  frameLabel={`SCAN FOR @${cleanHandle.toUpperCase()}`}
                  fileNamePrefix={`qrslice-bio-${cleanHandle}`}
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Always Dynamic</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Update YouTube videos, sponsors, and store products anytime. Your printed QR code
                  always sends fans to your freshest work.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Merch &amp; Video Outros</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Put your vector QR on hoodie tags, sticker sheets, and video outros to turn casual
                  viewers into paying fans.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Built-In 0% Monetization</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Accept direct UPI tips, sell digital downloads, and build your subscriber email
                  list with zero platform fees.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">
                Link-in-Bio QR Code Questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    What is a Link-in-Bio QR code?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    A dynamic QR code that opens your creator hub — housing all your links, videos,
                    store downloads, and tip jar in one sub-300ms mobile page.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Will the QR code still work if I change my links?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes! The QR points to your permanent username URL (`qrslice.com/you`). All
                    dashboard updates reflect instantly to scanners without reprinting.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can I download vector SVG for merch and apparel?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes. Download high-resolution 1024px PNG or vector SVG ready for merch tags,
                    packaging, stickers, and posters.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="link-in-bio-qr-generator" />

            <QrSliceConversionCard toolContext="creator link-in-bio" strongCta />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
