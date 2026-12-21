import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseZomato } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/zomato-qr-generator")({
  head: () => buildToolHead("zomato-qr-generator"),
  component: ZomatoQrGeneratorPage,
});

function ZomatoQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "zomato-qr-generator",
        title: "Zomato QR Code Generator",
        subtitle:
          "Create a QR code that opens your restaurant's Zomato page for ordering, menus and reviews. Print it on packaging, boards, bills and delivery boxes.",
        frameText: "SCAN TO ORDER",
        inputLabel: "Zomato restaurant link",
        placeholder: "zomato.com/delhi/your-restaurant",
        hint: "Open your restaurant page on Zomato and copy the full link including the city.",
        invalidMessage: "Paste your Zomato link and your QR code will appear here.",
        copyNoun: "Zomato link",
        fileNamePrefix: "qrslice-zomato-qr",
        conversionContext: "Zomato ordering",
        faq: {
          q: "Zomato QR or my own menu QR - which should I print?",
          a: "Print your own menu QR in-store, where you keep the full margin, and the Zomato QR on delivery packaging and boards where ordering convenience matters. Many restaurants run both. QRslice is not affiliated with Zomato.",
        },
        parse: (raw) => parseZomato(raw),
      }}
    />
  );
}
