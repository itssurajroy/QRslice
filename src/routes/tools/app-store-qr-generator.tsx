import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAppStore } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/app-store-qr-generator")({
  head: () => buildToolHead("app-store-qr-generator"),
  component: AppStoreQrGeneratorPage,
});

function AppStoreQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "app-store-qr-generator",
        title: "App Store QR Code Generator",
        subtitle:
          "Create a QR code that opens your iPhone or iPad app on the App Store. Paste the store link and print it on packaging, posters and receipts.",
        frameText: "SCAN TO GET THE APP",
        inputLabel: "App Store link",
        placeholder: "apps.apple.com/in/app/yourapp/id123456789",
        hint: "Copy the link from your app's App Store page; it ends with an id number.",
        invalidMessage: "Paste your App Store link and your QR code will appear here.",
        copyNoun: "App Store link",
        fileNamePrefix: "qrslice-app-store-qr",
        conversionContext: "iOS app",
        faq: {
          q: "What happens on Android when this is scanned?",
          a: "It opens the App Store web page, which Android users cannot install from. Print the Google Play code beside it, or use one QRslice page link listing both stores. QRslice is not affiliated with Apple.",
        },
        parse: (raw) => parseAppStore(raw),
      }}
    />
  );
}
