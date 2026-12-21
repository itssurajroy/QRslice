import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseTikTok } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/tiktok-qr-generator")({
  head: () => buildToolHead("tiktok-qr-generator"),
  component: TiktokQrGeneratorPage,
});

function TiktokQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "tiktok-qr-generator",
        title: "TikTok QR Code Generator",
        subtitle:
          "Create a QR code for your TikTok profile or one video. Print it on packaging, posters and shop boards where your audience already is.",
        frameText: "SCAN TO FOLLOW",
        inputLabel: "TikTok username or video link",
        placeholder: "@yourbrand or tiktok.com/@yourbrand/video/...",
        hint: "Just the username, or paste a profile or video link. Short vm.tiktok.com links are rejected because they can expire.",
        invalidMessage: "Enter your TikTok username and your QR code will appear here.",
        copyNoun: "TikTok link",
        fileNamePrefix: "qrslice-tiktok-qr",
        conversionContext: "TikTok profile",
        faq: {
          q: "Why are vm.tiktok.com short links rejected?",
          a: "Those short links are redirect codes that can stop resolving, which would break printed material. The full tiktok.com/@username link is permanent, so the tool asks for that instead. QRslice is not affiliated with TikTok or ByteDance.",
        },
        parse: (raw) => parseTikTok(raw),
      }}
    />
  );
}
