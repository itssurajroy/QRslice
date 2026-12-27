import { describe, expect, it } from "vitest";
import {
  CURRENCY_STORAGE_KEY,
  INR_PRICING,
  USD_PRICING,
  detectCurrencyFromCountry,
  formatPlanAmount,
  isIndianTimezoneOrLocale,
  loadCurrencyOverride,
  saveCurrencyOverride,
} from "@/lib/geo-pricing";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("Automatic geo pricing (INR / USD)", () => {
  it("maps IN to INR and non-IN countries to USD", () => {
    expect(detectCurrencyFromCountry("IN")).toBe("INR");
    expect(detectCurrencyFromCountry("in")).toBe("INR");
    expect(detectCurrencyFromCountry("US")).toBe("USD");
    expect(detectCurrencyFromCountry("GB")).toBe("USD");
    expect(detectCurrencyFromCountry("DE")).toBe("USD");
    expect(detectCurrencyFromCountry(null)).toBe("INR");
  });

  it("detects India via timezone or locale fallback", () => {
    expect(isIndianTimezoneOrLocale("Asia/Kolkata", "en-US")).toBe(true);
    expect(isIndianTimezoneOrLocale("Asia/Calcutta", "en-GB")).toBe(true);
    expect(isIndianTimezoneOrLocale("America/New_York", "en-IN")).toBe(true);
    expect(isIndianTimezoneOrLocale("America/New_York", "en-US")).toBe(false);
    expect(isIndianTimezoneOrLocale("Europe/London", "en-GB")).toBe(false);
  });

  it("keeps locked INR and USD amounts with ~20% annual discount", () => {
    expect(INR_PRICING.free).toEqual({ monthly: 0, annual: 0 });
    expect(INR_PRICING.pro).toEqual({ monthly: 149, annual: 1430 });
    expect(INR_PRICING.business).toEqual({ monthly: 299, annual: 2870 });

    expect(USD_PRICING.free).toEqual({ monthly: 0, annual: 0 });
    expect(USD_PRICING.pro).toEqual({ monthly: 7, annual: 67 });
    expect(USD_PRICING.business).toEqual({ monthly: 15, annual: 144 });

    expect(Math.round(USD_PRICING.pro.monthly * 12 * 0.8)).toBe(USD_PRICING.pro.annual);
    expect(Math.round(USD_PRICING.business.monthly * 12 * 0.8)).toBe(USD_PRICING.business.annual);
  });

  it("formats monthly and annual amounts cleanly", () => {
    expect(formatPlanAmount("free", "INR", "monthly")).toBe("₹0");
    expect(formatPlanAmount("pro", "INR", "monthly")).toBe("₹149");
    expect(formatPlanAmount("business", "INR", "annual")).toBe("₹2,870");
    expect(formatPlanAmount("free", "USD", "monthly")).toBe("$0");
    expect(formatPlanAmount("pro", "USD", "monthly")).toBe("$7");
    expect(formatPlanAmount("pro", "USD", "annual")).toBe("$67");
    expect(formatPlanAmount("business", "USD", "monthly")).toBe("$15");
    expect(formatPlanAmount("business", "USD", "annual")).toBe("$144");
  });

  it("persists manual INR/USD override in storage", () => {
    const storage = createMemoryStorage();
    expect(loadCurrencyOverride(storage)).toBeNull();
    saveCurrencyOverride("USD", storage);
    expect(storage.getItem(CURRENCY_STORAGE_KEY)).toBe("USD");
    expect(loadCurrencyOverride(storage)).toBe("USD");
    saveCurrencyOverride("INR", storage);
    expect(loadCurrencyOverride(storage)).toBe("INR");
  });
});
