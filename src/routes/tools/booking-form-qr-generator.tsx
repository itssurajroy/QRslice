import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { HostedQrToolPage } from "@/components/tools/HostedQrToolPage";

export const Route = createFileRoute("/tools/booking-form-qr-generator")({
  head: () => buildToolHead("booking-form-qr-generator"),
  component: BookingFormQrGeneratorPage,
});

function BookingFormQrGeneratorPage() {
  return (
    <HostedQrToolPage
      config={{
        slug: "booking-form-qr-generator",
        title: "Booking Form QR Code Generator",
        subtitle:
          "A hosted booking-request form behind one QR for salons, clinics, studios and consultants.",
        hostedTypeLabel: "Booking",
        whatYouGet: [
          "A booking-request page on your QRslice link",
          "Your service list with durations, editable anytime",
          "Requests collected in your dashboard for you to confirm",
          "QR download as PNG, SVG or PDF from your dashboard",
        ],
        honestyNote:
          "This is a request form, not instant confirmed booking: you confirm each request yourself, so no customer is promised a slot you cannot honour.",
        conversionContext: "hosted booking page",
      }}
    />
  );
}
