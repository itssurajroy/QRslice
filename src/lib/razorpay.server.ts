import Razorpay from "razorpay";
import crypto from "node:crypto";

/**
 * Razorpay credentials configuration from environment variables.
 * Key ID is public/sharable with frontend; Key Secret must NEVER be exposed to clients.
 */
export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId =
    process.env["RAZORPAY_KEY_ID"] ||
    process.env["VITE_RAZORPAY_KEY_ID"] ||
    "";
  const keySecret =
    process.env["RAZORPAY_KEY_SECRET"] ||
    process.env["RAZORPAY_SECRET"] ||
    "";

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
 * - Returns: { order_id, amount, currency }
 */
export async function createRazorpayOrder(
  params: CreateOrderParams,
): Promise<CreateOrderResult> {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    const error: any = new Error("Razorpay API credentials missing or unauthorized.");
    error.statusCode = 401;
    throw error;
  }

  const amount = Math.round(Number(params.amount) || 0);
  if (!Number.isFinite(amount) || amount < 100) {
    const error: any = new Error("Amount must be at least 100 paise (₹1.00).");
    error.statusCode = 400;
    throw error;
  }

  const currency = (params.currency || "INR").toUpperCase();
  const receipt = params.receipt || `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  try {
    const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency,
        receipt,
        notes: params.notes,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as any;

    if (!response.ok) {
      const error: any = new Error(data.error?.description || data.message || "Failed to create Razorpay order.");
      error.statusCode = response.status === 401 ? 401 : 500;
      error.details = data;
      throw error;
    }

    return {
      order_id: data.id,
      amount: Number(data.amount),
      currency: data.currency,
      receipt: data.receipt,
      status: data.status,
    };
  } catch (err: any) {
    console.error("Razorpay order creation error:", err);
    const error: any = new Error(err.message || "Failed to create Razorpay order.");
    error.statusCode = err.statusCode === 401 ? 401 : 500;
    error.details = err.details || err.error || err;
    throw error;
  }
}

export interface VerifyPaymentParams {
  order_id?: string;
  payment_id?: string;
  signature?: string;
  // Alternative property naming conventions supported for convenience:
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
    const error: any = new Error("Missing required fields: order_id, payment_id, and signature are required.");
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
  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  // Timing-safe comparison
  const generatedBuffer = Buffer.from(generatedSignature, "utf8");
  const providedBuffer = Buffer.from(signature, "utf8");

  const isMatch =
    generatedBuffer.length === providedBuffer.length &&
    crypto.timingSafeEqual(generatedBuffer, providedBuffer);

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

/**
 * Standard Web Request Handler for POST /api/create-order
 */
export async function handleCreateOrderRequest(request: Request): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json",
  };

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
    const body = await request.json().catch(() => ({}));
    const result = await createRazorpayOrder({
      amount: body.amount,
      currency: body.currency,
      receipt: body.receipt,
      notes: body.notes,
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
        details: err.details,
      }),
      { status, headers: corsHeaders },
    );
  }
}

/**
 * Standard Web Request Handler for POST /api/verify-payment
 */
export async function handleVerifyPaymentRequest(request: Request): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json",
  };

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
    const body = await request.json().catch(() => ({}));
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
    const expected = crypto
      .createHmac("sha256", secret)
      .update(params.rawBody)
      .digest("hex");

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
 */
export async function handleRazorpayWebhookRequest(request: Request): Promise<Response> {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Razorpay-Signature",
    "Content-Type": "application/json",
  };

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
    const signature =
      request.headers.get("x-razorpay-signature") ||
      request.headers.get("X-Razorpay-Signature") ||
      "";

    const webhookSecret =
      process.env["RAZORPAY_WEBHOOK_SECRET"] ||
      process.env["RAZORPAY_KEY_SECRET"] ||
      process.env["RAZORPAY_SECRET"] ||
      "";

    const isMatch = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
      secret: webhookSecret,
    });

    if (!isMatch) {
      console.warn("[Razorpay Webhook] Invalid webhook signature received.");
      return new Response(JSON.stringify({ error: "Invalid webhook signature." }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const event = JSON.parse(rawBody);
    const eventType = event.event;

    // Handle payment.captured and order.paid
    if (eventType === "payment.captured" || eventType === "order.paid") {
      const paymentEntity = event.payload?.payment?.entity;
      const orderEntity = event.payload?.order?.entity;

      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id || event.payload?.payment?.id;

      if (orderId && paymentId) {
        const { fulfilStoreOrder } = await import("./store.functions");
        try {
          await fulfilStoreOrder({
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
          });
        } catch (fulfilErr) {
          console.error(`[Razorpay Webhook] Error fulfilling order ${orderId}:`, fulfilErr);
        }
      }
    }

    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err: any) {
    console.error("[Razorpay Webhook] Error processing webhook:", err);
    return new Response(
      JSON.stringify({ error: "Webhook processing error", details: err?.message }),
      { status: 400, headers: corsHeaders },
    );
  }
}

/**
 * Node HTTP handler helper for Vite dev server middleware
 */
export async function handleNodeApiRequest(req: any, res: any): Promise<boolean> {
  const url = (req.url || "").split("?")[0];
  if (
    url !== "/api/create-order" &&
    url !== "/api/verify-payment" &&
    url !== "/api/webhooks/razorpay"
  ) {
    return false;
  }

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Razorpay-Signature");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method not allowed. Use POST." }));
    return true;
  }

  let bodyStr = "";
  req.on("data", (chunk: any) => {
    bodyStr += chunk;
  });

  req.on("end", async () => {
    if (url === "/api/webhooks/razorpay") {
      const signature =
        req.headers["x-razorpay-signature"] ||
        req.headers["X-Razorpay-Signature"] ||
        "";
      const webhookSecret =
        process.env["RAZORPAY_WEBHOOK_SECRET"] ||
        process.env["RAZORPAY_KEY_SECRET"] ||
        process.env["RAZORPAY_SECRET"] ||
        "";

      const isMatch = verifyRazorpayWebhookSignature({
        rawBody: bodyStr,
        signature: Array.isArray(signature) ? signature[0] : signature,
        secret: webhookSecret,
      });

      if (!isMatch) {
        res.statusCode = 401;
        res.end(JSON.stringify({ error: "Invalid webhook signature." }));
        return;
      }

      try {
        const event = JSON.parse(bodyStr);
        const eventType = event.event;
        if (eventType === "payment.captured" || eventType === "order.paid") {
          const paymentEntity = event.payload?.payment?.entity;
          const orderEntity = event.payload?.order?.entity;
          const orderId = paymentEntity?.order_id || orderEntity?.id;
          const paymentId = paymentEntity?.id;
          if (orderId && paymentId) {
            const { fulfilStoreOrder } = await import("./store.functions");
            await fulfilStoreOrder({
              razorpayOrderId: orderId,
              razorpayPaymentId: paymentId,
            });
          }
        }
        res.statusCode = 200;
        res.end(JSON.stringify({ status: "ok" }));
      } catch (webhookErr: any) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: webhookErr.message || "Failed processing webhook." }));
      }
      return;
    }

    try {
      const body = bodyStr ? JSON.parse(bodyStr) : {};
      if (url === "/api/create-order") {
        try {
          const result = await createRazorpayOrder({
            amount: body.amount,
            currency: body.currency,
            receipt: body.receipt,
            notes: body.notes,
          });
          res.statusCode = 200;
          res.end(JSON.stringify(result));
        } catch (err: any) {
          res.statusCode = err.statusCode || 500;
          res.end(
            JSON.stringify({
              error: err.message || "Failed to create order.",
              details: err.details,
            }),
          );
        }
      } else if (url === "/api/verify-payment") {
        try {
          const result = verifyRazorpaySignature(body);
          res.statusCode = 200;
          res.end(JSON.stringify(result));
        } catch (err: any) {
          res.statusCode = err.statusCode || 400;
          res.end(
            JSON.stringify({
              success: false,
              error: err.message || "Payment verification failed.",
            }),
          );
        }
      }
    } catch {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: "Invalid JSON request body." }));
    }
  });

  return true;
}
