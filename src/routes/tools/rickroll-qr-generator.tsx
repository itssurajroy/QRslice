import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseRickroll } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/rickroll-qr-generator")({
  head: () => buildToolHead("rickroll-qr-generator"),
  component: RickrollQrGeneratorPage,
});

function RickrollQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "rickroll-qr-generator",
        title: "Rickroll QR Code Generator",
        subtitle:
          "Create a QR code for the classic Rick Astley video, honestly labelled. The surprise is the joke, not a disguised destination.",
        frameText: "SCAN ME",
        inputLabel: "YouTube watch link",
        placeholder: "Tap the preset, or paste a watch link",
        hint: "Yes, it opens that video. You can also paste any other YouTube watch link.",
        invalidMessage: "Tap the preset and your QR code will appear here.",
        copyNoun: "video link",
        fileNamePrefix: "qrslice-rickroll-qr",
        conversionContext: "Rickroll",
        faq: {
          q: "Is this a trick link?",
          a: "No disguise here: the page and the preview say plainly that the scan opens the classic Rick Astley video, or whichever watch link you pasted. Print it where the joke is welcome.",
        },
        presets: [
          { label: "Load the classic video", value: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
        ],
        parse: (raw) => parseRickroll(raw),
      }}
    />
  );
}
