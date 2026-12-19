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

function applySecurityHeaders(
  headers: Headers,
  requestId: string,
  isApi: boolean,
  pathname: string,
): void {
  headers.set("X-Request-Id", requestId);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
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
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, requestId, isApi, pathname);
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
    try {
      if (url.pathname === "/api/health") {
        const { handleHealthRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(handleHealthRequest(requestId), requestId, true, url.pathname);
      }
      if (url.pathname === "/api/create-order") {
        const { handleCreateOrderRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleCreateOrderRequest(request),
          requestId,
          true,
          url.pathname,
        );
      }
      if (url.pathname === "/api/verify-payment") {
        const { handleVerifyPaymentRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleVerifyPaymentRequest(request),
          requestId,
          true,
          url.pathname,
        );
      }
      if (url.pathname === "/api/webhooks/razorpay") {
        const { handleRazorpayWebhookRequest } = await import("./lib/razorpay.server");
        return finalizeResponse(
          await handleRazorpayWebhookRequest(request),
          requestId,
          true,
          url.pathname,
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return finalizeResponse(normalized, requestId, isApi, url.pathname);
    } catch (error) {
      console.error(`[Server Error] requestId=${requestId}`, error);
      const headers = new Headers({ "content-type": "text/html; charset=utf-8" });
      applySecurityHeaders(headers, requestId, isApi, url.pathname);
      return new Response(renderErrorPage(), {
        status: 500,
        headers,
      });
    }
  },
};
