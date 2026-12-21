import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleMaps } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-maps-qr-generator")({
  head: () => buildToolHead("google-maps-qr-generator"),
  component: GoogleMapsQrGeneratorPage,
});

function GoogleMapsQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-maps-qr-generator",
        title: "Google Maps QR Code Generator",
        subtitle:
          "Create a QR code that opens Google Maps at your shop, office or event venue. Type the place name, paste coordinates, or paste a Maps link - customers get directions instantly.",
        frameText: "SCAN FOR DIRECTIONS",
        inputLabel: "Place name, address, coordinates or Maps link",
        placeholder: "Your Shop, MG Road, Bengaluru",
        hint: "A clear place name plus area works best. Short goo.gl links are rejected because Google can reset them.",
        invalidMessage: "Type your place name or address and your QR code will appear here.",
        copyNoun: "Maps link",
        fileNamePrefix: "qrslice-google-maps-qr",
        conversionContext: "Google Maps directions",
        faq: {
          q: "How is this different from the Location QR tool?",
          a: "This tool opens Google Maps with search and directions, which suits shops and venues. The Location QR tool encodes raw geo coordinates that any maps app can open, which suits exact pins. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleMaps(raw),
      }}
    />
  );
}
