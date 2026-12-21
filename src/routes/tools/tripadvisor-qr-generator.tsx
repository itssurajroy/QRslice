import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseTripadvisor } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/tripadvisor-qr-generator")({
  head: () => buildToolHead("tripadvisor-qr-generator"),
  component: TripadvisorQrGeneratorPage,
});

function TripadvisorQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "tripadvisor-qr-generator",
        title: "Tripadvisor QR Code Generator",
        subtitle:
          "Create a QR code that opens your Tripadvisor listing so guests can read and write reviews. Print it on table tents, bills, room cards and reception desks.",
        frameText: "SCAN TO REVIEW US",
        inputLabel: "Tripadvisor listing link",
        placeholder: "tripadvisor.in/Restaurant_Review-...",
        hint: "Open your listing on Tripadvisor and copy the full review-page link.",
        invalidMessage: "Paste your Tripadvisor listing link and your QR code will appear here.",
        copyNoun: "Tripadvisor link",
        fileNamePrefix: "qrslice-tripadvisor-qr",
        conversionContext: "Tripadvisor reviews",
        faq: {
          q: "Can I offer a discount for a five-star review?",
          a: "No - incentivised reviews violate Tripadvisor policy and can get the listing penalised. Ask every guest neutrally and let the experience earn the rating. QRslice is not affiliated with Tripadvisor.",
        },
        parse: (raw) => parseTripadvisor(raw),
      }}
    />
  );
}
