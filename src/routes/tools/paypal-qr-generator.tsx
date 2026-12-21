import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parsePayPal } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/paypal-qr-generator")({
  head: () => buildToolHead("paypal-qr-generator"),
  component: PaypalQrGeneratorPage,
});

function PaypalQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "paypal-qr-generator",
        title: "PayPal QR Code Generator",
        subtitle:
          "Create a QR code for your PayPal.Me link. Enter your username, optionally fix the amount, and print it on invoices, packaging and market stalls.",
        frameText: "SCAN TO PAY",
        inputLabel: "PayPal.Me username",
        placeholder: "yourbrand",
        hint: "Just the username after paypal.me/. Letters and numbers only.",
        invalidMessage: "Enter your PayPal.Me username and your QR code will appear here.",
        copyNoun: "PayPal.Me link",
        fileNamePrefix: "qrslice-paypal-qr",
        conversionContext: "PayPal payments",
        faq: {
          q: "How is this different from the UPI QR tool?",
          a: "UPI is for Indian bank-to-bank payments through apps like Google Pay and PhonePe. PayPal.Me suits international customers and freelancers billing abroad. Many sellers print both. QRslice is not affiliated with PayPal.",
        },
        secondary: {
          label: "Fixed amount (optional)",
          placeholder: "499",
          hint: "Leave empty to let the payer enter the amount. Currency follows your PayPal.Me settings.",
          inputMode: "decimal",
        },
        parse: (raw, secondary) => parsePayPal(raw, secondary),
      }}
    />
  );
}
