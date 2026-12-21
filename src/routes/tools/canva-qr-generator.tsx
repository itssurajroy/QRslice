import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseCanva } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/canva-qr-generator")({
  head: () => buildToolHead("canva-qr-generator"),
  component: CanvaQrGeneratorPage,
});

function CanvaQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "canva-qr-generator",
        title: "Canva QR Code Generator",
        subtitle:
          "Create a QR code for a Canva design's public view link: menus, price lists, invitations and posters.",
        frameText: "SCAN TO VIEW",
        inputLabel: "Canva design share link",
        placeholder: "https://www.canva.com/design/.../view",
        hint: "Use the public view link from Share. Expiring canva.link short links are rejected so print never breaks.",
        invalidMessage: "Paste your Canva design link and your QR code will appear here.",
        copyNoun: "Canva link",
        fileNamePrefix: "qrslice-canva-qr",
        conversionContext: "Canva design",
        faq: {
          q: "Why are canva.link links rejected?",
          a: "Those short links are redirect codes that can stop resolving, which would break printed material. The full canva.com/design view link is permanent. QRslice is not affiliated with Canva.",
        },
        parse: (raw) => parseCanva(raw),
      }}
    />
  );
}
