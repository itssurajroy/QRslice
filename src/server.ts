import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Inline script/style are required by the SSR framework and chart styles;
// the remaining directives still block plugin content, base-tag hijacking,
// framing by other origins, and form posts to third parties. Frame sources
// are limited to the embed providers the app actually renders plus Razorpay.
//
// Analytics/ad vendor hosts are added ONLY for vendors the owner enabled in
// Admin > Integrations & Site (site_settings.integrations, public row read
// via PostgREST with the publishable key, cached 60s). With no IDs set the
// CSP is exactly the base policy below. A static CSP cannot do this: it
// would have to allow every vendor forever, enabled or not. Fetch failures
// fail closed to the base policy.
const CSP_DIRECTIVES: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", "https://checkout.razorpay.com"],
  "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
  "img-src": ["'self'", "data:", "blob:", "https:"],
  "media-src": ["'self'", "data:", "blob:", "https:"],
  "connect-src": [
    "'self'",
    "https://*.supabase.co",
    "wss://*.supabase.co",
    "https://api.razorpay.com",
    "https://checkout.razorpay.com",
  ],
  "frame-src": [
    "https://www.youtube-nocookie.com",
    "https://player.vimeo.com",
    "https://www.tiktok.com",
    "https://open.spotify.com",
    "https://w.soundcloud.com",
    "https://embed.music.apple.com",
    "https://api.razorpay.com",
    "https://checkout.razorpay.com",
  ],
  "worker-src": ["'self'", "blob:"],
  "manifest-src": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'self'"],
};

function buildCsp(extra: Record<string, string[]>): string {
  return Object.entries(CSP_DIRECTIVES)
    .map(([directive, sources]) => {
      const merged = [...new Set([...sources, ...(extra[directive] ?? [])])];
      return `${directive} ${merged.join(" ")}`;
    })
    .join("; ");
}

const CONTENT_SECURITY_POLICY = buildCsp({});

interface IntegrationsCache {
  csp: string;
  adsTxt: string | null;
  expiresAt: number;
}

let integrationsCache: IntegrationsCache | null = null;

async function loadIntegrationsPolicy(): Promise<IntegrationsCache> {
  if (integrationsCache && integrationsCache.expiresAt > Date.now()) {
    return integrationsCache;
  }
  const fallback: IntegrationsCache = {
    csp: CONTENT_SECURITY_POLICY,
    adsTxt: null,
    expiresAt: Date.now() + 60_000,
  };
  try {
    const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
    const key =
      process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) {
      integrationsCache = fallback;
      return fallback;
    }
    // Hard timeout: this runs on the request path, so a slow or hung
    // PostgREST call must never block page rendering (localhost included).
    // On timeout the catch below fails closed to the base CSP.
    const response = await fetch(
      `${url}/rest/v1/site_settings?section=eq.integrations&is_public=eq.true&select=value`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(2000),
      },
    );
    if (!response.ok) {
      integrationsCache = fallback;
      return fallback;
    }
    const rows = (await response.json()) as Array<{ value?: unknown }>;
    const {
      VENDOR_CSP,
      buildAdsTxt,
      enabledVendors,
      isAllowlistedScriptUrl,
      mergeSettings,
      normalizeIntegrations,
      validateSection,
    } = await import("./lib/site-settings");
    const integrations = normalizeIntegrations(
      mergeSettings({ integrations: rows[0]?.value }).integrations,
    );
    if (Object.keys(validateSection("integrations", integrations)).length) {
      integrationsCache = fallback;
      return fallback;
    }
    const extra: Record<string, string[]> = {};
    const add = (directive: string, sources: string[]) => {
      extra[directive] = [...(extra[directive] ?? []), ...sources];
    };
    for (const vendor of enabledVendors(integrations)) {
      const sources = VENDOR_CSP[vendor];
      if (!sources) continue;
      add("script-src", sources.script);
      add("connect-src", sources.connect);
      add("frame-src", sources.frame);
      add("img-src", sources.img);
      add("style-src", sources.style);
    }
    for (const scriptUrl of [
      ...integrations.customHeadScripts,
      ...integrations.customBodyScripts,
    ]) {
      if (isAllowlistedScriptUrl(scriptUrl)) {
        add("script-src", [`https://${new URL(scriptUrl).hostname}`]);
      }
    }
    integrationsCache = {
      csp: buildCsp(extra),
      adsTxt: buildAdsTxt(integrations),
      expiresAt: Date.now() + 60_000,
    };
    return integrationsCache;
  } catch {
    integrationsCache = fallback;
    return fallback;
  }
}

function applySecurityHeaders(
  headers: Headers,
  requestId: string,
  isApi: boolean,
  pathname: string,
  isHttps: boolean,
  csp: string = CONTENT_SECURITY_POLICY,
): void {
  headers.set("X-Request-Id", requestId);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Content-Security-Policy", csp);
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  if (isHttps) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  headers.set(
    "Permissions-Policy",
    'camera=(self), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com")',
  );
  if (isApi) {
    headers.set("Cache-Control", "no-store");
  } else if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/moderator")
  ) {
    headers.set("Cache-Control", "private, no-store");
  }
}

function finalizeResponse(
  response: Response,
  requestId: string,
  isApi: boolean,
  pathname: string,
  isHttps: boolean,
  csp: string = CONTENT_SECURITY_POLICY,
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, requestId, isApi, pathname, isHttps, csp);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
    const url = new URL(request.url);
    const isApi = url.pathname.startsWith("/api/");
    const isHttps = url.protocol === "https:";
    try {
      const policy = await loadIntegrationsPolicy();
      if (url.pathname === "/ads.txt" && policy.adsTxt) {
        // Served from Admin > Integrations & Site settings. If the host
        // serves public/ads.txt statically before this handler, paste the
        // same lines there once (the admin page shows the exact content).
        return finalizeResponse(
          new Response(policy.adsTxt, {
            headers: { "content-type": "text/plain; charset=utf-8" },
          }),
          requestId,
          false,
          url.pathname,
          isHttps,
          policy.csp,
        );
      }
      if (url.pathname === "/api/health") {
        const { handleHealthRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          handleHealthRequest(requestId),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }
      if (url.pathname === "/api/create-order") {
        const { handleCreateOrderRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleCreateOrderRequest(request),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }
      if (url.pathname === "/api/verify-payment") {
        const { handleVerifyPaymentRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleVerifyPaymentRequest(request),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }
      if (url.pathname === "/api/v1/health") {
        return finalizeResponse(
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json; charset=utf-8" },
          }),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }
      if (url.pathname === "/api/v1/qrs" || url.pathname.startsWith("/api/v1/qrs/")) {
        const { handleApiV1QrsRequest } = await import("./lib/api-v1.server");
        return finalizeResponse(
          await handleApiV1QrsRequest(request),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }
      if (url.pathname === "/api/webhooks/razorpay") {
        const { handleRazorpayWebhookRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleRazorpayWebhookRequest(request),
          requestId,
          true,
          url.pathname,
          isHttps,
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return finalizeResponse(normalized, requestId, isApi, url.pathname, isHttps, policy.csp);
    } catch (error) {
      console.error(`[Server Error] requestId=${requestId}`, error);
      const headers = new Headers({ "content-type": "text/html; charset=utf-8" });
      applySecurityHeaders(headers, requestId, isApi, url.pathname, isHttps);
      return new Response(renderErrorPage(), {
        status: 500,
        headers,
      });
    }
  },
};
