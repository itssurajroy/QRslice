import { createServerFn } from "@tanstack/react-start";
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  type CreateOrderParams,
  type VerifyPaymentParams,
} from "./razorpay.server";

/**
 * TanStack Start Server Function to create Razorpay Order
 */
export const createRazorpayOrderFn = createServerFn({ method: "POST" })
  .validator((d: CreateOrderParams) => ({
    amount: Number(d.amount),
    currency: d.currency ? String(d.currency) : "INR",
    receipt: d.receipt ? String(d.receipt) : undefined,
    notes: d.notes,
  }))
  .handler(async ({ data }) => {
    return await createRazorpayOrder(data);
  });

/**
 * TanStack Start Server Function to verify payment signature
 */
export const verifyRazorpayPaymentFn = createServerFn({ method: "POST" })
  .validator((d: VerifyPaymentParams) => ({
    order_id: d.order_id || d.razorpay_order_id,
    payment_id: d.payment_id || d.razorpay_payment_id,
    signature: d.signature || d.razorpay_signature,
    razorpay_order_id: d.razorpay_order_id || d.order_id,
    razorpay_payment_id: d.razorpay_payment_id || d.payment_id,
    razorpay_signature: d.razorpay_signature || d.signature,
  }))
  .handler(async ({ data }) => {
    return verifyRazorpaySignature(data);
  });
