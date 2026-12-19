import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CreateOrderParams, VerifyPaymentParams } from "./razorpay.server";

const MAX_ORDER_AMOUNT_PAISE = 100_000_000;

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
 * TanStack Start Server Function to create Razorpay Order
 * Authenticated and bounds-validated.
 */
export const createRazorpayOrderFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: CreateOrderParams) => {
    const rawAmount = Number(d?.amount);
    const amount = Math.round(rawAmount);
    if (
      !Number.isFinite(rawAmount) ||
      !Number.isInteger(rawAmount) ||
      amount < 100 ||
      amount > MAX_ORDER_AMOUNT_PAISE
    ) {
      throw new Error(
        `Amount must be a whole integer between 100 and ${MAX_ORDER_AMOUNT_PAISE} paise.`,
      );
    }

    const currency = d?.currency ? String(d.currency).trim().toUpperCase() : "INR";
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new Error("Invalid currency code.");
    }

    const receipt = d?.receipt ? String(d.receipt).trim().slice(0, 40) : undefined;

    const notes = d?.notes !== undefined ? sanitizeClientOrderNotes(d.notes) : undefined;

    return {
      amount,
      currency,
      receipt,
      notes,
    };
  })
  .handler(async ({ data, context }) => {
    const { createRazorpayOrder } = await import("./razorpay.server");
    return await createRazorpayOrder({
      ...data,
      notes: {
        ...sanitizeClientOrderNotes(data.notes),
        purpose: "sandbox_tool",
        authenticatedUserId: context.userId,
      },
    });
  });

/**
 * TanStack Start Server Function to verify payment signature
 */
export const verifyRazorpayPaymentFn = createServerFn({ method: "POST" })
  .validator((d: VerifyPaymentParams) => {
    const order_id = String(d?.order_id || d?.razorpay_order_id || "").trim();
    const payment_id = String(d?.payment_id || d?.razorpay_payment_id || "").trim();
    const signature = String(d?.signature || d?.razorpay_signature || "").trim();
    if (!order_id || !payment_id || !signature) {
      throw new Error("order_id, payment_id, and signature are required.");
    }
    return {
      order_id,
      payment_id,
      signature,
      razorpay_order_id: order_id,
      razorpay_payment_id: payment_id,
      razorpay_signature: signature,
    };
  })
  .handler(async ({ data }) => {
    const { verifyRazorpaySignature } = await import("./razorpay.server");
    return verifyRazorpaySignature(data);
  });
