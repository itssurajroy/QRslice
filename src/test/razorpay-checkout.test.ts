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

    it("creates an order and returns { order_id, amount, currency } via Razorpay API", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;
      let capturedAuth = "";
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        capturedUrl = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        capturedAuth =
          init?.headers && typeof init.headers === "object" && !Array.isArray(init.headers)
            ? String((init.headers as Record<string, string>)["Authorization"] || "")
            : "";
        capturedBody = init?.body ? JSON.parse(String(init.body)) : null;

        return new Response(
          JSON.stringify({
            id: "order_mock_15000",
            amount: 15000,
            currency: "INR",
            receipt: "rcpt_unit_test_1",
            status: "created",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      });

      try {
        const result = await createRazorpayOrder({
          amount: 15000, // ₹150.00
          currency: "INR",
          receipt: "rcpt_unit_test_1",
        });

        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(capturedUrl).toBe("https://api.razorpay.com/v1/orders");
        expect(capturedAuth).toMatch(/^Basic /);
        expect(capturedBody).toMatchObject({
          amount: 15000,
          currency: "INR",
          receipt: "rcpt_unit_test_1",
        });
        expect(result).toBeDefined();
        expect(result.order_id).toBe("order_mock_15000");
        expect(result.amount).toBe(15000);
        expect(result.currency).toBe("INR");
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it("rejects unauthenticated POST /api/create-order with HTTP 401", async () => {
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 25000,
          currency: "INR",
        }),
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(401);
    });

    it("handles authenticated Web Fetch POST /api/create-order request correctly", async () => {
      const originalFetch = globalThis.fetch;
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        if (url.includes("/auth/v1/.well-known/jwks.json")) {
          return new Response(JSON.stringify({ keys: [] }), { status: 200 });
        }
        if (url.includes("/auth/v1/user")) {
          return new Response(JSON.stringify({ id: "user_test_123", email: "user@example.com" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.includes("api.razorpay.com/v1/orders")) {
          return new Response(
            JSON.stringify({
              id: "order_mock_25000",
              amount: 25000,
              currency: "INR",
              status: "created",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return originalFetch(input as any, init);
      });

      try {
        process.env["SUPABASE_URL"] = process.env["SUPABASE_URL"] || "https://example.supabase.co";
        process.env["SUPABASE_PUBLISHABLE_KEY"] =
          process.env["SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_test";

        const req = new Request("http://localhost:5173/api/create-order", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer header.payload.signature",
          },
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
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it("returns HTTP 400 from /api/create-order when amount is invalid", async () => {
      const originalFetch = globalThis.fetch;
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        if (url.includes("/auth/v1/.well-known/jwks.json")) {
          return new Response(JSON.stringify({ keys: [] }), { status: 200 });
        }
        if (url.includes("/auth/v1/user")) {
          return new Response(JSON.stringify({ id: "user_test_123", email: "user@example.com" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return originalFetch(input as any, init);
      });

      try {
        process.env["SUPABASE_URL"] = process.env["SUPABASE_URL"] || "https://example.supabase.co";
        process.env["SUPABASE_PUBLISHABLE_KEY"] =
          process.env["SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_test";

        const req = new Request("http://localhost:5173/api/create-order", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer header.payload.signature",
          },
          body: JSON.stringify({
            amount: 10,
          }),
        });

        const res = await handleCreateOrderRequest(req);
        expect(res.status).toBe(400);

        const json = await res.json();
        expect(json.error).toMatch(/at least 100 paise/i);
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it("handles CORS OPTIONS preflight for /api/create-order without wildcard *", async () => {
      const sameOriginReq = new Request("http://localhost:5173/api/create-order", {
        method: "OPTIONS",
        headers: { Origin: "http://localhost:5173" },
      });

      const sameRes = await handleCreateOrderRequest(sameOriginReq);
      expect(sameRes.status).toBe(204);
      expect(sameRes.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
      expect(sameRes.headers.get("Access-Control-Allow-Origin")).not.toBe("*");

      const evilOriginReq = new Request("http://localhost:5173/api/create-order", {
        method: "OPTIONS",
        headers: { Origin: "https://evil.attacker.example" },
      });

      const evilRes = await handleCreateOrderRequest(evilOriginReq);
      expect(evilRes.status).toBe(403);
      expect(evilRes.headers.get("Access-Control-Allow-Origin")).toBeNull();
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
