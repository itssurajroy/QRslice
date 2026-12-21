import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleMeet } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-meet-qr-generator")({
  head: () => buildToolHead("google-meet-qr-generator"),
  component: GoogleMeetQrGeneratorPage,
});

function GoogleMeetQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-meet-qr-generator",
        title: "Google Meet QR Code Generator",
        subtitle:
          "Create a QR code for your Google Meet meeting. Paste the link or type the meeting code and print it on agendas, classroom boards and office doors.",
        frameText: "SCAN TO JOIN THE MEET",
        inputLabel: "Meet link or meeting code",
        placeholder: "meet.google.com/abc-defg-hij",
        hint: "Paste the full link, or just the abc-defg-hij code.",
        invalidMessage: "Paste your Meet link and your QR code will appear here.",
        copyNoun: "Meet link",
        fileNamePrefix: "qrslice-google-meet-qr",
        conversionContext: "Google Meet meeting",
        faq: {
          q: "Can anyone with the QR join my meeting?",
          a: "They reach the join screen, but your Meet settings still control admission - keep host approval on for public posters. For a recurring class or standup, reuse the same meeting link so printed codes keep working. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleMeet(raw),
      }}
    />
  );
}
