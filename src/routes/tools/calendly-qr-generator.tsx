import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseCalendly } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/calendly-qr-generator")({
  head: () => buildToolHead("calendly-qr-generator"),
  component: CalendlyQrGeneratorPage,
});

function CalendlyQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "calendly-qr-generator",
        title: "Calendly QR Code Generator",
        subtitle:
          "Create a QR code for your Calendly booking page or a specific event type. Add it to visiting cards, proposals, shop boards and event banners.",
        frameText: "SCAN TO BOOK A CALL",
        inputLabel: "Calendly username or booking link",
        placeholder: "yourname or calendly.com/yourname/30min",
        hint: "Just the username, or paste the full booking or event-type link.",
        invalidMessage: "Enter your Calendly username and your QR code will appear here.",
        copyNoun: "Booking link",
        fileNamePrefix: "qrslice-calendly-qr",
        conversionContext: "Calendly booking page",
        faq: {
          q: "Booking page or one event type - which should I print?",
          a: "Print a specific event type (like a 30-minute intro call) when the material has one clear offer; use the main booking page on general cards. QRslice is not affiliated with Calendly.",
        },
        parse: (raw) => parseCalendly(raw),
      }}
    />
  );
}
