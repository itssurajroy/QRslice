import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseImageLink } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/image-qr-generator")({
  head: () => buildToolHead("image-qr-generator"),
  component: ImageQrGeneratorPage,
});

function ImageQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "image-qr-generator",
        title: "Image QR Code Generator",
        subtitle:
          "Create a QR code that opens a direct image link - a photo, poster, menu photo or price list. The link must end in an image file so scanners open the picture itself.",
        frameText: "SCAN TO VIEW",
        inputLabel: "Direct image link",
        placeholder: "https://yourbrand.com/poster.jpg",
        hint: "The link should end in .jpg, .png, .webp, .gif or .svg. Host the image anywhere public first.",
        invalidMessage: "Paste a direct image link and your QR code will appear here.",
        copyNoun: "image link",
        fileNamePrefix: "qrslice-image-qr",
        conversionContext: "image sharing",
        faq: {
          q: "Can I upload the image here instead?",
          a: "This tool encodes a link to an image you already host (your site, Drive with public sharing, or an image host). For a hosted page with photos and links together, use a QRslice page and print its QR instead.",
        },
        parse: (raw) => parseImageLink(raw),
      }}
    />
  );
}
