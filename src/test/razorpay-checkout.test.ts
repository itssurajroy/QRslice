import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "node:crypto";
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  handleCreateOrderRequest,
  handleVerifyPaymentRequest,
  getRazorpayCredentials,
} from "@/lib/razorpay.server";

describe("Razorpay Standard Web Checkout Integration Suite", () => {
  const TEST_KEY_ID = "rzp_test_U432l5NER9XQcH";
  const TEST_KEY_SECRET = "LI37Bc30RMn3QERr6aSqoKHK";

  beforeEach(() => {
    process.env["RAZORPAY_KEY_ID"] = TEST_KEY_ID;
    process.env["RAZORPAY_KEY_SECRET"] = TEST_KEY_SECRET;
  });

  describe("Credentials & Configuration", () => {
    it("loads key ID and secret from environment", () => {
      const creds = getRazorpayCredentials();
      expect(creds.keyId).toBe(TEST_KEY_ID);
      expect(creds.keySecret).toBe(TEST_KEY_SECRET);
    });
  });

  describe("STEP 1: Backend - Create Order (/api/create-order)", () => {
    it("rejects orders below minimum amount (100 paise / ₹1.00)", async () => {
      await expect(
        createRazorpayOrder({
          amount: 50, // 50 paise is below 100 paise
          currency: "INR",
        }),
      ).rejects.toThrow(/at least 100 paise/i);
    });

    it("rejects orders with negative or NaN amounts", async () => {
      await expect(
        createRazorpayOrder({
          amount: -100,
          currency: "INR",
        }),
      ).rejects.toThrow(/at least 100 paise/i);
    });

    it("creates an order and returns { order_id, amount, currency }", async () => {
      const result = await createRazorpayOrder({
        amount: 15000, // ₹150.00
        currency: "INR",
        receipt: "rcpt_unit_test_1",
      });

      expect(result).toBeDefined();
      expect(result.order_id).toMatch(/^order_/);
      expect(result.amount).toBe(15000);
      expect(result.currency).toBe("INR");
    });

    it("handles Web Fetch POST /api/create-order request correctly", async () => {
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 25000,
          currency: "INR",
        }),
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.order_id).toBeDefined();
      expect(json.amount).toBe(25000);
      expect(json.currency).toBe("INR");
    });

    it("returns HTTP 400 from /api/create-order when amount is invalid", async () => {
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 10,
        }),
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.error).toMatch(/at least 100 paise/i);
    });

    it("handles CORS OPTIONS preflight for /api/create-order", async () => {
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "OPTIONS",
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(204);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    });
  });

  describe("STEP 3: Backend - Verify Signature (/api/verify-payment)", () => {
    it("fails when missing required fields", () => {
      expect(() =>
        verifyRazorpaySignature({
          order_id: "order_123",
          payment_id: "",
          signature: "some_sig",
        }),
      ).toThrow(/Missing required fields/i);

      expect(() =>
        verifyRazorpaySignature({
          order_id: "",
          payment_id: "pay_123",
          signature: "some_sig",
        }),
      ).toThrow(/Missing required fields/i);

      expect(() =>
        verifyRazorpaySignature({
          order_id: "order_123",
          payment_id: "pay_123",
          signature: "",
        }),
      ).toThrow(/Missing required fields/i);
    });

    it("successfully verifies valid HMAC-SHA256 signature", () => {
      const orderId = "order_test_998877";
      const paymentId = "pay_test_445566";
      const validSignature = crypto
        .createHmac("sha256", TEST_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const res = verifyRazorpaySignature({
        order_id: orderId,
        payment_id: paymentId,
        signature: validSignature,
      });

      expect(res.success).toBe(true);
      expect(res.order_id).toBe(orderId);
      expect(res.payment_id).toBe(paymentId);
    });

    it("rejects forged or altered signatures with HTTP 400 error", () => {
      const orderId = "order_test_998877";
      const paymentId = "pay_test_445566";
      const invalidSignature = "deadbeef1234567890abcdefdeadbeef1234567890abcdefdeadbeef1234567890";

      expect(() =>
        verifyRazorpaySignature({
          order_id: orderId,
          payment_id: paymentId,
          signature: invalidSignature,
        }),
      ).toThrow(/Signature mismatch/i);
    });

    it("handles Web Fetch POST /api/verify-payment request on success", async () => {
      const orderId = "order_web_123";
      const paymentId = "pay_web_456";
      const validSignature = crypto
        .createHmac("sha256", TEST_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const req = new Request("http://localhost:5173/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          payment_id: paymentId,
          signature: validSignature,
        }),
      });

      const res = await handleVerifyPaymentRequest(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.order_id).toBe(orderId);
    });

    it("handles Web Fetch POST /api/verify-payment request on forged signature", async () => {
      const req = new Request("http://localhost:5173/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: "order_1",
          payment_id: "pay_1",
          signature: "forged_signature_hex_value_must_be_rejected_completely_by_server",
        }),
      });

      const res = await handleVerifyPaymentRequest(req);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/Signature mismatch/i);
    });
  });
});
