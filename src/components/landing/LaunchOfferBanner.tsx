import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, X } from "lucide-react";

const STORAGE_KEY = "qrslice_launch_banner_dismissed_v1";

/**
 * Honest, dismissible launch offer banner for public marketing pages.
 * Contains verified pricing only — no countdowns, fake scarcity, or discounts.
 */
export function LaunchOfferBanner() {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage access errors in private browsing modes.
    }
  }, []);

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  return (
    <aside
      aria-label="Launch offer"
      className="relative z-40 w-full border-b-2 border-[#17142B] bg-[#5738F5] text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <p className="min-w-0 flex-1 text-xs font-semibold leading-snug sm:text-sm">
          <span className="font-extrabold">Launch offer</span> — Start free ₹0. Pro ₹149/month,
          Business ₹299/month. Claim your username before someone else does.
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/sign-up"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#17142B] bg-white px-3.5 text-xs font-extrabold text-[#17142B] shadow-[2px_2px_0_#17142B] transition hover:bg-[#F5F3FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#5738F5]"
          >
            Claim your username
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/pricing"
            className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 text-xs font-bold text-white/95 underline underline-offset-4 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            See pricing
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss launch offer banner"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
