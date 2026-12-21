import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAirbnb } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/airbnb-qr-generator")({
  head: () => buildToolHead("airbnb-qr-generator"),
  component: AirbnbQrGeneratorPage,
});

function AirbnbQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "airbnb-qr-generator",
        title: "Airbnb QR Code Generator",
        subtitle:
          "Create a QR code for your Airbnb rooms or experiences listing. Paste the link or type the listing ID and print it on property boards, cards and local guides.",
        frameText: "SCAN TO BOOK",
        inputLabel: "Airbnb listing link or ID",
        placeholder: "airbnb.co.in/rooms/12345678",
        hint: "Paste the listing link, or just the numeric listing ID.",
        invalidMessage: "Paste your Airbnb listing link and your QR code will appear here.",
        copyNoun: "Airbnb link",
        fileNamePrefix: "qrslice-airbnb-qr",
        conversionContext: "Airbnb listing",
        faq: {
          q: "Can I print this at the property for direct bookings?",
          a: "The QR opens your Airbnb listing, so bookings stay on Airbnb with its payments and protections. Check your local rules and any building or society restrictions on signage. QRslice is not affiliated with Airbnb.",
        },
        parse: (raw) => parseAirbnb(raw),
      }}
    />
  );
}
