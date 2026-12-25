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
    q: "How do shops use a loyalty QR code?",
    a: "Link the QR code to your customer rewards page, digital stamp card, or WhatsApp opt-in so repeat buyers can join in one scan.",
  },
];

export const Route = createFileRoute("/tools/loyalty-qr-generator")({
  head: () =>
    buildPageHead({
      title: "Free Loyalty QR Code Generator | QRslice",
      description:
        "Create scannable loyalty program and rewards QR codes for cafes, salons, and retail counters.",
      path: "/tools/loyalty-qr-generator",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: "Loyalty QR Generator", path: "/tools/loyalty-qr-generator" },
        ]),
        faqJsonLd(FAQS),
      ],
    }),
  component: LoyaltyQrGeneratorPage,
});

function LoyaltyQrGeneratorPage() {
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN FOR REWARDS"));
  const validation = validateQrUrlInput(urlInput);
  const value = validation.ok && validation.url.startsWith("https://") ? validation.url : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />
      <main id="main-content" className="container-app py-10 sm:py-14">
        <ToolHero
          badge="Free QR Tool"
          title="Loyalty QR Code Generator"
          subtitle="Turn your rewards program or stamp-card link into a bold QR code for checkout counters."
        />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className={toolCardCls}>
              <label htmlFor="loyalty-url" className={labelCls}>
                Loyalty or rewards HTTPS URL
              </label>
              <Input
                id="loyalty-url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/rewards"
                className={pillInputCls}
              />
              <p className={hintCls}>Encodes your public HTTPS rewards link directly.</p>
            </section>
            <QrDesignPanel design={design} onChange={setDesign} isPro={isPro} />
          </div>
          <div className="lg:col-span-5">
            <QrPreviewCard
              payload={value ?? ""}
              valid={Boolean(value)}
              invalidMessage="Enter a valid public https:// loyalty or rewards URL."
              design={design}
              isPro={isPro}
              fileNamePrefix="qrslice-loyalty-qr"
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
