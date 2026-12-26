import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import {
  readAnalyticsConsent,
  writeAnalyticsConsent,
  type AnalyticsConsentState,
} from "@/lib/analytics-consent";

/**
 * Privacy-first analytics consent banner.
 * No tracking runs before explicit opt-in. Choice persists in localStorage.
 */
export function ConsentBanner() {
  const [consent, setConsent] = useState<AnalyticsConsentState>("granted");

  useEffect(() => {
    setConsent(readAnalyticsConsent());
  }, []);

  if (consent !== "unset") return null;

  const choose = (choice: "granted" | "denied") => {
    writeAnalyticsConsent(choice);
    setConsent(choice);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("qrslice:analytics-consent", { detail: choice }));
    }
  };

  return (
    <aside
      aria-label="Analytics consent"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-2xl border-2 border-[#17142B] bg-white p-4 text-[#17142B] shadow-[4px_4px_0_#17142B]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5738F5]" aria-hidden="true" />
          <p>
            We use optional aggregate analytics only if you accept. No raw IP storage, precise
            location, or fingerprinting. See our{" "}
            <Link to="/privacy" className="font-bold text-[#5738F5] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="min-h-[44px] rounded-xl border border-border bg-white px-4 text-xs font-bold text-[#17142B] hover:bg-muted transition"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="min-h-[44px] rounded-xl bg-[#5738F5] px-4 text-xs font-bold text-white hover:opacity-95 transition"
          >
            Accept
          </button>
        </div>
      </div>
    </aside>
  );
}
