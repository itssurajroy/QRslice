import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseSoundCloud } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/soundcloud-qr-generator")({
  head: () => buildToolHead("soundcloud-qr-generator"),
  component: SoundcloudQrGeneratorPage,
});

function SoundcloudQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "soundcloud-qr-generator",
        title: "SoundCloud QR Code Generator",
        subtitle:
          "Create a QR code for your SoundCloud profile or a specific track or mix. Ideal for gig posters, DJ cards, studio walls and merch.",
        frameText: "SCAN TO LISTEN",
        inputLabel: "SoundCloud username or track link",
        placeholder: "yourname or soundcloud.com/yourname/track",
        hint: "Just the username, or paste a profile or track link.",
        invalidMessage: "Enter your SoundCloud username and your QR code will appear here.",
        copyNoun: "SoundCloud link",
        fileNamePrefix: "qrslice-soundcloud-qr",
        conversionContext: "SoundCloud track",
        faq: {
          q: "Do listeners need an account to hear the track?",
          a: "Public tracks play in the browser without an account, which makes this a good code for posters. Private or follower-only tracks still respect your SoundCloud settings. QRslice is not affiliated with SoundCloud.",
        },
        parse: (raw) => parseSoundCloud(raw),
      }}
    />
  );
}
