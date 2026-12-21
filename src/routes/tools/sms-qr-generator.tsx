import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseSms } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/sms-qr-generator")({
  head: () => buildToolHead("sms-qr-generator"),
  component: SmsQrGeneratorPage,
});

function SmsQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "sms-qr-generator",
        title: "SMS QR Code Generator",
        subtitle:
          "Create a QR code that opens the messaging app with your number and a pre-filled text. Perfect for feedback, RSVPs, bookings and support where WhatsApp is not an option.",
        frameText: "SCAN TO TEXT US",
        inputLabel: "Mobile number (with country code)",
        placeholder: "+91 98765 43210",
        hint: "Include the country code so it works for every visitor.",
        invalidMessage: "Enter the mobile number and your QR code will appear here.",
        copyNoun: "SMS payload",
        fileNamePrefix: "qrslice-sms-qr",
        conversionContext: "SMS feedback",
        faq: {
          q: "Does the message send automatically when scanned?",
          a: "No. Scanning opens the messaging app with the number and text filled in; the visitor reviews and taps send. Standard SMS charges from their carrier may apply.",
        },
        secondary: {
          label: "Pre-filled message (optional)",
          placeholder: "Hi, I want to book a table for 4 tonight.",
          hint: "The visitor can edit before sending. Short messages scan more reliably.",
          multiline: true,
        },
        presets: [
          { label: "Feedback", value: "Hi, here is my feedback: " },
          { label: "RSVP yes", value: "Hi, confirming my attendance. See you there!" },
          { label: "Booking", value: "Hi, I want to make a booking. Please share details." },
        ],
        parse: (raw, secondary) => parseSms(raw, secondary),
      }}
    />
  );
}
