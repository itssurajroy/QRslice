import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGooglePlay } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-play-qr-generator")({
  head: () => buildToolHead("google-play-qr-generator"),
  component: GooglePlayQrGeneratorPage,
});

function GooglePlayQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-play-qr-generator",
        title: "Google Play QR Code Generator",
        subtitle:
          "Create a QR code that opens your app on Google Play. Paste the store link or type the package name, then print it on packaging, posters and receipts.",
        frameText: "SCAN TO GET THE APP",
        inputLabel: "Play Store link or package name",
        placeholder: "play.google.com/store/apps/details?id=com.yourapp",
        hint: "Or just type the package name, for example com.yourcompany.app.",
        invalidMessage: "Paste your Play Store link and your QR code will appear here.",
        copyNoun: "Play Store link",
        fileNamePrefix: "qrslice-google-play-qr",
        conversionContext: "Android app",
        faq: {
          q: "What happens on iPhone when this is scanned?",
          a: "It opens the Play Store web page, which iPhone users cannot install from. Print the App Store code beside it, or use one QRslice page link that lists both stores. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGooglePlay(raw),
      }}
    />
  );
}
