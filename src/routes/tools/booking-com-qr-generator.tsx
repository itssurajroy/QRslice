import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseBookingCom } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/booking-com-qr-generator")({
  head: () => buildToolHead("booking-com-qr-generator"),
  component: BookingComQrGeneratorPage,
});

function BookingComQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "booking-com-qr-generator",
        title: "Booking.com QR Code Generator",
        subtitle:
          "Create a QR code for your Booking.com property page for welcome cards, partner boards and local guides.",
        frameText: "SCAN TO BOOK",
        inputLabel: "Booking.com property link",
        placeholder: "https://www.booking.com/hotel/in/your-hotel.html",
        hint: "Paste the full property link. Short share links are rejected because they can expire.",
        invalidMessage: "Paste your Booking.com property link and your QR code will appear here.",
        copyNoun: "Booking.com link",
        fileNamePrefix: "qrslice-booking-com-qr",
        conversionContext: "Booking.com property",
        faq: {
          q: "Will this bypass Booking.com fees?",
          a: "No. The QR simply opens your existing property page; bookings and fees stay exactly as Booking.com sets them. QRslice is not affiliated with Booking.com.",
        },
        parse: (raw) => parseBookingCom(raw),
      }}
    />
  );
}
