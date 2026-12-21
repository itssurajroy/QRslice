import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleDrive } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-drive-qr-generator")({
  head: () => buildToolHead("google-drive-qr-generator"),
  component: GoogleDriveQrGeneratorPage,
});

function GoogleDriveQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-drive-qr-generator",
        title: "Google Drive QR Code Generator",
        subtitle:
          "Create a QR code for a Google Drive file or folder, or a Docs, Sheets or Slides document. Paste the sharing link and print it on handouts, boards and packaging.",
        frameText: "SCAN TO OPEN THE FILE",
        inputLabel: "Drive sharing link",
        placeholder: "drive.google.com/file/d/.../view",
        hint: "Copy the link from Share in Drive, and set access to anyone with the link.",
        invalidMessage: "Paste your Drive sharing link and your QR code will appear here.",
        copyNoun: "Drive link",
        fileNamePrefix: "qrslice-google-drive-qr",
        conversionContext: "Google Drive file",
        faq: {
          q: "Why do people see a request-access screen?",
          a: "The file sharing is still restricted. In Drive, open Share and change access to anyone with the link (viewer is enough for print). The QR only carries the link; permissions stay yours. QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleDrive(raw),
      }}
    />
  );
}
