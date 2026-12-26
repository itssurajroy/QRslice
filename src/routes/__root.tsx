import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { listenForAnalyticsConsent, loadGaIfConsented } from "@/lib/ga-consent-loader";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { CookieConsentBanner } from "@/components/legal/CookieConsentBanner";
import { SiteRuntime } from "@/components/site/SiteRuntime";
import { RevealManager } from "@/components/landing/Reveal";
import { AuthModal } from "@/components/auth/AuthModal";
import { jsonLdScript, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { ErrorView, NotFoundView } from "@/components/states/StateViews";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return <NotFoundView variant="route" />;
}

function ErrorComponent(props: ErrorComponentProps) {
  console.error(props.error);
  return <ErrorView {...props} />;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Root metadata and default social preview assets from the QRslice media kit.
    // Canonical title: "QRslice — One link. Everything you are."
    // The landing route must reuse this exact string (or not override the
    // title at all) — a different landing head() title is what made the tab
    // title flip mid-navigation. Content routes may override title,
    // description, and og/twitter fields in their own head().
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "QRslice — One link. Everything you are." },
      {
        name: "description",
        content: "Share your links, videos and UPI payments from one fast page.",
      },
      { property: "og:site_name", content: "QRslice" },
      { property: "og:title", content: "QRslice — One link. Everything you are." },
      {
        property: "og:description",
        content: "Share your links, videos and UPI payments from one fast page.",
      },
      { property: "og:type", content: "website" },
      // No default og:url: every public route sets its own canonical URL
      // via buildPageHead/buildToolHead, and private routes must not
      // claim the homepage as their social URL.
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: "https://qrslice.com/og-image.png" },
      { name: "theme-color", content: "#5738F5" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "QRslice — One link. Everything you are." },
      {
        name: "twitter:description",
        content: "Share your links, videos and UPI payments from one fast page.",
      },
      { name: "twitter:image", content: "https://qrslice.com/og-image.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "icon", href: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { rel: "icon", href: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
    ],
    // Site-wide identity schema. Page-specific schema (FAQ, HowTo,
    // breadcrumb, offers) is added by each route's own head().
    scripts: [jsonLdScript(organizationJsonLd()), jsonLdScript(websiteJsonLd())],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event === "SIGNED_OUT") {
        // Clear the full cache so no previous plan/profile leaks after sign-out.
        queryClient.clear();
      } else {
        queryClient.invalidateQueries();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(() => {
    loadGaIfConsented("G-Z70SFP9V8H");
    return listenForAnalyticsConsent("G-Z70SFP9V8H");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-violet-ink focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <SiteRuntime />
      <RevealManager />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <AuthModal />
      <CookieConsentBanner />
      <Toaster theme="light" position="bottom-center" />
    </QueryClientProvider>
  );
}
