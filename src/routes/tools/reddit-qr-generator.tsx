import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseReddit } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/reddit-qr-generator")({
  head: () => buildToolHead("reddit-qr-generator"),
  component: RedditQrGeneratorPage,
});

function RedditQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "reddit-qr-generator",
        title: "Reddit QR Code Generator",
        subtitle:
          "Create a QR code for a subreddit (r/name) or a Reddit user profile (u/name). Useful on posters, packaging, slides and community meetup banners.",
        frameText: "SCAN TO JOIN",
        inputLabel: "Subreddit or username",
        placeholder: "r/yourcommunity or u/yourname",
        hint: "Write r/community for a subreddit or u/username for a profile, or paste the Reddit link.",
        invalidMessage: "Enter r/community or u/username and your QR code will appear here.",
        copyNoun: "Reddit link",
        fileNamePrefix: "qrslice-reddit-qr",
        conversionContext: "Reddit community",
        faq: {
          q: "Can the QR post or join on someone's behalf?",
          a: "No. It only opens the community or profile page; joining and posting stay in the visitor's hands and need their own Reddit account. QRslice is not affiliated with Reddit.",
        },
        parse: (raw) => parseReddit(raw),
      }}
    />
  );
}
