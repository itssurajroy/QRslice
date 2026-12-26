import { describe, it, expect } from "vitest";
import {
  isAnalyticsAllowed,
  readAnalyticsConsent,
  writeAnalyticsConsent,
  ANALYTICS_CONSENT_KEY,
} from "@/lib/analytics-consent";

describe("analytics-consent", () => {
  it("defaults to unset and blocks analytics until explicitly granted", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    expect(readAnalyticsConsent(storage)).toBe("unset");
    expect(isAnalyticsAllowed("unset")).toBe(false);
    expect(isAnalyticsAllowed("denied")).toBe(false);
    expect(isAnalyticsAllowed("granted")).toBe(true);

    writeAnalyticsConsent("granted", storage);
    expect(map.get(ANALYTICS_CONSENT_KEY)).toBe("granted");
    expect(readAnalyticsConsent(storage)).toBe("granted");
  });
});
