import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseDiscord } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/discord-qr-generator")({
  head: () => buildToolHead("discord-qr-generator"),
  component: DiscordQrGeneratorPage,
});

function DiscordQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "discord-qr-generator",
        title: "Discord QR Code Generator",
        subtitle:
          "Create a QR code from your Discord server invite link. Add it to posters, stream overlays, packaging and event banners so joining takes one scan.",
        frameText: "SCAN TO JOIN",
        inputLabel: "Discord invite link or code",
        placeholder: "discord.gg/yourserver",
        hint: "Paste the invite link or just the code after discord.gg/. Set the invite to never expire in Discord first.",
        invalidMessage: "Paste your Discord invite link and your QR code will appear here.",
        copyNoun: "Discord invite link",
        fileNamePrefix: "qrslice-discord-qr",
        conversionContext: "Discord server",
        faq: {
          q: "How do I stop the invite from expiring?",
          a: "In Discord, open Server Settings, then Invites, and set your invite link to never expire with unlimited uses before printing. An expiring invite would strand every printed code. QRslice is not affiliated with Discord.",
        },
        parse: (raw) => parseDiscord(raw),
      }}
    />
  );
}
