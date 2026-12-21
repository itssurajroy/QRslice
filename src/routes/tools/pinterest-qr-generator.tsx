import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parsePinterest } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/pinterest-qr-generator")({
  head: () => buildToolHead("pinterest-qr-generator"),
  component: PinterestQrGeneratorPage,
});

function PinterestQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "pinterest-qr-generator",
        title: "Pinterest QR Code Generator",
        subtitle:
          "Create a QR code for your Pinterest profile or one board - wedding ideas, recipes, decor, product collections. Print it on cards, packaging and event boards.",
        frameText: "SCAN FOR IDEAS",
        inputLabel: "Pinterest username or board link",
        placeholder: "yourbrand or pinterest.com/yourbrand/board",
        hint: "Just the username, or paste a profile or board link.",
        invalidMessage: "Enter your Pinterest username and your QR code will appear here.",
        copyNoun: "Pinterest link",
        fileNamePrefix: "qrslice-pinterest-qr",
        conversionContext: "Pinterest board",
        faq: {
          q: "Profile or board - which converts better?",
          a: "A specific board usually works better in print because the visitor lands on exactly the ideas the poster promised. Use the profile link on general brand material. QRslice is not affiliated with Pinterest.",
        },
        parse: (raw) => parsePinterest(raw),
      }}
    />
  );
}
