import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parsePix } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/pix-qr-generator")({
  head: () => buildToolHead("pix-qr-generator"),
  component: PixQrGeneratorPage,
});

function PixQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "pix-qr-generator",
        title: "Pix QR Code Generator",
        subtitle:
          "Create a Pix payment QR in the official BR Code format from your Pix key, with an optional fixed amount in reais.",
        frameText: "SCAN TO PAY WITH PIX",
        inputLabel: "Pix key",
        placeholder: "CPF, CNPJ, email, +55 phone or random key",
        hint: "The payload is generated in your browser with the standard BR Code checksum. Always test with your banking app before printing.",
        invalidMessage: "Enter your Pix key and your QR code will appear here.",
        copyNoun: "Pix payload",
        fileNamePrefix: "qrslice-pix-qr",
        conversionContext: "Pix payments",
        faq: {
          q: "Is this a real Pix code or a link?",
          a: "It is the real BR Code copia-e-cola payload banking apps scan, generated locally with the official field layout and CRC16 checksum. QRslice never sees your key and takes no fee.",
        },
        secondary: {
          label: "Amount in reais (optional)",
          placeholder: "49.90",
          hint: "Leave blank for an open amount the payer types.",
          inputMode: "decimal",
        },
        extraFields: [
          {
            key: "name",
            label: "Receiver name",
            placeholder: "Loja Exemplo",
            hint: "Exactly as your bank shows it, up to 25 characters.",
          },
          {
            key: "city",
            label: "Receiver city",
            placeholder: "Sao Paulo",
            hint: "Up to 15 characters, accents are removed for the payload.",
          },
        ],
        parse: (raw, secondary, extras) => parsePix(raw, secondary, extras),
      }}
    />
  );
}
