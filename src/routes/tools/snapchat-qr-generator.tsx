import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseSnapchat } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/snapchat-qr-generator")({
  head: () => buildToolHead("snapchat-qr-generator"),
  component: SnapchatQrGeneratorPage,
});

function SnapchatQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "snapchat-qr-generator",
        title: "Snapchat QR Code Generator",
        subtitle:
          "Create a QR code that opens your Snapchat add-friend page. Type just your username and print it on posters, packaging and shop boards.",
        frameText: "SCAN TO ADD ME",
        inputLabel: "Snapchat username",
        placeholder: "@yourbrand or snapchat.com/@yourbrand",
        hint: "Just the username is enough. The QR opens snapchat.com/add/your-username.",
        invalidMessage: "Enter your Snapchat username and your QR code will appear here.",
        copyNoun: "Snapchat link",
        fileNamePrefix: "qrslice-snapchat-qr",
        conversionContext: "Snapchat profile",
        faq: {
          q: "Does the scanner need Snapchat installed?",
          a: "The QR opens your add-friend page in the browser, which hands off to the Snapchat app when it is installed. QRslice is not affiliated with Snapchat Inc..",
        },
        parse: (raw) => parseSnapchat(raw),
      }}
    />
  );
}
