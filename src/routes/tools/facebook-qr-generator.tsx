import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseFacebook } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/facebook-qr-generator")({
  head: () => buildToolHead("facebook-qr-generator"),
  component: FacebookQrGeneratorPage,
});

function FacebookQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "facebook-qr-generator",
        title: "Facebook QR Code Generator",
        subtitle:
          "Create a QR code that opens your Facebook Page or profile. Put it on shop boards, bills, packaging and posters so customers follow you in one scan.",
        frameText: "SCAN TO FOLLOW",
        inputLabel: "Facebook Page username or link",
        placeholder: "yourpage or facebook.com/yourpage",
        hint: "The username after facebook.com/, or paste the full Page or profile link.",
        invalidMessage: "Enter your Facebook Page username and your QR code will appear here.",
        copyNoun: "Facebook link",
        fileNamePrefix: "qrslice-facebook-qr",
        conversionContext: "Facebook Page",
        faq: {
          q: "Does scanning like or follow my Page automatically?",
          a: "No. The QR opens your Page and the visitor decides whether to follow. QRslice is not affiliated with Facebook or Meta and cannot add followers or likes.",
        },
        parse: (raw) => parseFacebook(raw),
      }}
    />
  );
}
