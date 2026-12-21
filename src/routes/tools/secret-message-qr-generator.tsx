import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseSecretMessage } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/secret-message-qr-generator")({
  head: () => buildToolHead("secret-message-qr-generator"),
  component: SecretMessageQrGeneratorPage,
});

function SecretMessageQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "secret-message-qr-generator",
        title: "Secret Message QR Code Generator",
        subtitle:
          "Create a QR code that reveals a hidden message when scanned. Write the note, pick an occasion preset if you like, and print it inside cards, on gifts or along a treasure hunt.",
        frameText: "SCAN FOR A SURPRISE",
        inputLabel: "Your hidden message",
        placeholder: "Happy birthday! Your gift is hidden where we first met...",
        hint: "Up to 500 characters. Shorter messages make simpler codes that scan from further away.",
        invalidMessage: "Write your hidden message and your QR code will appear here.",
        copyNoun: "message",
        fileNamePrefix: "qrslice-secret-message-qr",
        conversionContext: "secret message",
        faq: {
          q: "Is the message really secret?",
          a: "Anyone who scans the code can read it - the secrecy is the fun of hiding it in a card or hunt, not encryption. Never encode passwords, OTPs or private details in a printed QR.",
        },
        presets: [
          {
            label: "Birthday",
            value: "Happy birthday! Scan complete - now check behind the sofa for your gift.",
          },
          {
            label: "Thank you",
            value: "Thank you for everything. This little code carries a big hug.",
          },
          {
            label: "Treasure hunt",
            value: "Clue unlocked! The next hint is where the morning chai is made.",
          },
          { label: "Love note", value: "You found it. Every day with you is my favourite day." },
        ],
        multilineInput: true,
        parse: (raw) => parseSecretMessage(raw),
      }}
    />
  );
}
