import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseX } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/x-qr-generator")({
  head: () => buildToolHead("x-qr-generator"),
  component: XQrGeneratorPage,
});

function XQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "x-qr-generator",
        title: "X (Twitter) QR Code Generator",
        subtitle:
          "Create a QR code that opens your X (formerly Twitter) profile. Add it to posters, slides, packaging and event banners so people follow without searching your handle.",
        frameText: "SCAN TO FOLLOW",
        inputLabel: "X handle",
        placeholder: "@yourbrand",
        hint: "Just the handle, with or without @. Pasting an x.com or twitter.com link works too.",
        invalidMessage: "Enter your X handle and your QR code will appear here.",
        copyNoun: "X profile link",
        fileNamePrefix: "qrslice-x-qr",
        conversionContext: "X profile",
        faq: {
          q: "Will old twitter.com links still work in the QR?",
          a: "The tool converts them to the current x.com address before encoding, so printed codes use the canonical profile URL. QRslice is not affiliated with X Corp.",
        },
        parse: (raw) => parseX(raw),
      }}
    />
  );
}
