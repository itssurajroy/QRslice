export type Plan = "free" | "pro" | "business";

export const THEMES: { id: string; name: string; pro: boolean }[] = [
  { id: "violet-ink", name: "Violet Ink", pro: false },
  { id: "violet", name: "Violet", pro: false },
  { id: "lavender", name: "Lavender", pro: false },
  { id: "midnight", name: "Midnight", pro: true },
  { id: "mint", name: "Mint", pro: true },
  { id: "sunset", name: "Sunset", pro: true },
  { id: "mono", name: "Mono", pro: true },
];

export const isPaid = (p: string | null | undefined) => p === "pro" || p === "business";
export const BILLING_SOON = "Pro — billing opens soon";

export const CANONICAL_FEE_NOTE =
  "0% platform fees on every plan. Only your payment gateway's ~2% applies. Monthly billing, pay by UPI, GST invoice included.";

export const PLANS = [
  {
    id: "free" as Plan,
    badgeTitle: "FREE",
    name: "Free",
    subtitle: "Permanently free",
    price: "₹0",
    monthlyPrice: 0,
    annualPrice: 0,
    annualFormatted: "Free forever",
    features: [
      "1 public creator page",
      "Up to 100 links",
      "3 classic themes",
      "Basic view & click counts",
      "UPI payment block + WhatsApp button",
      "Standard 512px page QR + PNG download",
    ],
  },
  {
    id: "pro" as Plan,
    badgeTitle: "PRO",
    name: "Pro",
    subtitle: "Everything in Free, plus:",
    price: "₹149/mo",
    monthlyPrice: 149,
    annualPrice: 1430,
    annualFormatted: "₹1,430/yr (Save 20%)",
    popular: true,
    features: [
      "All themes + custom background colour",
      "Full analytics with charts & CSV export",
      "Lead capture & CSV export",
      "Creator store with 0% platform fee",
      "Media kit generator & brand rates",
      "Remove QRslice branding",
      "High-res QR export & custom QR colours",
    ],
  },
  {
    id: "business" as Plan,
    badgeTitle: "BUSINESS",
    name: "Business",
    subtitle: "Everything in Pro, plus:",
    price: "₹299/mo",
    monthlyPrice: 299,
    annualPrice: 2870,
    annualFormatted: "₹2,870/yr (Save 20%)",
    popular: false,
    features: [
      "Custom domain support (yourdomain.com)",
      "Up to 3 creator pages",
      "Priority VIP support & onboarding",
      "Advanced scan geolocation telemetry",
      "Dynamic short links & redirect rules",
    ],
  },
];
