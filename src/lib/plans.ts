import { FREE_THEMES, THEME_DEFS } from "./themes";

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

// Derived from the single theme registry in ./themes (18 themes:
// 12 Free / 6 Pro) so plan gating can never drift from the gallery.
// themes.ts imports nothing, so this creates no circular dependency.
export const THEMES: { id: string; name: string; pro: boolean }[] = THEME_DEFS.map(
  ({ id, name, pro }) => ({ id, name, pro }),
);

// Single source of truth for plan display names. Plans are only
// Free / Pro / Business; unknown or legacy ids fall back to Free so a
// raw database value is never shown to the user.
export const PLAN_DISPLAY_NAMES: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
  business: "Business",
};

export function planDisplayName(plan: string | null | undefined): string {
  return PLAN_DISPLAY_NAMES[plan as Plan] ?? "Free";
}

export const isPaid = (p: string | null | undefined) => p === "pro" || p === "business";

/**
 * Dynamic QR quota per plan (claimed printed codes and /r dynamic
 * codes share these ceilings): Free 1, Pro 10, Business 50. Unknown
 * plan values fall back to the Free ceiling, never unlimited.
 */
export function dynamicQrLimit(plan: string | null | undefined): number {
  if (plan === "business") return 50;
  if (isPaid(plan)) return 10;
  return 1;
}
export const isBusiness = (p: string | null | undefined) => p === "business";

// Store/ecommerce is not part of the launch product (future rebuild);
// legacy product blocks are hidden, never plan-gated or upsold.
export const PRO_BLOCK_TYPES = ["email", "price_list", "custom_html", "audio"] as const;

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

export const BILLING_SOON = "Upgrade to Pro for full analytics, media kit & custom themes";

export const CANONICAL_FEE_NOTE =
  "0% platform fee on UPI tips on every plan — tips go straight to your UPI ID. Monthly or annual subscription billing, pay by UPI.";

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
      `${FREE_THEMES.length} classic themes`,
      "Basic view & click counts",
      "UPI payment block + WhatsApp button",
      "Standard 512px page QR + PNG download",
      "Hosted menu, services, pay & more pages (1 per type, 30 items)",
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
      `All ${THEME_DEFS.length} themes + custom background color`,
      "Full analytics with charts & CSV export",
      "Email lead capture block & CSV export",
      "Media kit generator & brand rates",
      "Remove QRslice branding",
      "High-res QR export & custom QR colors",
      "Unlimited hosted pages & items, 300 DPI standee exports",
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
      "Email support",
      "Countdown timer block",
      "Dynamic short links & redirect rules",
    ],
  },
];
