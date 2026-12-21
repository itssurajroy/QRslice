import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAudioLink } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/mp3-audio-qr-generator")({
  head: () => buildToolHead("mp3-audio-qr-generator"),
  component: Mp3AudioQrGeneratorPage,
});

function Mp3AudioQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "mp3-audio-qr-generator",
        title: "MP3 / Audio QR Code Generator",
        subtitle:
          "Create a QR code that opens a direct audio file: a song, audio guide, podcast file or voice note.",
        frameText: "SCAN TO LISTEN",
        inputLabel: "Direct audio file link",
        placeholder: "https://yourhost.com/song.mp3",
        hint: "The link must end in .mp3, .m4a, .wav, .ogg or .flac so scanners play the file itself.",
        invalidMessage: "Paste your audio file link and your QR code will appear here.",
        copyNoun: "audio link",
        fileNamePrefix: "qrslice-audio-qr",
        conversionContext: "audio file",
        faq: {
          q: "Where should the audio file live?",
          a: "Any public https host works: your website, cloud storage with a public link, or a podcast file host. Test the link in a private browser window; if it asks for sign-in, scanners will hit the same wall.",
        },
        parse: (raw) => parseAudioLink(raw),
      }}
    />
  );
}
