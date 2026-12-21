import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseShopifyStore } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/shopify-store-qr-generator")({
  head: () => buildToolHead("shopify-store-qr-generator"),
  component: ShopifyStoreQrGeneratorPage,
});

function ShopifyStoreQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "shopify-store-qr-generator",
        title: "Shopify Store QR Code Generator",
        subtitle:
          "Create a QR code for your Shopify store, a collection or a product page. Works with myshopify.com addresses and custom domains alike.",
        frameText: "SCAN TO SHOP",
        inputLabel: "Store address",
        placeholder: "yourstore.com or yourstore.myshopify.com",
        hint: "Add a path for a collection or product, for example yourstore.com/collections/bestsellers.",
        invalidMessage: "Enter your store address and your QR code will appear here.",
        copyNoun: "Store link",
        fileNamePrefix: "qrslice-shopify-store-qr",
        conversionContext: "online store",
        faq: {
          q: "Should the QR open the store home or a collection?",
          a: "A bestsellers collection usually converts better from packaging because shoppers land on products, not a homepage. Use the home page on general brand material. QRslice is not affiliated with Shopify.",
        },
        parse: (raw) => parseShopifyStore(raw),
      }}
    />
  );
}
