import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGmail } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/gmail-qr-generator")({
  head: () => buildToolHead("gmail-qr-generator"),
  component: GmailQrGeneratorPage,
});

function GmailQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "gmail-qr-generator",
        title: "Gmail QR Code Generator",
        subtitle:
          "Create a QR code that opens Gmail compose addressed to you, with an optional subject. The scanner needs to be signed in to Gmail.",
        frameText: "SCAN TO EMAIL US",
        inputLabel: "Email address",
        placeholder: "hello@yourshop.com",
        hint: "This opens Gmail's compose window in a browser. For every mail app, use the Email QR tool instead.",
        invalidMessage: "Enter the email address and your QR code will appear here.",
        copyNoun: "Gmail compose link",
        fileNamePrefix: "qrslice-gmail-qr",
        conversionContext: "Gmail compose",
        faq: {
          q: "Gmail QR or Email QR?",
          a: "This tool opens Gmail compose specifically, which needs the scanner signed in to Gmail. The Email QR tool uses a standard mailto link that opens whatever mail app the phone prefers. QRslice is not affiliated with Google.",
        },
        secondary: {
          label: "Subject (optional)",
          placeholder: "Order help",
          hint: "Pre-filled in the compose window. Keep it short.",
        },
        parse: (raw, secondary) => parseGmail(raw, secondary),
      }}
    />
  );
}
