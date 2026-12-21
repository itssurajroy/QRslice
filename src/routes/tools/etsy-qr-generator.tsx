import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseEtsy } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/etsy-qr-generator")({
  head: () => buildToolHead("etsy-qr-generator"),
  component: EtsyQrGeneratorPage,
});

function EtsyQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "etsy-qr-generator",
        title: "Etsy QR Code Generator",
        subtitle:
          "Create a QR code for your Etsy shop or a single listing from just the shop name, for packaging and market stalls.",
        frameText: "SCAN TO SHOP",
        inputLabel: "Etsy shop name or listing link",
        placeholder: "YourShop or etsy.com/shop/YourShop",
        hint: "Shop names use letters and numbers only. Listing links work too.",
        invalidMessage: "Enter your Etsy shop name and your QR code will appear here.",
        copyNoun: "Etsy link",
        fileNamePrefix: "qrslice-etsy-qr",
        conversionContext: "Etsy shop",
        faq: {
          q: "Shop link or listing link?",
          a: "Use the shop link on packaging and cards so buyers see the full range. Use a listing link on a specific product's tag. QRslice is not affiliated with Etsy, Inc..",
        },
        parse: (raw) => parseEtsy(raw),
      }}
    />
  );
}
