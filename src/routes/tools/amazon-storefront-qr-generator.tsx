import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAmazonStorefront } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/amazon-storefront-qr-generator")({
  head: () => buildToolHead("amazon-storefront-qr-generator"),
  component: AmazonStorefrontQrGeneratorPage,
});

function AmazonStorefrontQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "amazon-storefront-qr-generator",
        title: "Amazon Storefront QR Code Generator",
        subtitle:
          "Create a QR code for your Amazon storefront or a product listing. Tracking clutter is stripped so the printed code stays clean and permanent.",
        frameText: "SCAN TO SHOP",
        inputLabel: "Amazon storefront or product link",
        placeholder: "amazon.in/shop/yourbrand",
        hint: "Paste the storefront link, or a product link containing /dp/.",
        invalidMessage: "Paste your Amazon link and your QR code will appear here.",
        copyNoun: "Amazon link",
        fileNamePrefix: "qrslice-amazon-storefront-qr",
        conversionContext: "Amazon storefront",
        faq: {
          q: "Will this break Amazon affiliate rules?",
          a: "The tool strips tracking and affiliate parameters and encodes the clean storefront or product address, so it is safe for packaging. Do not print affiliate-tagged links offline; that violates Amazon's programme policies. QRslice is not affiliated with Amazon.",
        },
        parse: (raw) => parseAmazonStorefront(raw),
      }}
    />
  );
}
