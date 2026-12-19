import Razorpay from "razorpay";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const RAZORPAY_TIMEOUT_MS = 10_000;
const MAX_API_BODY_BYTES = 256 * 1024; // 256 KB guard against payload flooding
const MAX_ORDER_AMOUNT_PAISE = 100_000_000; // ₹10,00,000 upper bound

export function logGatewayEvent(
  level: "info" | "warn" | "error",
  event: string,
  meta: Record<string, string | number | boolean | undefined>,
): void {
  const entry = {
    ts: new Date().toISOString(),
    service: "qrslice-gateway",
    event,
    ...meta,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

/**
 * Evaluates Origin against same-origin, configured PUBLIC_ORIGIN, and localhost in non-production.
 * Never returns `Access-Control-Allow-Origin: *`.
 */
function buildSafeCorsHeaders(
  request: Request,
  allowedHeaders: string,
): { headers: Record<string, string>; originRejected: boolean } {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };

  const origin = request.headers.get("origin")?.trim();
  if (!origin) {
    return { headers, originRejected: false };
  }

  let requestOrigin = "";
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    requestOrigin = "";
  }

  let configuredOrigin = "";
  const rawPublicOrigin = (
    process.env["PUBLIC_ORIGIN"] ||
    process.env["VITE_PUBLIC_ORIGIN"] ||
    ""
  ).trim();
  if (rawPublicOrigin) {
    try {
      configuredOrigin = new URL(rawPublicOrigin).origin;
    } catch {
      configuredOrigin = "";
    }
  }

  const isProduction = process.env["NODE_ENV"] === "production";
  let isAllowed = false;

  if (requestOrigin && origin === requestOrigin) {
    isAllowed = true;
  } else if (configuredOrigin && origin === configuredOrigin) {
    isAllowed = true;
  } else if (!isProduction) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.hostname === "localhost" || parsedOrigin.hostname === "127.0.0.1") {
        isAllowed = true;
      }
    } catch {
      isAllowed = false;
    }
  }

  if (!isAllowed) {
    return { headers, originRejected: true };
  }

  headers["Access-Control-Allow-Origin"] = origin;
  headers["Access-Control-Allow-Credentials"] = "true";
  headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
  headers["Access-Control-Allow-Headers"] = allowedHeaders;
  headers["Vary"] = "Origin";
  return { headers, originRejected: false };
}

function extractJwtFromCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;

  const cookies = new Map<string, string>();
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) cookies.set(key, val);
  }

  const direct = cookies.get("sb-access-token");
  if (direct && direct.split(".").length === 3) {
    return direct;
  }

  // Reassemble single or chunked `sb-<ref>-auth-token` cookies
  const authBaseKeys = new Set<string>();
  for (const k of cookies.keys()) {
    const m = k.match(/^(sb-[^-]+-auth-token)(?:\.\d+)?$/);
    if (m?.[1]) authBaseKeys.add(m[1]);
  }

  for (const baseKey of authBaseKeys) {
    let rawValue = cookies.get(baseKey) || "";
    if (!rawValue) {
      let chunkIdx = 0;
      const chunks: string[] = [];
      while (cookies.has(`${baseKey}.${chunkIdx}`)) {
        chunks.push(cookies.get(`${baseKey}.${chunkIdx}`) || "");
        chunkIdx++;
      }
      rawValue = chunks.join("");
    }
    if (!rawValue) continue;

    try {
      let decoded = decodeURIComponent(rawValue);
      if (decoded.startsWith("base64-")) {
        decoded = Buffer.from(decoded.slice("base64-".length), "base64").toString("utf8");
      }
      if (decoded.split(".").length === 3) {
        return decoded;
      }
      const parsed = JSON.parse(decoded);
      if (typeof parsed?.access_token === "string" && parsed.access_token.split(".").length === 3) {
        return parsed.access_token;
      }
      if (
        Array.isArray(parsed) &&
        typeof parsed[0] === "string" &&
        parsed[0].split(".").length === 3
      ) {
        return parsed[0];
      }
    } catch {
      // ignore malformed cookie
    }
  }

  return null;
}

/**
 * Authenticates an incoming API Request using Supabase Bearer token or auth cookie.
 * Returns { userId } on success, or null when unauthenticated.
 */
async function authenticateSupabaseApiRequest(
  request: Request,
): Promise<{ userId: string } | null> {
  const supabaseUrl = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const supabaseKey =
    process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  let token: string | null = null;
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice("Bearer ".length).trim();
  }
  if (!token) {
    token = extractJwtFromCookieHeader(request.headers.get("cookie"));
  }

  if (!token || token.split(".").length !== 3) {
    return null;
  }

  const isOpaqueKey =
    supabaseKey.startsWith("sb_publishable_") || supabaseKey.startsWith("sb_secret_");
  const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((v, k) => headers.set(k, v));
        }
        if (isOpaqueKey && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", supabaseKey);
        return fetch(input, { ...init, headers });
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  try {
    const { data, error } = await supabase.auth.getClaims(token);
    if (!error && data?.claims?.sub) {
      return { userId: String(data.claims.sub) };
    }
  } catch {
    // fall through to getUser
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data?.user?.id) {
      return { userId: data.user.id };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Razorpay credentials configuration from environment variables.
 * Key ID is public/sharable with frontend; Key Secret must NEVER be exposed to clients.
 */
export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId = process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"] || "";
  const keySecret = process.env["RAZORPAY_KEY_SECRET"] || process.env["RAZORPAY_SECRET"] || "";

  return { keyId, keySecret };
}

let razorpayClientInstance: Razorpay | null = null;

export function getRazorpayClient(): Razorpay {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured in environment variables.");
  }
  if (!razorpayClientInstance) {
    razorpayClientInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }
  return razorpayClientInstance;
}

export interface CreateOrderParams {
  amount: number; // in paise (e.g. 10000 = ₹100)
  currency?: string; // defaults to 'INR'
  receipt?: string;
  notes?: Record<string, string>;
}

export interface CreateOrderResult {
  order_id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
}

/**
 * STEP 1: BACKEND - Create Order
 * - Minimum amount: 100 paise (₹1.00)
 * - Maximum amount: 100,000,000 paise
 * - Returns: { order_id, amount, currency }
 */
export async function createRazorpayOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    const error: any = new Error("Razorpay API credentials are not configured on server.");
    error.statusCode = 503;
    throw error;
  }

  const rawAmount = Number(params.amount);
  const amount = Math.round(rawAmount);
  if (
    !Number.isFinite(rawAmount) ||
    !Number.isInteger(rawAmount) ||
    amount < 100 ||
    amount > MAX_ORDER_AMOUNT_PAISE
  ) {
    const error: any = new Error(
      `Amount must be a whole integer of at least 100 paise (₹1.00) and at most ${MAX_ORDER_AMOUNT_PAISE} paise.`,
    );
    error.statusCode = 400;
    throw error;
  }

  const currency = (params.currency || "INR").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    const error: any = new Error("Invalid currency code.");
    error.statusCode = 400;
    throw error;
  }

  const receipt = (
    params.receipt
      ? String(params.receipt).trim().slice(0, 40)
      : `rcpt_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`
  ).slice(0, 40);

  let sanitizedNotes: Record<string, string> | undefined;
  if (params.notes && typeof params.notes === "object" && !Array.isArray(params.notes)) {
    sanitizedNotes = {};
    for (const [k, v] of Object.entries(params.notes).slice(0, 15)) {
      if (v !== undefined && v !== null) {
        sanitizedNotes[String(k).slice(0, 64)] = String(v).slice(0, 256);
      }
    }
  }

  const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const payload = JSON.stringify({
    amount,
    currency,
    receipt,
    notes: sanitizedNotes,
  });

  // Timeout budget + single bounded retry on transient 5xx / network errors
  let lastErr: any;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: payload,
      });

      const data = (await response.json().catch(() => ({}))) as any;

      if (!response.ok) {
        const isTransient = response.status >= 500 && attempt < 2;
        const err: any = new Error(
          data.error?.description || data.message || "Failed to create Razorpay order.",
        );
        err.statusCode = response.status === 401 ? 502 : 500;
        if (isTransient) {
          lastErr = err;
          await new Promise((r) => setTimeout(r, 200));
          continue;
        }
        throw err;
      }

      return {
        order_id: data.id,
        amount: Number(data.amount),
        currency: data.currency,
        receipt: data.receipt,
        status: data.status,
      };
    } catch (err: any) {
      lastErr = err;
      if (err?.statusCode === 502 || attempt >= 2) {
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  logGatewayEvent("error", "razorpay_order_create_failed", {
    statusCode: lastErr?.statusCode || 500,
    receipt,
  });
  const error: any = new Error(lastErr?.message || "Failed to create Razorpay order.");
  error.statusCode = lastErr?.statusCode || 500;
  throw error;
}

/**
 * Fetches an order directly from Razorpay API for server-to-server status verification (V6).
 */
export async function fetchRazorpayOrderStatus(orderId: string): Promise<{
  id: string;
  status: string;
  amount: number;
  amount_paid: number;
  currency: string;
  notes?: Record<string, any>;
} | null> {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret || !orderId) return null;

  try {
    const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`,
      {
        method: "GET",
        signal: AbortSignal.timeout(8_000),
        headers: { Authorization: authHeader },
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as any;
    return {
      id: String(data.id),
      status: String(data.status || ""),
      amount: Number(data.amount || 0),
      amount_paid: Number(data.amount_paid || 0),
      currency: String(data.currency || "INR"),
      notes: data.notes && typeof data.notes === "object" ? data.notes : undefined,
    };
  } catch {
    return null;
  }
}

export interface VerifyPaymentParams {
  order_id?: string;
  payment_id?: string;
  signature?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  message: string;
  order_id?: string;
  payment_id?: string;
}

/**
 * STEP 3: BACKEND - Verify Signature
 * - Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
 * - Timing-safe comparison to prevent timing attacks
 * - Returns success only if signatures match
 */
export function verifyRazorpaySignature(
  params: VerifyPaymentParams,
  overrideSecret?: string,
): VerifyPaymentResult {
  const orderId = String(params.order_id || params.razorpay_order_id || "").trim();
  const paymentId = String(params.payment_id || params.razorpay_payment_id || "").trim();
  const signature = String(params.signature || params.razorpay_signature || "").trim();

  if (!orderId || !paymentId || !signature) {
    const error: any = new Error(
      "Missing required fields: order_id, payment_id, and signature are required.",
    );
    error.statusCode = 400;
    throw error;
  }

  const { keySecret } = getRazorpayCredentials();
  const secret = overrideSecret || keySecret;
  if (!secret) {
    const error: any = new Error("Razorpay key secret not configured on server.");
    error.statusCode = 500;
    throw error;
  }

  const payload = `${orderId}|${paymentId}`;
  const generatedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  const expectedDigest = crypto
    .createHash("sha256")
    .update(Buffer.from(generatedSignature, "utf8"))
    .digest();
  const providedDigest = crypto
    .createHash("sha256")
    .update(Buffer.from(signature.toLowerCase(), "utf8"))
    .digest();

  const isMatch = crypto.timingSafeEqual(expectedDigest, providedDigest);

  if (!isMatch) {
    const error: any = new Error("Payment signature verification failed. Signature mismatch.");
    error.statusCode = 400;
    throw error;
  }

  return {
    success: true,
    message: "Payment signature verified successfully.",
    order_id: orderId,
    payment_id: paymentId,
  };
}

const RESERVED_CLIENT_NOTE_KEYS = new Set([
  "type",
  "plan",
  "billingcycle",
  "billing_cycle",
  "productid",
  "product_id",
  "userid",
  "user_id",
  "profileid",
  "profile_id",
  "orderid",
  "order_id",
  "purpose",
  "authenticateduserid",
  "authenticated_user_id",
]);

function sanitizeClientOrderNotes(rawNotes: unknown): Record<string, string> {
  const clean: Record<string, string> = {};
  if (rawNotes && typeof rawNotes === "object" && !Array.isArray(rawNotes)) {
    for (const [k, v] of Object.entries(rawNotes)) {
      const key = String(k).trim().slice(0, 64);
      if (!key) continue;
      if (RESERVED_CLIENT_NOTE_KEYS.has(key.toLowerCase())) continue;
      if (v !== undefined && v !== null) {
        clean[key] = String(v).slice(0, 256);
        if (Object.keys(clean).length >= 13) break;
      }
    }
  }
  return clean;
}

/**
 * Standard Web Request Handler for POST /api/create-order
 * Requires an authenticated Supabase user session (Bearer token or auth cookie).
 */
export async function handleCreateOrderRequest(request: Request): Promise<Response> {
  const { headers: corsHeaders, originRejected } = buildSafeCorsHeaders(
    request,
    "Content-Type, Authorization",
  );

  if (originRejected) {
    return new Response(JSON.stringify({ error: "Origin not allowed." }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed. Use POST." }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  const contentLengthHeader = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLengthHeader) && contentLengthHeader > MAX_API_BODY_BYTES) {
    return new Response(JSON.stringify({ error: "Payload too large." }), {
      status: 413,
      headers: corsHeaders,
    });
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return new Response(JSON.stringify({ error: "Failed to read request body." }), {
      status: 400,
      headers: corsHeaders,
    });
  }

  if (rawBody.length > MAX_API_BODY_BYTES) {
    return new Response(JSON.stringify({ error: "Payload too large." }), {
      status: 413,
      headers: corsHeaders,
    });
  }

  const authUser = await authenticateSupabaseApiRequest(request);
  if (!authUser) {
    return new Response(
      JSON.stringify({ error: "Unauthorized: Sign in required to create payment orders." }),
      { status: 401, headers: corsHeaders },
    );
  }

  try {
    const body = rawBody ? JSON.parse(rawBody) : {};
    const result = await createRazorpayOrder({
      amount: body.amount,
      currency: body.currency,
      receipt: body.receipt,
      notes: {
        ...sanitizeClientOrderNotes(body.notes),
        purpose: "sandbox_tool",
        authenticatedUserId: authUser.userId,
      },
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err: any) {
    const status = err.statusCode || 500;
    return new Response(
      JSON.stringify({
        error: err.message || "Failed to create order.",
      }),
      { status, headers: corsHeaders },
    );
  }
}

/**
 * Standard Web Request Handler for POST /api/verify-payment
 */
export async function handleVerifyPaymentRequest(request: Request): Promise<Response> {
  const { headers: corsHeaders, originRejected } = buildSafeCorsHeaders(
    request,
    "Content-Type, Authorization",
  );

  if (originRejected) {
    return new Response(JSON.stringify({ success: false, error: "Origin not allowed." }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed. Use POST." }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_API_BODY_BYTES) {
      return new Response(JSON.stringify({ success: false, error: "Payload too large." }), {
        status: 413,
        headers: corsHeaders,
      });
    }
    const body = rawBody ? JSON.parse(rawBody) : {};
    const result = verifyRazorpaySignature(body);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err: any) {
    const status = err.statusCode || 400;
    return new Response(
      JSON.stringify({
        success: false,
        error: err.message || "Payment verification failed.",
      }),
      { status, headers: corsHeaders },
    );
  }
}

/**
 * Verifies Razorpay Webhook HMAC-SHA256 signature using timing-safe comparison.
 * Signature is computed over the RAW request body.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  secret?: string;
}): boolean {
  const secret =
    params.secret ||
    process.env["RAZORPAY_WEBHOOK_SECRET"] ||
    process.env["RAZORPAY_KEY_SECRET"] ||
    process.env["RAZORPAY_SECRET"] ||
    "";

  if (!secret || !params.signature || !params.rawBody) {
    return false;
  }

  try {
    const expected = crypto.createHmac("sha256", secret).update(params.rawBody).digest("hex");

    const expectedDigest = crypto
      .createHash("sha256")
      .update(Buffer.from(expected, "utf8"))
      .digest();
    const actualDigest = crypto
      .createHash("sha256")
      .update(Buffer.from(params.signature.trim().toLowerCase(), "utf8"))
      .digest();

    return crypto.timingSafeEqual(expectedDigest, actualDigest);
  } catch {
    return false;
  }
}

/**
 * Standard Web Request Handler for POST /api/webhooks/razorpay
 * Server-to-server webhook endpoint: does not emit permissive CORS `*`.
 * Verifies X-Razorpay-Signature with constant-time comparison and handles
 * both store events and subscription events idempotently.
 */
export async function handleRazorpayWebhookRequest(request: Request): Promise<Response> {
  const webhookHeaders = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed. Use POST." }), {
      status: 405,
      headers: webhookHeaders,
    });
  }

  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_API_BODY_BYTES) {
      return new Response(JSON.stringify({ error: "Payload too large." }), {
        status: 413,
        headers: webhookHeaders,
      });
    }

    const signature =
      request.headers.get("x-razorpay-signature") ||
      request.headers.get("X-Razorpay-Signature") ||
      "";

    const webhookSecret =
      process.env["RAZORPAY_WEBHOOK_SECRET"] ||
      process.env["RAZORPAY_KEY_SECRET"] ||
      process.env["RAZORPAY_SECRET"] ||
      "";

    if (!webhookSecret) {
      logGatewayEvent("error", "razorpay_webhook_secret_missing", {});
      return new Response(JSON.stringify({ error: "Webhook secret not configured." }), {
        status: 500,
        headers: webhookHeaders,
      });
    }

    const isMatch = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
      secret: webhookSecret,
    });

    if (!isMatch) {
      logGatewayEvent("warn", "razorpay_webhook_signature_mismatch", {
        hasSignature: Boolean(signature),
      });
      return new Response(JSON.stringify({ error: "Invalid webhook signature." }), {
        status: 401,
        headers: webhookHeaders,
      });
    }

    const event = JSON.parse(rawBody);
    const eventType = String(event?.event || "");

    const isSandboxToolEvent =
      event?.payload?.payment?.entity?.notes?.purpose === "sandbox_tool" ||
      event?.payload?.order?.entity?.notes?.purpose === "sandbox_tool" ||
      event?.payload?.subscription?.entity?.notes?.purpose === "sandbox_tool" ||
      event?.payload?.refund?.entity?.notes?.purpose === "sandbox_tool";

    if (isSandboxToolEvent) {
      logGatewayEvent("info", "razorpay_webhook_sandbox_tool_ignored", {
        eventType,
      });
      return new Response(JSON.stringify({ status: "ok", ignored: "sandbox_tool" }), {
        status: 200,
        headers: webhookHeaders,
      });
    }

    // 1. Store payment & order events (and one-time subscription checkout orders)
    if (eventType === "payment.captured" || eventType === "order.paid") {
      const paymentEntity = event.payload?.payment?.entity;
      const orderEntity = event.payload?.order?.entity;
      const notes =
        paymentEntity?.notes ||
        orderEntity?.notes ||
        event.payload?.subscription?.entity?.notes ||
        {};

      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id || event.payload?.payment?.id;
      const isSubscriptionOrder =
        notes?.type === "subscription" ||
        (Boolean(notes?.plan) && Boolean(notes?.userId || notes?.user_id) && !notes?.productId);

      if (isSubscriptionOrder) {
        const { syncSubscriptionWebhookCore } = await import("./billing.functions");
        try {
          const outcome = await syncSubscriptionWebhookCore(event);
          logGatewayEvent("info", "razorpay_webhook_subscription_synced", {
            eventType,
            orderId: orderId || undefined,
            status: outcome.status,
          });
        } catch (subErr: any) {
          logGatewayEvent("error", "razorpay_webhook_subscription_error", {
            eventType,
            message: subErr?.message || "Unknown error",
          });
        }
      } else if (orderId && paymentId) {
        const { fulfilStoreOrder } = await import("./store.functions");
        try {
          const outcome = await fulfilStoreOrder({
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
          });
          logGatewayEvent("info", "razorpay_webhook_fulfilled", {
            eventType,
            orderId,
            paymentId,
            alreadyFulfilled: outcome.alreadyFulfilled,
          });
        } catch (fulfilErr: any) {
          if (notes?.plan && (notes?.userId || notes?.user_id)) {
            const { syncSubscriptionWebhookCore } = await import("./billing.functions");
            await syncSubscriptionWebhookCore(event).catch(() => undefined);
          } else {
            logGatewayEvent("error", "razorpay_webhook_fulfil_error", {
              eventType,
              orderId,
              paymentId,
              message: fulfilErr?.message || "Unknown error",
            });
          }
        }
      }
    } else if (eventType === "refund.processed") {
      const refundEntity = event.payload?.refund?.entity;
      const paymentEntity = event.payload?.payment?.entity;
      const paymentId = refundEntity?.payment_id || paymentEntity?.id;
      const orderId = paymentEntity?.order_id || refundEntity?.notes?.order_id;

      if (paymentId || orderId) {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          let query = supabaseAdmin.from("orders").select("id, status");
          if (paymentId) {
            query = query.eq("razorpay_payment_id", String(paymentId));
          } else {
            query = query.eq("razorpay_order_id", String(orderId));
          }
          const { data: order } = await query.maybeSingle();

          if (order && (order.status === "paid" || order.status === "fulfilled")) {
            await supabaseAdmin
              .from("orders")
              .update({ status: "refunded" })
              .eq("id", order.id)
              .in("status", ["paid", "fulfilled"]);

            await supabaseAdmin.from("download_tokens").delete().eq("order_id", order.id);

            logGatewayEvent("info", "razorpay_webhook_refund_processed", {
              eventType,
              orderId: order.id,
              paymentId: paymentId ? String(paymentId) : undefined,
            });
          }
        } catch (refundErr: any) {
          logGatewayEvent("error", "razorpay_webhook_refund_error", {
            eventType,
            message: refundErr?.message || "Unknown error",
          });
        }
      }
    } else if (
      eventType === "subscription.activated" ||
      eventType === "subscription.charged" ||
      eventType === "subscription.cancelled" ||
      eventType === "subscription.halted" ||
      eventType === "subscription.paused" ||
      eventType === "subscription.expired"
    ) {
      // 2. Razorpay subscription lifecycle events (idempotent)
      const { syncSubscriptionWebhookCore } = await import("./billing.functions");
      try {
        const outcome = await syncSubscriptionWebhookCore(event);
        logGatewayEvent("info", "razorpay_webhook_subscription_event", {
          eventType,
          status: outcome.status,
          ignored: outcome.ignored,
        });
      } catch (subErr: any) {
        logGatewayEvent("error", "razorpay_webhook_subscription_error", {
          eventType,
          message: subErr?.message || "Unknown error",
        });
      }
    }

    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: webhookHeaders,
    });
  } catch (err: any) {
    logGatewayEvent("error", "razorpay_webhook_parse_error", {
      message: err?.message || "Malformed webhook payload",
    });
    return new Response(JSON.stringify({ error: "Webhook processing error" }), {
      status: 400,
      headers: webhookHeaders,
    });
  }
}

/**
 * Lightweight readiness & configuration probe (never reveals secrets)
 */
export function handleHealthRequest(requestId?: string): Response {
  const { keyId, keySecret } = getRazorpayCredentials();
  const hasSupabase = Boolean(
    (process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"]) &&
    (process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]),
  );
  return new Response(
    JSON.stringify({
      status: "ok",
      timestamp: new Date().toISOString(),
      services: {
        supabaseConfigured: hasSupabase,
        razorpayConfigured: Boolean(keyId && keySecret),
        webhookConfigured: Boolean(process.env["RAZORPAY_WEBHOOK_SECRET"] || keySecret),
      },
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...(requestId ? { "X-Request-Id": requestId } : {}),
      },
    },
  );
}

/**
 * Node HTTP handler helper for Vite dev server middleware — unified onto Web handlers.
 */
export async function handleNodeApiRequest(req: any, res: any): Promise<boolean> {
  const urlPath = (req.url || "").split("?")[0];
  if (
    urlPath !== "/api/create-order" &&
    urlPath !== "/api/verify-payment" &&
    urlPath !== "/api/webhooks/razorpay" &&
    urlPath !== "/api/health"
  ) {
    return false;
  }

  const requestId =
    (typeof req.headers?.["x-request-id"] === "string" && req.headers["x-request-id"]) ||
    crypto.randomUUID();

  if (urlPath === "/api/health") {
    const webRes = handleHealthRequest(requestId);
    res.statusCode = webRes.status;
    webRes.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await webRes.text());
    return true;
  }

  let bodyStr = "";
  let tooLarge = false;
  req.on("data", (chunk: any) => {
    bodyStr += chunk;
    if (bodyStr.length > MAX_API_BODY_BYTES) {
      tooLarge = true;
    }
  });

  req.on("end", async () => {
    if (tooLarge) {
      res.statusCode = 413;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Payload too large." }));
      return;
    }

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers || {})) {
      if (typeof v === "string") headers.set(k, v);
      else if (Array.isArray(v)) headers.set(k, v.join(", "));
    }

    const proto =
      (typeof req.headers?.["x-forwarded-proto"] === "string" &&
        req.headers["x-forwarded-proto"].split(",")[0]?.trim()) ||
      "http";
    const fullUrl = `${proto}://${req.headers?.host || "localhost:5173"}${req.url || urlPath}`;
    const webRequest = new Request(fullUrl, {
      method: req.method || "GET",
      headers,
      body: req.method !== "GET" && req.method !== "HEAD" ? bodyStr : undefined,
    });

    let webRes: Response;
    if (urlPath === "/api/create-order") {
      webRes = await handleCreateOrderRequest(webRequest);
    } else if (urlPath === "/api/verify-payment") {
      webRes = await handleVerifyPaymentRequest(webRequest);
    } else {
      webRes = await handleRazorpayWebhookRequest(webRequest);
    }

    res.statusCode = webRes.status;
    res.setHeader("X-Request-Id", requestId);
    webRes.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await webRes.text());
  });

  return true;
}
