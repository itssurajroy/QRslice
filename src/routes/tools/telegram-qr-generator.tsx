import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseTelegram } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/telegram-qr-generator")({
  head: () => buildToolHead("telegram-qr-generator"),
  component: TelegramQrGeneratorPage,
});

function TelegramQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "telegram-qr-generator",
        title: "Telegram QR Code Generator",
        subtitle:
          "Create a QR code that opens your Telegram username, channel or public group. Print it on posters, packaging and shop boards so people join without searching.",
        frameText: "SCAN TO JOIN",
        inputLabel: "Telegram username or channel",
        placeholder: "@yourbrand or t.me/yourbrand",
        hint: "Your public @username or channel name. Private invite links are rejected because they break when reset.",
        invalidMessage: "Enter your Telegram username and your QR code will appear here.",
        copyNoun: "Telegram link",
        fileNamePrefix: "qrslice-telegram-qr",
        conversionContext: "Telegram channel",
        faq: {
          q: "Why does the tool reject + invite links?",
          a: "Private invite links (t.me/+...) stop working the moment an admin resets them, which would kill every printed code. A public @username or channel name never expires, so the tool insists on that. QRslice is not affiliated with Telegram.",
        },
        parse: (raw) => parseTelegram(raw),
      }}
    />
  );
}
