import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseTwitch } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/twitch-qr-generator")({
  head: () => buildToolHead("twitch-qr-generator"),
  component: TwitchQrGeneratorPage,
});

function TwitchQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "twitch-qr-generator",
        title: "Twitch QR Code Generator",
        subtitle:
          "Create a QR code that opens your Twitch channel. Add it to stream overlays, posters, merch and event banners so people find your live channel in one scan.",
        frameText: "SCAN TO WATCH LIVE",
        inputLabel: "Twitch channel name",
        placeholder: "yourchannel",
        hint: "Just the channel name, or paste the twitch.tv link.",
        invalidMessage: "Enter your Twitch channel name and your QR code will appear here.",
        copyNoun: "Twitch link",
        fileNamePrefix: "qrslice-twitch-qr",
        conversionContext: "Twitch channel",
        faq: {
          q: "What do visitors see when I am offline?",
          a: "Your channel page with past broadcasts and schedule, plus the follow button - so the code still converts between streams. QRslice is not affiliated with Twitch or Amazon.",
        },
        parse: (raw) => parseTwitch(raw),
      }}
    />
  );
}
