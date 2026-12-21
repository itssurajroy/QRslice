import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleDocs } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-docs-qr-generator")({
  head: () => buildToolHead("google-docs-qr-generator"),
  component: GoogleDocsQrGeneratorPage,
});

function GoogleDocsQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-docs-qr-generator",
        title: "Google Docs QR Code Generator",
        subtitle:
          "Create a QR code for a Google Doc share link, cleaned to the readable view page for handouts and boards.",
        frameText: "SCAN TO READ",
        inputLabel: "Google Docs share link",
        placeholder: "https://docs.google.com/document/d/...",
        hint: "Set sharing to anyone with the link first, or scanners will hit a sign-in wall.",
        invalidMessage: "Paste your Google Docs link and your QR code will appear here.",
        copyNoun: "Google Docs link",
        fileNamePrefix: "qrslice-google-docs-qr",
        conversionContext: "Google Doc",
        faq: {
          q: "Why was my edit link changed to view?",
          a: "Scanners should land on the readable page, not an editor. The tool keeps the same document and swaps the ending to /view. Who can open it still depends on your sharing settings. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleDocs(raw),
      }}
    />
  );
}
