export type PricingCurrency = "INR" | "USD";
export type BillingInterval = "monthly" | "annual";
export type PricingPlanId = "free" | "pro" | "business";

export const CURRENCY_STORAGE_KEY = "qrslice_currency_override_v1";

export interface PlanAmountPair {
  monthly: number;
  annual: number;
}

export const INR_PRICING: Record<PricingPlanId, PlanAmountPair> = {
  free: { monthly: 0, annual: 0 },
  pro: { monthly: 149, annual: 1430 },
  business: { monthly: 299, annual: 2870 },
};

export const USD_PRICING: Record<PricingPlanId, PlanAmountPair> = {
  free: { monthly: 0, annual: 0 },
  pro: { monthly: 7, annual: 67 },
  business: { monthly: 15, annual: 144 },
};

export function getCurrencyPricing(
  currency: PricingCurrency,
): Record<PricingPlanId, PlanAmountPair> {
  return currency === "USD" ? USD_PRICING : INR_PRICING;
}

export function detectCurrencyFromCountry(countryCode?: string | null): PricingCurrency {
  if (!countryCode) return "INR";
  const normalized = countryCode.trim().toUpperCase();
  if (!normalized) return "INR";
  return normalized === "IN" ? "INR" : "USD";
}

export function isIndianTimezoneOrLocale(
  timeZone?: string | null,
  locale?: string | null,
): boolean {
  const tz = (timeZone ?? "").trim().toLowerCase();
  if (tz === "asia/kolkata" || tz === "asia/calcutta") return true;
  const loc = (locale ?? "").trim().toUpperCase();
  if (loc.endsWith("-IN") || loc === "IN") return true;
  return false;
}

export function loadCurrencyOverride(
  storage?: Pick<Storage, "getItem"> | null,
): PricingCurrency | null {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return null;
    const raw = store.getItem(CURRENCY_STORAGE_KEY);
    if (raw === "INR" || raw === "USD") return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveCurrencyOverride(
  currency: PricingCurrency,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    store?.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    // Ignore storage errors in private browsing mode.
  }
}

export function clearCurrencyOverride(storage?: Pick<Storage, "removeItem"> | null): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    store?.removeItem(CURRENCY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Resolves visitor currency on the client without risking SSR hydration mismatch:
 * 1) Explicit user override in localStorage
 * 2) Browser timezone / locale fallback (India -> INR, outside India -> USD)
 */
export function detectCurrencyClient(): PricingCurrency {
  const override = loadCurrencyOverride();
  if (override) return override;
  if (typeof window === "undefined") return "INR";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const locale = navigator.language || (navigator.languages?.[0] ?? "");
    return isIndianTimezoneOrLocale(tz, locale) ? "INR" : "USD";
  } catch {
    return "INR";
  }
}

export function formatPlanAmount(
  planId: PricingPlanId,
  currency: PricingCurrency,
  interval: BillingInterval,
): string {
  const amount = getCurrencyPricing(currency)[planId][interval];
  if (currency === "USD") {
    return amount === 0 ? "$0" : `$${amount}`;
  }
  return amount === 0 ? "₹0" : `₹${amount.toLocaleString("en-IN")}`;
}
