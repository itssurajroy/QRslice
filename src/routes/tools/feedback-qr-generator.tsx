import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { HostedQrToolPage } from "@/components/tools/HostedQrToolPage";

export const Route = createFileRoute("/tools/feedback-qr-generator")({
  head: () => buildToolHead("feedback-qr-generator"),
  component: FeedbackQrGeneratorPage,
});

function FeedbackQrGeneratorPage() {
  return (
    <HostedQrToolPage
      config={{
        slug: "feedback-qr-generator",
        title: "Feedback QR Code Generator",
        subtitle:
          "A hosted feedback and message form behind one QR for bills, table tents and packaging.",
        hostedTypeLabel: "Feedback",
        whatYouGet: [
          "A feedback form on your QRslice link with rating and message",
          "Optional phone or email capture when you want follow-ups",
          "Responses collected in your dashboard, not scattered in chats",
          "QR download as PNG, SVG or PDF from your dashboard",
        ],
        honestyNote:
          "This collects private feedback for you. For public ratings, pair it with the Google Review QR tool so happy customers can also post publicly.",
        conversionContext: "hosted feedback page",
      }}
    />
  );
}
