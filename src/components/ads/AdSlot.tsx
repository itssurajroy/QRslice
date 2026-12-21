import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { myProfileQuery } from "@/lib/dashboard";
import {
  CONSENT_CHANGED_EVENT,
  readConsent,
  type AdPlacement,
  type PlanId,
} from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site/useSiteSettings";

/**
 * AdSlot — settings-driven ad placement, managed from
 * Admin > Integrations & Site (no code change to turn ads on or off).
 *
 * Renders nothing unless ALL of these hold:
 * - an AdSense publisher ID is set in admin (empty = ads off everywhere)
 * - the feature toggle and this placement are enabled in admin
 * - the visitor granted marketing cookie consent
 * - the signed-in viewer's plan is allowed ads (Free yes, Pro/Business
 *   no by default; anonymous visitors count as Free)
 * Never place on sign-in, dashboard, admin, checkout, QR download flows,
 * or public creator profile pages.
 */
export type { AdPlacement };

/**
 * @deprecated Ads are now controlled from Admin > Integrations & Site
 * (publisher ID + placement toggles). Kept only so older imports compile;
 * it no longer gates rendering.
 */
export const ADS_ENABLED = false;

type AdSlotFormat = "responsive" | "rectangle" | "leaderboard";

const FORMAT_MIN_HEIGHT: Record<AdSlotFormat, string> = {
  responsive: "min-h-[250px]",
  rectangle: "min-h-[250px]",
  leaderboard: "min-h-[90px]",
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({
  placement = "tool-page",
  slotId,
  format = "responsive",
  className = "",
}: {
  placement?: AdPlacement;
  /** Overrides the per-placement slot ID from admin settings. */
  slotId?: string;
  format?: AdSlotFormat;
  className?: string;
}) {
  const settings = useSiteSettings();
  const profileQuery = useQuery({ ...myProfileQuery, retry: false });
  const [marketingConsent, setMarketingConsent] = useState(() => readConsent().marketing);
  const pushedRef = useRef(false);

  useEffect(() => {
    const refresh = () => setMarketingConsent(readConsent().marketing);
    window.addEventListener(CONSENT_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, refresh);
  }, []);

  const { integrations, plans } = settings;
  const plan = ((profileQuery.data?.plan as PlanId | undefined) ?? "free") as PlanId;
  const resolvedSlotId = slotId ?? integrations.ads.slotIds[placement];
  const enabled =
    Boolean(integrations.adsensePublisherId) &&
    plans.features.adsEnabled &&
    integrations.ads.placements[placement] &&
    integrations.ads.showForPlans[plan] &&
    marketingConsent;

  useEffect(() => {
    if (!enabled || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // AdSense loader may still be in flight; the unit stays blank
      // rather than throwing into the page.
    }
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-label="Advertisement"
      className={`mx-auto w-full max-w-[1400px] px-6 py-6 lg:px-10 ${className}`}
    >
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        Advertisement
      </p>
      <ins
        className={`adsbygoogle block ${FORMAT_MIN_HEIGHT[format]}`}
        style={{ display: "block" }}
        data-ad-client={integrations.adsensePublisherId}
        {...(resolvedSlotId ? { "data-ad-slot": resolvedSlotId } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
