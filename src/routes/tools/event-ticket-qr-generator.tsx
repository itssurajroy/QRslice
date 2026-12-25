import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  defaultDesign,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { buildPageHead, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { validateQrUrlInput } from "@/lib/validation";

const FAQS = [
  {
    q: "Can I link to my event ticket or RSVP page?",
    a: "Yes. Paste your ticket checkout, RSVP form, or unique pass URL (HTTPS) to generate a high-contrast QR code ready for digital or print passes.",
  },
];

export const Route = createFileRoute("/tools/event-ticket-qr-generator")({
  head: () =>
    buildPageHead({
      title: "Free Event Ticket QR Code Generator | QRslice",
      description:
        "Generate scannable QR codes for event tickets, passes, and RSVP links with custom frames.",
      path: "/tools/event-ticket-qr-generator",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: "Event Ticket QR Generator", path: "/tools/event-ticket-qr-generator" },
        ]),
        faqJsonLd(FAQS),
      ],
    }),
  component: EventTicketQrGeneratorPage,
});

function EventTicketQrGeneratorPage() {
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("EVENT PASS"));
  const validation = validateQrUrlInput(urlInput);
  const value = validation.ok && validation.url.startsWith("https://") ? validation.url : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />
      <main id="main-content" className="container-app py-10 sm:py-14">
        <ToolHero
          badge="Free QR Tool"
          title="Event Ticket QR Code Generator"
          subtitle="Create high-contrast QR codes for event check-in passes, booking pages, and RSVP links."
        />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className={toolCardCls}>
              <label htmlFor="ticket-url" className={labelCls}>
                Ticket or RSVP HTTPS URL
              </label>
              <Input
                id="ticket-url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://events.example.com/pass/123"
                className={pillInputCls}
              />
              <p className={hintCls}>Always test-scan your printed pass before the event.</p>
            </section>
            <QrDesignPanel design={design} onChange={setDesign} isPro={isPro} />
          </div>
          <div className="lg:col-span-5">
            <QrPreviewCard
              payload={value ?? ""}
              valid={Boolean(value)}
              invalidMessage="Enter a valid public https:// ticket or RSVP URL."
              design={design}
              isPro={isPro}
              fileNamePrefix="qrslice-event-ticket-qr"
            />
          </div>
        </div>
        <div className="mt-10">
          <QrSliceConversionCard />
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
