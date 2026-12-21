import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseZoom } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/zoom-qr-generator")({
  head: () => buildToolHead("zoom-qr-generator"),
  component: ZoomQrGeneratorPage,
});

function ZoomQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "zoom-qr-generator",
        title: "Zoom QR Code Generator",
        subtitle:
          "Create a QR code for your Zoom meeting. Paste the join link (the passcode rides along) or type the meeting ID, then print it on agendas, posters and classroom boards.",
        frameText: "SCAN TO JOIN ON ZOOM",
        inputLabel: "Zoom join link or meeting ID",
        placeholder: "zoom.us/j/1234567890?pwd=...",
        hint: "Paste the full join link so the passcode is included, or type the meeting ID.",
        invalidMessage: "Paste your Zoom join link and your QR code will appear here.",
        copyNoun: "Zoom link",
        fileNamePrefix: "qrslice-zoom-qr",
        conversionContext: "Zoom meeting",
        faq: {
          q: "Is the passcode included in the QR?",
          a: "Yes, when you paste the full join link with its pwd parameter - scanners join without typing anything. Treat printed codes like the invitation itself and use waiting rooms for public events. QRslice is not affiliated with Zoom.",
        },
        parse: (raw) => parseZoom(raw),
      }}
    />
  );
}
