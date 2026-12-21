import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseLine } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/line-qr-generator")({
  head: () => buildToolHead("line-qr-generator"),
  component: LineQrGeneratorPage,
});

function LineQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "line-qr-generator",
        title: "LINE QR Code Generator",
        subtitle:
          "Create a QR code that adds your LINE ID or official account as a friend, for counters, packaging and posters.",
        frameText: "SCAN TO ADD FRIEND",
        inputLabel: "LINE ID or official account",
        placeholder: "your.id or @yourshop",
        hint: "Personal IDs open line.me/ti/p/~your-id. Official accounts start with @.",
        invalidMessage: "Enter your LINE ID and your QR code will appear here.",
        copyNoun: "LINE link",
        fileNamePrefix: "qrslice-line-qr",
        conversionContext: "LINE account",
        faq: {
          q: "Personal ID or official account?",
          a: "Type a plain ID for a personal add-friend link, or @your-id for an official account. Businesses should use an official account so customers are not adding a personal profile. QRslice is not affiliated with LINE Corporation.",
        },
        parse: (raw) => parseLine(raw),
      }}
    />
  );
}
