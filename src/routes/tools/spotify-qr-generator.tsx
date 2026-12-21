import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseSpotify } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/spotify-qr-generator")({
  head: () => buildToolHead("spotify-qr-generator"),
  component: SpotifyQrGeneratorPage,
});

function SpotifyQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "spotify-qr-generator",
        title: "Spotify QR Code Generator",
        subtitle:
          "Create a QR code for a Spotify track, album, playlist, artist page or podcast. Paste the share link or spotify: URI and print it on posters, merch and packaging.",
        frameText: "SCAN TO LISTEN",
        inputLabel: "Spotify link or URI",
        placeholder: "open.spotify.com/track/... or spotify:track:...",
        hint: "Copy the link from Spotify's Share menu. Tracking parameters are stripped automatically.",
        invalidMessage: "Paste a Spotify link and your QR code will appear here.",
        copyNoun: "Spotify link",
        fileNamePrefix: "qrslice-spotify-qr",
        conversionContext: "Spotify release",
        faq: {
          q: "Does the listener need a Spotify account?",
          a: "The link opens in the Spotify app or web player; free accounts can listen with ads, and previews play without an account on the web. QRslice is not affiliated with Spotify.",
        },
        parse: (raw) => parseSpotify(raw),
      }}
    />
  );
}
