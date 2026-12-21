import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseNotion } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/notion-qr-generator")({
  head: () => buildToolHead("notion-qr-generator"),
  component: NotionQrGeneratorPage,
});

function NotionQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "notion-qr-generator",
        title: "Notion QR Code Generator",
        subtitle:
          "Create a QR code for a public Notion page - a menu, handbook, price list, portfolio or event guide. Paste the page link and print it anywhere.",
        frameText: "SCAN TO OPEN",
        inputLabel: "Public Notion page link",
        placeholder: "yourworkspace.notion.site/Your-Page-...",
        hint: "Share the page to the web in Notion first, then copy its link.",
        invalidMessage: "Paste your Notion page link and your QR code will appear here.",
        copyNoun: "Notion link",
        fileNamePrefix: "qrslice-notion-qr",
        conversionContext: "Notion page",
        faq: {
          q: "Why does the page ask visitors to log in?",
          a: "The page is not shared to the web yet. In Notion, open Share and turn on Publish or share to web, then copy the public link. The QR carries only the link; access stays under your control. QRslice is not affiliated with Notion Labs.",
        },
        parse: (raw) => parseNotion(raw),
      }}
    />
  );
}
