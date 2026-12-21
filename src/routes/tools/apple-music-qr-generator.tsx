import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAppleMusic } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/apple-music-qr-generator")({
  head: () => buildToolHead("apple-music-qr-generator"),
  component: AppleMusicQrGeneratorPage,
});

function AppleMusicQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "apple-music-qr-generator",
        title: "Apple Music QR Code Generator",
        subtitle:
          "Create a QR code for an Apple Music song, album, playlist or artist page. Paste the share link and print it alongside your other streaming codes.",
        frameText: "SCAN TO LISTEN",
        inputLabel: "Apple Music link",
        placeholder: "music.apple.com/in/album/...",
        hint: "Copy the link from Apple Music's Share menu, including the ID at the end.",
        invalidMessage: "Paste an Apple Music link and your QR code will appear here.",
        copyNoun: "Apple Music link",
        fileNamePrefix: "qrslice-apple-music-qr",
        conversionContext: "Apple Music release",
        faq: {
          q: "What happens on Android phones?",
          a: "The link opens Apple Music on the web or prompts to install the app. For mixed audiences, print this next to a Spotify code, or use one QRslice page link listing every platform. QRslice is not affiliated with Apple.",
        },
        parse: (raw) => parseAppleMusic(raw),
      }}
    />
  );
}
