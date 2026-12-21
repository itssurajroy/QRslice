import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Wrench } from "lucide-react";
import {
  CONSENT_CHANGED_EVENT,
  isAllowlistedScriptUrl,
  readConsent,
  type ConsentState,
} from "@/lib/site-settings";
import { useSiteSettings } from "./useSiteSettings";

/**
 * Applies admin-managed site settings at runtime:
 * - announcement bar + maintenance mode
 * - Search Console verification meta + SEO defaults on the homepage
 * - analytics/ad vendor scripts, injected ONLY when an ID is set in
 *   Admin > Integrations & Site AND the visitor granted the matching
 *   cookie-consent category (analytics for GA4/GTM, marketing for ads
 *   and custom scripts). Empty ID = script never loads.
 * Custom script URLs are re-checked against the vendor allowlist here,
 * even though the server already validated them on save.
 */

const loadedScripts = new Set<string>();

function loadScript(src: string, attrs: Record<string, string> = {}): void {
  if (loadedScripts.has(src) || document.querySelector(`script[src="${src}"]`)) return;
  loadedScripts.add(src);
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
  document.head.appendChild(script);
}

function loadInline(code: string, marker: string): void {
  if (document.querySelector(`script[data-qrslice="${marker}"]`)) return;
  const script = document.createElement("script");
  script.dataset.qrslice = marker;
  script.textContent = code;
  document.head.appendChild(script);
}

function setMeta(selector: string, attr: string, name: string, content: string): void {
  if (!content) return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function SiteRuntime() {
  const settings = useSiteSettings();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [consent, setConsent] = useState<ConsentState>(() => readConsent());

  useEffect(() => {
    const refresh = () => setConsent(readConsent());
    window.addEventListener(CONSENT_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const { integrations, site, plans } = settings;

  useEffect(() => {
    // Search Console verification is a plain meta tag: no cookies, no consent.
    if (integrations.searchConsoleToken) {
      setMeta(
        'meta[name="google-site-verification"]',
        "name",
        "google-site-verification",
        integrations.searchConsoleToken,
      );
    }
    if (pathname === "/") {
      if (site.seo.defaultTitle) document.title = site.seo.defaultTitle;
      setMeta('meta[name="description"]', "name", "description", site.seo.defaultDescription);
      setMeta('meta[property="og:title"]', "property", "og:title", site.seo.defaultTitle);
      setMeta(
        'meta[property="og:description"]',
        "property",
        "og:description",
        site.seo.defaultDescription,
      );
      setMeta('meta[property="og:image"]', "property", "og:image", site.seo.ogImageUrl);
    }
  }, [integrations.searchConsoleToken, site.seo, pathname]);

  useEffect(() => {
    if (consent.analytics) {
      if (integrations.ga4MeasurementId) {
        const id = integrations.ga4MeasurementId;
        loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
        loadInline(
          `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`,
          "ga4",
        );
      }
      if (integrations.gtmId) {
        loadInline(
          `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`,
          "gtm-init",
        );
        loadScript(
          `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(integrations.gtmId)}`,
        );
      }
    }
    if (consent.marketing && plans.features.adsEnabled) {
      if (integrations.adsensePublisherId) {
        loadScript(
          `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(integrations.adsensePublisherId)}`,
          { crossorigin: "anonymous" },
        );
      }
      if (integrations.ezoicEnabled && integrations.ezoicId) {
        loadScript("https://www.ezojs.com/ezoic/sa.min.js", {
          "data-ezoic-id": integrations.ezoicId,
        });
      }
      if (integrations.mediavineId) {
        loadScript(
          `https://scripts.mediavine.com/tags/${encodeURIComponent(integrations.mediavineId)}.js`,
        );
      }
      // Monumetric ships a site-specific snippet rather than a stable URL
      // pattern, so its ID is stored for reference and the snippet URL goes
      // in a custom script slot once Monumetric provides it.
      for (const url of [...integrations.customHeadScripts, ...integrations.customBodyScripts]) {
        if (isAllowlistedScriptUrl(url)) loadScript(url.trim());
      }
    }
  }, [consent, integrations, plans.features.adsEnabled]);

  const hostedTypes = [
    "menu",
    "services",
    "pay",
    "contact",
    "wifi",
    "offers",
    "event",
    "feedback",
    "book",
  ];
  const segments = pathname.split("/").filter(Boolean);
  const featureOff =
    (!plans.features.toolsEnabled &&
      pathname.startsWith("/tools") &&
      "Free tools are temporarily unavailable.") ||
    (!plans.features.signupsEnabled &&
      pathname.startsWith("/sign-up") &&
      "New signups are temporarily closed. Existing users can still sign in.") ||
    (!plans.features.hostedPagesEnabled &&
      segments.length >= 2 &&
      hostedTypes.includes(segments[1] ?? "") &&
      "Hosted pages are temporarily unavailable.") ||
    null;

  const isStaffPath =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/moderator") ||
    pathname.startsWith("/sign-in");

  return (
    <>
      {site.announcement.enabled && site.announcement.text && !isStaffPath ? (
        <div className="relative z-40 bg-[#17142B] px-4 py-2.5 text-center text-sm font-semibold text-white">
          <span>{site.announcement.text}</span>
          {site.announcement.linkUrl ? (
            <a
              href={site.announcement.linkUrl}
              className="ml-2 font-bold text-violet-300 underline underline-offset-2 hover:text-white"
            >
              {site.announcement.linkLabel || "Learn more"}
            </a>
          ) : null}
        </div>
      ) : null}
      {featureOff && !isStaffPath && !site.maintenance.enabled ? (
        <div
          role="alert"
          className="fixed inset-0 z-[85] flex items-center justify-center bg-[#F4F1FF] px-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-violet-100 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#17142B]">
              {site.siteName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{featureOff}</p>
            <a
              href="/"
              className="mt-5 inline-flex rounded-full bg-[#5738F5] px-5 py-2.5 text-sm font-bold text-white"
            >
              Go home
            </a>
          </div>
        </div>
      ) : null}
      {site.maintenance.enabled && !isStaffPath ? (
        <div
          role="alert"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#F4F1FF] px-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-violet-100 bg-white p-8 text-center shadow-sm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <Wrench className="h-7 w-7" aria-hidden />
            </span>
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#17142B]">
              {site.siteName} is under maintenance
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {site.maintenance.message}
            </p>
            {site.supportEmail ? (
              <p className="mt-4 text-sm">
                Need help?{" "}
                <a
                  href={`mailto:${site.supportEmail}`}
                  className="font-bold text-[#4328D9] underline underline-offset-2"
                >
                  {site.supportEmail}
                </a>
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
