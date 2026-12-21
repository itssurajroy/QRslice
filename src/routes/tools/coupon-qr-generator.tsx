import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { HostedQrToolPage } from "@/components/tools/HostedQrToolPage";

export const Route = createFileRoute("/tools/coupon-qr-generator")({
  head: () => buildToolHead("coupon-qr-generator"),
  component: CouponQrGeneratorPage,
});

function CouponQrGeneratorPage() {
  return (
    <HostedQrToolPage
      config={{
        slug: "coupon-qr-generator",
        title: "Coupon / Offers QR Code Generator",
        subtitle:
          "A hosted offers page with coupon codes, validity and terms behind one QR you can edit anytime.",
        hostedTypeLabel: "Offers",
        whatYouGet: [
          "An offers page on your QRslice link with one card per deal",
          "Coupon code, validity date and terms shown per offer",
          "Edit or end offers anytime; the printed QR never changes",
          "QR download as PNG, SVG or PDF from your dashboard",
        ],
        honestyNote:
          "QRslice shows your offers; redeeming a code at your counter or checkout is still your process. Nothing here creates a discount in any external store.",
        conversionContext: "hosted offers page",
      }}
    />
  );
}
