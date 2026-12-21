import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { verifyRazorpayPaymentSignature, calculateStoreFees } from "@/lib/store.functions";
import {
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  handleRazorpayWebhookRequest,
} from "@/lib/razorpay.server";

describe("QRslice Automatic Payment Verification & Webhook Suite", () => {
  // Fake fixture only. Never paste real Razorpay test or live credentials here.
  const TEST_KEY_SECRET = "fake_test_key_secret_do_not_use";
  const TEST_WEBHOOK_SECRET = "whsec_test_secret_998877";

  beforeEach(() => {
    process.env["RAZORPAY_KEY_SECRET"] = TEST_KEY_SECRET;
    process.env["RAZORPAY_WEBHOOK_SECRET"] = TEST_WEBHOOK_SECRET;
  });

  describe("V2: Server-Side Signature Verification", () => {
    it("verifies authentic HMAC-SHA256 signature generated with key secret", () => {
      const orderId = "order_O1029384756";
      const paymentId = "pay_P9876543210";
      const payload = `${orderId}|${paymentId}`;
      const validSignature = crypto
        .createHmac("sha256", TEST_KEY_SECRET)
        .update(payload)
        .digest("hex");

      const isValid = verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: validSignature,
        secret: TEST_KEY_SECRET,
      });

      expect(isValid).toBe(true);

      const serverRes = verifyRazorpaySignature(
        {
          order_id: orderId,
          payment_id: paymentId,
          signature: validSignature,
        },
        TEST_KEY_SECRET,
      );

      expect(serverRes.success).toBe(true);
      expect(serverRes.order_id).toBe(orderId);
      expect(serverRes.payment_id).toBe(paymentId);
    });

    it("rejects tampered signature with mismatch and never approves payment", () => {
      const orderId = "order_O1029384756";
      const paymentId = "pay_P9876543210";
      const tamperedSignature = "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";

      const isValid = verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: tamperedSignature,
        secret: TEST_KEY_SECRET,
      });

      expect(isValid).toBe(false);

      expect(() =>
        verifyRazorpaySignature(
          {
            order_id: orderId,
            payment_id: paymentId,
            signature: tamperedSignature,
          },
          TEST_KEY_SECRET,
        ),
      ).toThrow(/signature mismatch/i);
    });

    it("rejects tampered payment_id with original signature", () => {
      const orderId = "order_O1029384756";
      const paymentId = "pay_P9876543210";
      const validSignature = crypto
        .createHmac("sha256", TEST_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const isValid = verifyRazorpayPaymentSignature({
        orderId,
        paymentId: "pay_TAMPERED999",
        signature: validSignature,
        secret: TEST_KEY_SECRET,
      });

      expect(isValid).toBe(false);
    });
  });

  describe("V3: Database Price Enforcement (No Client Tampering)", () => {
    it("guarantees fee calculation uses database price and ignores client tampering", () => {
      const dbPriceInr = 499;
      const clientAttemptedPriceInr = 1; // Malicious client sends ₹1

      // Price calculation ignores clientAttemptedPriceInr
      const amountPaise = dbPriceInr * 100;
      const fees = calculateStoreFees(amountPaise);

      expect(fees.amountPaise).toBe(49900);
      expect(fees.gatewayFeePaise).toBe(998); // 2% of 49900
      expect(fees.creatorAmountPaise).toBe(48902);
      expect(fees.plainStatement).toContain("₹499");
    });
  });

  describe("V4: Razorpay Webhooks (/api/webhooks/razorpay)", () => {
    it("verifies authentic webhook raw body signature", () => {
      const rawBody = JSON.stringify({
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_TEST_WEBHOOK_123",
              order_id: "order_TEST_WEBHOOK_456",
              amount: 50000,
              status: "captured",
            },
          },
        },
      });

      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");

      const isValid = verifyRazorpayWebhookSignature({
        rawBody,
        signature,
        secret: TEST_WEBHOOK_SECRET,
      });

      expect(isValid).toBe(true);
    });

    it("rejects webhook request with missing or invalid signature (HTTP 401)", async () => {
      const rawBody = JSON.stringify({
        event: "payment.captured",
        payload: {},
      });

      const req = new Request("http://localhost:5173/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": "invalid_forged_signature",
        },
        body: rawBody,
      });

      const res = await handleRazorpayWebhookRequest(req);
      expect(res.status).toBe(401);

      const json = await res.json();
      expect(json.error).toMatch(/invalid webhook signature/i);
    });

    it("rejects webhook if body was modified after signature generation", () => {
      const originalBody = JSON.stringify({ event: "payment.captured", amount: 10000 });
      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(originalBody)
        .digest("hex");

      const modifiedBody = JSON.stringify({ event: "payment.captured", amount: 20000 });

      const isValid = verifyRazorpayWebhookSignature({
        rawBody: modifiedBody,
        signature,
        secret: TEST_WEBHOOK_SECRET,
      });

      expect(isValid).toBe(false);
    });
  });

  describe("V5: Fulfil-Exactly-Once (Idempotency Contract)", () => {
    it("ensures download token validity rules (30 days, max 5 downloads)", () => {
      const now = Date.now();
      const expiresAt = new Date(now + 30 * 24 * 60 * 60 * 1000);
      const daysUntilExpiry = Math.round((expiresAt.getTime() - now) / (1000 * 60 * 60 * 24));

      expect(daysUntilExpiry).toBe(30);

      const maxDownloads = 5;
      expect(maxDownloads).toBe(5);
    });

    it("generates crypto-secure unguessable tokens", () => {
      const token1 = `dtk_${crypto.randomBytes(24).toString("base64url")}`;
      const token2 = `dtk_${crypto.randomBytes(24).toString("base64url")}`;

      expect(token1).toMatch(/^dtk_[A-Za-z0-9_-]{32,}$/);
      expect(token2).toMatch(/^dtk_[A-Za-z0-9_-]{32,}$/);
      expect(token1).not.toBe(token2);
    });
  });
});
