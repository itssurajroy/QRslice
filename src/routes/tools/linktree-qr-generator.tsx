import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseLinktree } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/linktree-qr-generator")({
  head: () => buildToolHead("linktree-qr-generator"),
  component: LinktreeQrGeneratorPage,
});

function LinktreeQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "linktree-qr-generator",
        title: "Linktree QR Code Generator",
        subtitle:
          "Create a QR code for your existing Linktree page from just the username, for packaging, posters and cards.",
        frameText: "SCAN FOR ALL LINKS",
        inputLabel: "Linktree username",
        placeholder: "@yourbrand or linktr.ee/yourbrand",
        hint: "Just the username is enough. Prefer one page with UPI support? Your QRslice page does that with 0% platform fees.",
        invalidMessage: "Enter your Linktree username and your QR code will appear here.",
        copyNoun: "Linktree link",
        fileNamePrefix: "qrslice-linktree-qr",
        conversionContext: "Linktree page",
        faq: {
          q: "Linktree or a QRslice page?",
          a: "This tool points at your existing Linktree. A QRslice page keeps the same one-link idea and adds direct UPI support with 0% platform fees, hosted menu, offers and feedback pages. QRslice is not affiliated with Linktree.",
        },
        parse: (raw) => parseLinktree(raw),
      }}
    />
  );
}
