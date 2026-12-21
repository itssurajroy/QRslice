import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseCryptoWallet } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/crypto-wallet-qr-generator")({
  head: () => buildToolHead("crypto-wallet-qr-generator"),
  component: CryptoWalletQrGeneratorPage,
});

function CryptoWalletQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "crypto-wallet-qr-generator",
        title: "Crypto Wallet QR Code Generator",
        subtitle:
          "Create a payment QR for your Bitcoin or Ethereum wallet address, with an optional amount. The network is detected from the address and encoded as a standard payment URI.",
        frameText: "SCAN TO PAY",
        inputLabel: "Wallet address (BTC or ETH)",
        placeholder: "bc1q... or 0x...",
        hint: "Paste the receiving address exactly. Double-check every character before printing.",
        invalidMessage: "Paste your wallet address and your QR code will appear here.",
        copyNoun: "payment URI",
        fileNamePrefix: "qrslice-crypto-wallet-qr",
        conversionContext: "crypto payments",
        faq: {
          q: "What if someone sends the wrong coin to this address?",
          a: "The QR encodes the network with the address, so compatible wallets pre-select the right coin. Still, test with a tiny amount first and never print an address you do not control. Crypto payments are irreversible; QRslice never holds your keys or funds.",
        },
        secondary: {
          label: "Amount in BTC or ETH (optional)",
          placeholder: "0.01",
          hint: "Leave empty to let the sender enter the amount.",
          inputMode: "decimal",
        },
        parse: (raw, secondary) => parseCryptoWallet(raw, secondary),
      }}
    />
  );
}
