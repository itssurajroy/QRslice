import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseYouTube } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/youtube-qr-generator")({
  head: () => buildToolHead("youtube-qr-generator"),
  component: YoutubeQrGeneratorPage,
});

function YoutubeQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "youtube-qr-generator",
        title: "YouTube QR Code Generator",
        subtitle:
          "Create a QR code for your YouTube channel, a video, a Short or a playlist. Paste any YouTube link or just your @handle and print it on packaging, posters and video outros.",
        frameText: "SCAN TO SUBSCRIBE",
        inputLabel: "Channel handle or YouTube link",
        placeholder: "@yourchannel or youtube.com/watch?v=...",
        hint: "Just the @handle works, or paste a channel, video, Shorts or playlist link.",
        invalidMessage:
          "Enter your channel handle or paste a YouTube link and your QR code will appear here.",
        copyNoun: "YouTube link",
        fileNamePrefix: "qrslice-youtube-qr",
        conversionContext: "YouTube channel",
        faq: {
          q: "Does scanning subscribe the viewer automatically?",
          a: "No. The QR opens your channel or video page and the viewer chooses whether to subscribe. QRslice is not affiliated with YouTube or Google and cannot add subscribers or views.",
        },
        parse: (raw) => parseYouTube(raw),
      }}
    />
  );
}
