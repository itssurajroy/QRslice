import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MessageSquare, Sparkles, ExternalLink, Phone, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildWhatsAppPayload } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/whatsapp-qr-generator")({
  head: () => buildToolHead("whatsapp-qr-generator"),
  component: WhatsAppQrGeneratorPage,
});

const COUNTRY_CODES = [
  { code: "+91", label: "India (+91)" },
  { code: "+1", label: "US / Canada (+1)" },
  { code: "+44", label: "United Kingdom (+44)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+49", label: "Germany (+49)" },
];

function WhatsAppQrGeneratorPage() {
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("9876543210");
  const [message, setMessage] = useState(
    "Hi! I would like to inquire about your creator services.",
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const waUrl = buildWhatsAppPayload({
    countryCode,
    phone: cleanPhone,
    message,
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(waUrl);
    setCopiedLink(true);
    toast.success("WhatsApp link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="whatsapp-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
              Click-to-Chat • No Contact Saving Required
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              WhatsApp QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Allow customers and followers to start a WhatsApp conversation with you with a single
              scan.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <label
                    htmlFor="wa-phone"
                    className="block text-sm font-bold text-foreground mb-1.5"
                  >
                    Country Code & WhatsApp Phone Number *
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      id="wa-country-code"
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-10 rounded-xl border border-border bg-background px-3 text-sm font-semibold focus:border-primary focus:outline-none"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1 min-w-0">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="wa-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="pl-9 rounded-xl text-sm font-mono"
                      />
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Do not include leading zeroes, plus symbols, or spaces in the phone field.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="wa-msg"
                    className="block text-sm font-bold text-foreground mb-1.5"
                  >
                    Pre-filled Greeting Message (Optional)
                  </label>
                  <Textarea
                    id="wa-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Hello! I'm reaching out regarding your creator consulting."
                    className="rounded-xl text-sm"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    This message will automatically populate the user's WhatsApp chat input box when
                    they scan.
                  </p>
                </div>

                {/* Action Buttons: Test & Copy Link */}
                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <a href={waUrl} target="_blank" rel="noopener noreferrer">
                      Open WhatsApp Test Link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyLink}
                    className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedLink ? "Copied wa.me link" : "Copy wa.me link"}
                  </Button>
                </div>
              </div>

              {/* Right QR Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={waUrl}
                  darkColor="#064E3B"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="M"
                  frameLabel="SCAN TO CHAT ON WHATSAPP"
                  fileNamePrefix={`whatsapp-qr-${countryCode.replace(/[^0-9]/g, "")}-${cleanPhone}`}
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Customer Support &amp; DMs</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Put WhatsApp QR codes on packaging inserts or receipts so buyers start direct
                  support chats in one tap.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">
                  Inbound Leads &amp; Bookings
                </h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Pre-fill inquiry messages on presentation slides and booth banners to start
                  high-intent client chats.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Direct 1-Tap Connect</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Eliminates the friction of asking potential clients or fans to manually save
                  numbers to their contacts first.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">WhatsApp QR Code Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Does the scanner have to save my phone number first?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    No. The QR uses WhatsApp's official `wa.me` deep link. Scanning opens an instant
                    chat window immediately without saving contacts.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Does this support WhatsApp Business?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Yes. Works identically across standard WhatsApp and WhatsApp Business accounts.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Can I change the pre-filled message after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Static codes encode the text directly. For links you can route or edit anytime
                    without reprinting, connect to a free QRslice page.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="whatsapp-qr-generator" />

            <QrSliceConversionCard toolContext="WhatsApp chat" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
