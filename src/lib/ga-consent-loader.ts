import { isAnalyticsAllowed, readAnalyticsConsent } from "@/lib/analytics-consent";

const GA_SCRIPT_ID = "qrslice-ga-gtag-script";

/**
 * Loads Google Analytics only after explicit opt-in consent.
 * Safe to call multiple times (idempotent).
 */
export function loadGaIfConsented(measurementId: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (!isAnalyticsAllowed(readAnalyticsConsent())) return false;
  if (!measurementId || document.getElementById(GA_SCRIPT_ID)) return false;

  const script = document.createElement("script");
  script.id = GA_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
  return true;
}

export function listenForAnalyticsConsent(measurementId: string): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    loadGaIfConsented(measurementId);
  };
  window.addEventListener("qrslice:analytics-consent", handler);
  return () => {
    window.removeEventListener("qrslice:analytics-consent", handler);
  };
}
