export type Plan = "free" | "pro" | "business";
export type BillingCycle = "monthly" | "annual";
export type SubscriptionPlan = "pro" | "business";

export interface PlanPricing {
  monthlyAmount: number;
  annualAmount: number;
  currency: string;
}

export const PLAN_PRICING: Record<SubscriptionPlan, PlanPricing> = {
  pro: {
    monthlyAmount: 149,
    annualAmount: 1430,
    currency: "INR",
  },
  business: {
    monthlyAmount: 299,
    annualAmount: 2870,
    currency: "INR",
  },
};

export function getPlanPrice(plan: Plan | string, cycle: BillingCycle = "monthly"): number {
  if (plan === "free") return 0;
  if (plan === "pro") return cycle === "annual" ? 1430 : 149;
  if (plan === "business") return cycle === "annual" ? 2870 : 299;
  throw new Error(`Invalid plan: ${plan}`);
}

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
export const isBusiness = (p: string | null | undefined) => p === "business";

export const PRO_BLOCK_TYPES = ["product", "email", "price_list", "custom_html", "audio"] as const;

export const BUSINESS_BLOCK_TYPES = ["countdown"] as const;

export function canUseEmailCapture(plan: string | null | undefined): boolean {
  return isPaid(plan);
}

export function canUseBlockType(plan: string | null | undefined, blockType: string): boolean {
  if ((BUSINESS_BLOCK_TYPES as readonly string[]).includes(blockType)) {
    return isBusiness(plan);
  }
  if ((PRO_BLOCK_TYPES as readonly string[]).includes(blockType)) {
    return isPaid(plan);
  }
  return true;
}

export const BILLING_SOON = "Upgrade to Pro for digital store, analytics & custom themes";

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
      "All themes + custom background color",
      "Full analytics with charts & CSV export",
      "Email lead capture block & CSV export",
      "Creator store with 0% platform fee",
      "Media kit generator & brand rates",
      "Remove QRslice branding",
      "High-res QR export & custom QR colors",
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
