import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseFaceTime } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/facetime-qr-generator")({
  head: () => buildToolHead("facetime-qr-generator"),
  component: FacetimeQrGeneratorPage,
});

function FacetimeQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "facetime-qr-generator",
        title: "FaceTime QR Code Generator",
        subtitle:
          "Create a QR code that starts a FaceTime call to your Apple ID email or phone number. Apple devices only.",
        frameText: "SCAN TO FACETIME",
        inputLabel: "Apple ID email or phone number",
        placeholder: "you@icloud.com or +91 98765 43210",
        hint: "FaceTime only works on iPhone, iPad and Mac. Android scanners cannot use this code.",
        invalidMessage:
          "Enter your Apple ID email or phone number and your QR code will appear here.",
        copyNoun: "FaceTime link",
        fileNamePrefix: "qrslice-facetime-qr",
        conversionContext: "FaceTime",
        faq: {
          q: "Why does nothing happen on Android?",
          a: "FaceTime is Apple-only, so Android phones have no app to open the facetime: link. If your audience mixes phones, print a WhatsApp or phone QR next to it. QRslice is not affiliated with Apple Inc..",
        },
        parse: (raw) => parseFaceTime(raw),
      }}
    />
  );
}
