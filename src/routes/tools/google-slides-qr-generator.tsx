import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleSlides } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-slides-qr-generator")({
  head: () => buildToolHead("google-slides-qr-generator"),
  component: GoogleSlidesQrGeneratorPage,
});

function GoogleSlidesQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-slides-qr-generator",
        title: "Google Slides QR Code Generator",
        subtitle:
          "Create a QR code for a Google Slides deck so your audience opens the slides on their phones.",
        frameText: "SCAN FOR SLIDES",
        inputLabel: "Google Slides share link",
        placeholder: "https://docs.google.com/presentation/d/...",
        hint: "Set sharing to anyone with the link first, or scanners will hit a sign-in wall.",
        invalidMessage: "Paste your Google Slides link and your QR code will appear here.",
        copyNoun: "Google Slides link",
        fileNamePrefix: "qrslice-google-slides-qr",
        conversionContext: "Google Slides deck",
        faq: {
          q: "Where do I show this during a talk?",
          a: "Put the QR on your final slide and on printed handouts. The audience scans once and keeps the deck; the view link stays valid as long as sharing stays on. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleSlides(raw),
      }}
    />
  );
}
