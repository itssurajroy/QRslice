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
    q: "Does QRslice host my video file?",
    a: "No. This free generator creates a scannable QR code pointing to your public HTTPS video link (YouTube, Vimeo, Google Drive, or your website).",
  },
  {
    q: "Are free video QR codes watermarked?",
    a: "Free downloads are 512px PNG with the QRslice center logo. Pro (₹149/mo) and Business (₹299/mo) unlock 1024px exports without watermark.",
  },
];

export const Route = createFileRoute("/tools/video-qr-generator")({
  head: () =>
    buildPageHead({
      title: "Free Video QR Code Generator | QRslice",
      description:
        "Create a scannable QR code for any YouTube, Vimeo, or hosted HTTPS video link with custom framed presets.",
      path: "/tools/video-qr-generator",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
          { name: "Video QR Generator", path: "/tools/video-qr-generator" },
        ]),
        faqJsonLd(FAQS),
      ],
    }),
  component: VideoQrGeneratorPage,
});

function VideoQrGeneratorPage() {
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("WATCH VIDEO"));
  const validation = validateQrUrlInput(urlInput);
  const value = validation.ok && validation.url.startsWith("https://") ? validation.url : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />
      <main id="main-content" className="container-app py-10 sm:py-14">
        <ToolHero
          badge="Free QR Tool"
          title="Video QR Code Generator"
          subtitle="Turn any public HTTPS video link (YouTube, Vimeo, Drive, or hosted MP4) into a print-ready QR code."
        />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className={toolCardCls}>
              <label htmlFor="video-url" className={labelCls}>
                Public HTTPS video URL
              </label>
              <Input
                id="video-url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={pillInputCls}
              />
              <p className={hintCls}>Link-only QR: QRslice does not upload or host video files.</p>
            </section>
            <QrDesignPanel design={design} onChange={setDesign} isPro={isPro} />
          </div>
          <div className="lg:col-span-5">
            <QrPreviewCard
              payload={value ?? ""}
              valid={Boolean(value)}
              invalidMessage="Enter a valid public https:// video URL."
              design={design}
              isPro={isPro}
              fileNamePrefix="qrslice-video-qr"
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
