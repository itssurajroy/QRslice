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
    q: "Does QRslice host my uploaded file?",
    a: "No. Paste a public HTTPS link to a file hosted on Google Drive, Dropbox, your website, or cloud storage.",
  },
];

export const Route = createFileRoute("/tools/file-qr-generator")({
  head: () =>
    buildPageHead({
      title: "Free File QR Code Generator | QRslice",
      description:
        "Create a scannable QR code for any hosted HTTPS file download link (PDF, ZIP, DOCX, brochure, or catalog).",
      path: "/tools/file-qr-generator",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: "File QR Generator", path: "/tools/file-qr-generator" },
        ]),
        faqJsonLd(FAQS),
      ],
    }),
  component: FileQrGeneratorPage,
});

function FileQrGeneratorPage() {
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO DOWNLOAD"));
  const validation = validateQrUrlInput(urlInput);
  const value = validation.ok && validation.url.startsWith("https://") ? validation.url : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />
      <main id="main-content" className="container-app py-10 sm:py-14">
        <ToolHero
          badge="Free QR Tool"
          title="File QR Code Generator"
          subtitle="Turn any public HTTPS file link (brochure, catalog, DOCX, ZIP, or PDF) into a scannable QR code."
        />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className={toolCardCls}>
              <label htmlFor="file-url" className={labelCls}>
                Public HTTPS file URL
              </label>
              <Input
                id="file-url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/brochure.pdf"
                className={pillInputCls}
              />
              <p className={hintCls}>Link-only QR: QRslice does not upload or store files.</p>
            </section>
            <QrDesignPanel design={design} onChange={setDesign} isPro={isPro} />
          </div>
          <div className="lg:col-span-5">
            <QrPreviewCard
              payload={value ?? ""}
              valid={Boolean(value)}
              invalidMessage="Enter a valid public https:// file URL."
              design={design}
              isPro={isPro}
              fileNamePrefix="qrslice-file-qr"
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
