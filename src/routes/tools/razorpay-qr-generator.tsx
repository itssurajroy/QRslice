import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseRazorpayLink } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/razorpay-qr-generator")({
  head: () => buildToolHead("razorpay-qr-generator"),
  component: RazorpayQrGeneratorPage,
});

function RazorpayQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "razorpay-qr-generator",
        title: "Razorpay Payment Link QR Code Generator",
        subtitle:
          "Create a QR code from your Razorpay Payment Link (rzp.io/l/...). Customers scan and pay by UPI, card, netbanking or wallet on Razorpay's hosted page.",
        frameText: "SCAN TO PAY",
        inputLabel: "Razorpay Payment Link",
        placeholder: "rzp.io/l/yourlink",
        hint: "Create the link in Razorpay Dashboard under Payment Links, then paste it here.",
        invalidMessage: "Paste your Razorpay Payment Link and your QR code will appear here.",
        copyNoun: "Payment link",
        fileNamePrefix: "qrslice-razorpay-qr",
        conversionContext: "Razorpay payments",
        faq: {
          q: "UPI QR or Razorpay link QR - which do I need?",
          a: "A UPI QR is free and instant for bank-to-bank payments. A Razorpay link adds cards, netbanking, wallets and EMI through a hosted checkout, with Razorpay's fees and settlement. Print UPI for counters, Razorpay for higher-value or card-preferring customers. QRslice is not affiliated with Razorpay.",
        },
        parse: (raw) => parseRazorpayLink(raw),
      }}
    />
  );
}
