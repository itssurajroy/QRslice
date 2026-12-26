export const ANALYTICS_CONSENT_KEY = "qrslice_analytics_consent_v1";

export type AnalyticsConsentState = "granted" | "denied" | "unset";

export function readAnalyticsConsent(
  storage?: Pick<Storage, "getItem"> | null,
): AnalyticsConsentState {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return "unset";
    const value = store.getItem(ANALYTICS_CONSENT_KEY);
    if (value === "granted" || value === "denied") return value;
    return "unset";
  } catch {
    return "unset";
  }
}

export function writeAnalyticsConsent(
  choice: "granted" | "denied",
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    store?.setItem(ANALYTICS_CONSENT_KEY, choice);
  } catch {
    // Ignore storage quota/privacy-mode errors.
  }
}

export function isAnalyticsAllowed(state: AnalyticsConsentState): boolean {
  return state === "granted";
}
