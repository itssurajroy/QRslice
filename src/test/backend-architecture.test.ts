import { describe, it, expect, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isValidUuid, escapeHtml, verifyRazorpayPaymentSignature } from "@/lib/store.functions";
import {
  handleHealthRequest,
  handleCreateOrderRequest,
  handleRazorpayWebhookRequest,
  createRazorpayOrder,
} from "@/lib/razorpay.server";

describe("Backend Architecture Hardening Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Fake fixtures only. Never paste real Razorpay test or live credentials here.
    process.env["RAZORPAY_KEY_ID"] = "rzp_test_fake_key_id_000";
    process.env["RAZORPAY_KEY_SECRET"] = "fake_test_key_secret_do_not_use";
    process.env["RAZORPAY_WEBHOOK_SECRET"] = "whsec_arch_test_secret";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("1. Input Safety, Injection Prevention & XSS Escaping", () => {
    it("validates UUIDs strictly to prevent PostgREST filter injection and cast crashes", () => {
      expect(isValidUuid("296c226d-987d-4842-a99c-338ffb1c2056")).toBe(true);
      expect(isValidUuid("creator-starter-kit")).toBe(false);
      expect(isValidUuid("foo,id.neq.bar")).toBe(false);
      expect(isValidUuid("")).toBe(false);
    });

    it("escapes HTML special characters in receipt emails to neutralize XSS", () => {
      const dirty = `<script>alert("xss")</script> & 'Bob'`;
      const clean = escapeHtml(dirty);
      expect(clean).not.toContain("<script>");
      expect(clean).toBe("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;Bob&#39;");
      expect(escapeHtml(null)).toBe("");
    });
  });

  describe("2. Fail-Closed Payment Signature Verification", () => {
    it("fails closed in non-test environments when key secret is missing even with order_test_ prefix", () => {
      delete process.env["RAZORPAY_KEY_SECRET"];
      delete process.env["RAZORPAY_SECRET"];
      process.env["NODE_ENV"] = "production";

      const result = verifyRazorpayPaymentSignature({
        orderId: "order_test_spoofed",
        paymentId: "pay_test_spoofed",
        signature: "any_sig",
      });

      expect(result).toBe(false);
    });

    it("rejects tampered signatures with configured secret", () => {
      const orderId = "order_real_123";
      const paymentId = "pay_real_456";
      const badSig = crypto.randomBytes(32).toString("hex");

      expect(
        verifyRazorpayPaymentSignature({
          orderId,
          paymentId,
          signature: badSig,
        }),
      ).toBe(false);
    });
  });

  describe("3. API Gateway Readiness, Payload Bounds & Secret Hygiene", () => {
    it("serves /api/health readiness JSON with no config detail and zero secrets", async () => {
      process.env["SUPABASE_URL"] = "https://example.supabase.co";
      process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";

      const res = handleHealthRequest("req-arch-001");
      expect(res.status).toBe(200);
      expect(res.headers.get("X-Request-Id")).toBe("req-arch-001");
      expect(res.headers.get("Cache-Control")).toBe("no-store");

      const text = await res.text();
      expect(text).not.toContain("LI37Bc30RMn3QERr6aSqoKHK");
      expect(text).not.toContain("whsec_arch_test_secret");

      const body = JSON.parse(text);
      expect(body.status).toBe("ok");
      // Health is intentionally minimal: unauthenticated callers get no
      // config fingerprint (which services are configured) at all.
      expect(Object.keys(body)).toEqual(["status"]);
      expect(body.services).toBeUndefined();
      expect(text).not.toContain("sb_publishable_test");
      expect(text).not.toContain("example.supabase.co");
    });

    it("rejects oversized /api/create-order bodies (>256KB) with HTTP 413", async () => {
      const hugeBody = "x".repeat(260 * 1024);
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: hugeBody,
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(413);
    });

    it("rejects oversized webhook payloads (>256KB) with HTTP 413", async () => {
      const hugeBody = "x".repeat(260 * 1024);
      const req = new Request("http://localhost:5173/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": "dummy",
        },
        body: hugeBody,
      });

      const res = await handleRazorpayWebhookRequest(req);
      expect(res.status).toBe(413);
    });

    it("does not expose raw upstream Razorpay error objects in /api/create-order error responses", async () => {
      delete process.env["RAZORPAY_KEY_SECRET"];
      const req = new Request("http://localhost:5173/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 15000 }),
      });

      const res = await handleCreateOrderRequest(req);
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.details).toBeUndefined();
      expect(json.error).toBeDefined();
    });

    it("validates minimum amount before hitting Razorpay API", async () => {
      await expect(createRazorpayOrder({ amount: 99 })).rejects.toThrow(/at least 100 paise/i);
    });
  });

  describe("4. Auth Middleware Enforcement & Migration Integrity", () => {
    it("enforces requireSupabaseAuth on all creator store, admin store, and analytics functions", () => {
      const storeSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/lib/store.functions.ts"),
        "utf8",
      );
      const publicSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/lib/public.functions.ts"),
        "utf8",
      );

      const protectedStoreFns = [
        "getPayoutSettings",
        "savePayoutSettings",
        "saveStoreProduct",
        "deleteStoreProduct",
        "saveDiscountCode",
        "deleteDiscountCode",
        "getStoreOrdersAndBalance",
        "requestStorePayout",
        "refundStoreOrder",
        "getAdminStoreData",
        "adminReviewPayoutSettings",
        "adminProcessPayoutRequest",
      ];

      for (const fnName of protectedStoreFns) {
        const idx = storeSrc.indexOf(`export const ${fnName} = createServerFn`);
        expect(idx).toBeGreaterThan(-1);
        const snippet = storeSrc.slice(idx, idx + 220);
        expect(snippet).toContain(".middleware([requireSupabaseAuth])");
      }

      for (const fnName of ["getCreatorAnalyticsCounts", "getCreatorEvents"]) {
        const idx = publicSrc.indexOf(`export const ${fnName} = createServerFn`);
        expect(idx).toBeGreaterThan(-1);
        const snippet = publicSrc.slice(idx, idx + 220);
        expect(snippet).toContain(".middleware([requireSupabaseAuth])");
      }
    });

    it("guards order fulfilment exactly-once in code (migrations live in Supabase, not this repo)", () => {
      // There is no drizzle/migrations directory in this repo: schema
      // migrations are applied in Supabase. What this repo must guarantee
      // is the code-level exactly-once guard that relies on the unique
      // constraint on razorpay_payment_id.
      const storeSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/lib/store.functions.ts"),
        "utf8",
      );

      // Lookup is keyed on the Razorpay order id.
      expect(storeSrc).toContain('.eq("razorpay_order_id", params.razorpayOrderId)');
      // Already-paid orders short-circuit instead of fulfilling twice.
      expect(storeSrc).toContain('order.status === "paid" || order.status === "fulfilled"');
      expect(storeSrc).toContain("alreadyFulfilled: true");
      // Atomic pending -> paid transition: only one worker can win.
      expect(storeSrc).toContain('.eq("status", "pending")');
      // A concurrent unique-violation (23505) is treated as idempotent,
      // not as a second fulfilment or a hard failure for the buyer.
      expect(storeSrc).toContain('updateErr.code === "23505"');
    });
  });
});
