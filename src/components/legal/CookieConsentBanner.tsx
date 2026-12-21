import React, { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, ShieldCheck, Settings2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
export { openCookiePreferences } from "./cookie-preferences";

export interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  gpc?: boolean;
  timestamp: string;
}

const STORAGE_KEY = "qrslice_cookie_consent_v1";

function isGpcActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(
      (navigator as any)?.globalPrivacyControl === true ||
      (window as any)?.globalPrivacyControl === true ||
      (navigator as any)?.doNotTrack === "1",
    );
  } catch {
    return false;
  }
}

export function CookieConsentBanner() {
  const gpcSignal = isGpcActive();
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  // Optional categories start off: nothing is pre-ticked.
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [hasGpc] = useState(gpcSignal);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        if (hasGpc) {
          // If GPC signal is active, respect user preference automatically
          savePreferences({
            necessary: true,
            analytics: false,
            marketing: false,
            gpc: true,
          });
          return;
        }
        // Delay slightly for smooth page entrance
        timer = setTimeout(() => {
          try {
            if (!localStorage.getItem(STORAGE_KEY)) {
              setIsOpen(true);
            }
          } catch {
            setIsOpen(true);
          }
        }, 1200);
      }
    } catch {
      // In case localStorage is disabled/restricted
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [hasGpc]);

  // Allow reopening preference modal via custom event
  useEffect(() => {
    const handleOpen = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as CookiePreferences;
          setAnalytics(parsed.analytics ?? false);
          setMarketing(parsed.marketing ?? false);
        } else {
          setAnalytics(false);
          setMarketing(false);
        }
      } catch {
        // ignore
      }
      setShowCustomize(true);
      setIsOpen(true);
    };

    window.addEventListener("open-cookie-settings", handleOpen);
    return () => window.removeEventListener("open-cookie-settings", handleOpen);
  }, [hasGpc]);

  const savePreferences = (prefs: Omit<CookiePreferences, "timestamp">) => {
    const fullPrefs: CookiePreferences = {
      ...prefs,
      timestamp: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fullPrefs));
    } catch {
      // ignore
    }
    // Let SiteRuntime / AdSlot load or withhold vendor scripts immediately.
    window.dispatchEvent(new CustomEvent("qrslice-consent-changed"));
    setIsOpen(false);
    setShowCustomize(false);
  };

  const handleDismiss = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        // If preferences were already saved previously, closing doesn't overwrite them
        setIsOpen(false);
        setShowCustomize(false);
        return;
      }
    } catch {
      // ignore
    }
    handleRejectNonEssential();
  };

  const handleAcceptAll = () => {
    savePreferences({
      necessary: true,
      analytics: true,
      marketing: true,
    });
  };

  const handleRejectNonEssential = () => {
    savePreferences({
      necessary: true,
      analytics: false,
      marketing: false,
    });
  };

  const handleSaveCustom = () => {
    savePreferences({
      necessary: true,
      analytics,
      marketing,
    });
  };

  if (!isOpen) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent banner"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-2xl border border-border/80 bg-card/95 p-5 shadow-2xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Cookie className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Cookie & Privacy Choices</h3>
            <p className="text-xs text-muted-foreground">
              Choose what optional cookies may be used
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition"
          aria-label="Dismiss cookie notice"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {hasGpc && (
        <div className="rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary flex items-center gap-1.5 mt-2.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Global Privacy Control (GPC) active: Optional telemetry disabled by default.</span>
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        We use essential cookies to maintain secure sign-ins and session continuity. With your
        permission, we also collect anonymous scan telemetry to help creators measure QR page
        performance, and Google may use cookies to serve and personalize ads on public pages.
        Essential Only declines both. We never sell your personal data. Read our{" "}
        <Link to="/cookie-policy" className="font-medium text-primary underline underline-offset-2">
          Cookie Policy
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="font-medium text-primary underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>

      {showCustomize && (
        <div className="mt-4 space-y-3 rounded-xl border border-border/60 bg-muted/40 p-3.5 text-xs">
          {/* Strictly Necessary */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                Strictly Necessary{" "}
                <span className="text-[10px] text-primary font-normal">(Required)</span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                Authentication tokens, CSRF protection, and account security.
              </p>
            </div>
            <div className="text-xs font-semibold text-muted-foreground">Always On</div>
          </div>

          <div className="h-px bg-border/60" />

          {/* Performance & Analytics */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-foreground">Analytics & Scan Telemetry</p>
              <p className="text-[11px] text-muted-foreground">
                Hashed visitor metrics and device breakdown for creator dashboards.
              </p>
            </div>
            <Switch
              checked={analytics}
              onCheckedChange={setAnalytics}
              aria-label="Toggle analytics cookies"
            />
          </div>

          <div className="h-px bg-border/60" />

          {/* Attribution */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-foreground">Attribution & Advertising</p>
              <p className="text-[11px] text-muted-foreground">
                Remembers campaign source, and lets Google use cookies to serve and personalize ads
                on public pages.
              </p>
            </div>
            <Switch
              checked={marketing}
              onCheckedChange={setMarketing}
              aria-label="Toggle marketing cookies"
            />
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setShowCustomize((prev) => !prev)}
        >
          <Settings2 className="mr-1.5 h-3.5 w-3.5" />
          {showCustomize ? "Hide Options" : "Customize"}
        </Button>

        <div className="flex items-center gap-2">
          {showCustomize ? (
            <Button
              variant="default"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={handleSaveCustom}
            >
              <Check className="mr-1.5 h-3.5 w-3.5" />
              Save Preferences
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs border-border"
                onClick={handleRejectNonEssential}
              >
                Essential Only
              </Button>
              <Button
                variant="default"
                size="sm"
                className="h-8 px-3.5 text-xs"
                onClick={handleAcceptAll}
              >
                <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                Accept All
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
