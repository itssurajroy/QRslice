import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import {
  getPlanPrice,
  verifyWebhookSignature,
  enforceProfileQuota,
  createCheckoutSessionCore,
  resolveWebhookPlanProvisioning,
  PLAN_PRICING,
  type BillingCycle,
  type SubscriptionPlan,
} from "@/lib/billing.functions";

describe("Phase 5: Subscription Billing, Checkout, and Administration Suite", () => {
  describe("1. Subscription Plan Pricing & INR Rates", () => {
    it("returns correct INR prices for Pro plan (₹149/mo, ₹1788/yr)", () => {
      expect(getPlanPrice("pro", "monthly")).toBe(149);
      expect(getPlanPrice("pro", "annual")).toBe(1788);
      expect(PLAN_PRICING.pro.monthlyAmount).toBe(149);
      expect(PLAN_PRICING.pro.annualAmount).toBe(1788);
      expect(PLAN_PRICING.pro.currency).toBe("INR");
    });

    it("returns correct INR prices for Business plan (₹299/mo, ₹3588/yr)", () => {
      expect(getPlanPrice("business", "monthly")).toBe(299);
      expect(getPlanPrice("business", "annual")).toBe(3588);
      expect(PLAN_PRICING.business.monthlyAmount).toBe(299);
      expect(PLAN_PRICING.business.annualAmount).toBe(3588);
      expect(PLAN_PRICING.business.currency).toBe("INR");
    });

    it("throws descriptive error for invalid plan or unsupported tier", () => {
      expect(() => getPlanPrice("enterprise" as any, "monthly")).toThrow(
        "Invalid plan: enterprise",
      );
      expect(() => getPlanPrice("free" as any, "monthly")).toThrow("Invalid plan: free");
    });
  });

  describe("2. Checkout Session Creation Intent Engine", () => {
    it("creates checkout session for Pro monthly with accurate payload", () => {
      const session = createCheckoutSessionCore({
        userId: "user-uuid-111",
        userEmail: "creator@example.com",
        userName: "Creator One",
        plan: "pro",
        billingCycle: "monthly",
        profileId: "profile-uuid-222",
      });

      expect(session.plan).toBe("pro");
      expect(session.billingCycle).toBe("monthly");
      expect(session.amount).toBe(149);
      expect(session.currency).toBe("INR");
      expect(session.sessionId).toMatch(/^cs_[0-9a-f]{16}$/);
      expect(session.orderId).toMatch(/^sub_[0-9a-f]{16}$/);
      expect(session.customer.email).toBe("creator@example.com");
      expect(session.customer.userId).toBe("user-uuid-111");
      expect(session.notes.profileId).toBe("profile-uuid-222");

      const start = new Date(session.currentPeriodStart);
      const end = new Date(session.currentPeriodEnd);
      expect(end.getTime()).toBeGreaterThan(start.getTime());
    });

    it("creates checkout session for Business annual with 1-year duration", () => {
      const session = createCheckoutSessionCore({
        userId: "user-uuid-333",
        userEmail: "agency@example.com",
        plan: "business",
        billingCycle: "annual",
      });

      expect(session.plan).toBe("business");
      expect(session.billingCycle).toBe("annual");
      expect(session.amount).toBe(3588);
      expect(session.currency).toBe("INR");

      const start = new Date(session.currentPeriodStart);
      const end = new Date(session.currentPeriodEnd);
      // Roughly 365 or 366 days
      const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBeGreaterThanOrEqual(365);
      expect(diffDays).toBeLessThanOrEqual(366);
    });

    it("rejects session creation with invalid cycle or plan", () => {
      expect(() =>
        createCheckoutSessionCore({
          userId: "user-1",
          plan: "vip" as any,
          billingCycle: "monthly",
        }),
      ).toThrow("Unsupported plan: vip");

      expect(() =>
        createCheckoutSessionCore({
          userId: "user-1",
          plan: "pro",
          billingCycle: "weekly" as any,
        }),
      ).toThrow("Unsupported billing cycle: weekly");
    });
  });

  describe("3. Webhook Cryptographic HMAC-SHA256 Signature Verification", () => {
    const testSecret = "webhook_secret_key_testing_32chars_len";

    it("verifies genuine Razorpay webhook signature successfully", () => {
      const payload = JSON.stringify({
        event: "subscription.charged",
        payload: {
          subscription: {
            entity: { id: "sub_12345", status: "active" },
          },
        },
      });

      const signature = crypto.createHmac("sha256", testSecret).update(payload).digest("hex");
      expect(verifyWebhookSignature(payload, signature, testSecret)).toBe(true);
    });

    it("rejects signature when payload was tampered in transit", () => {
      const payload = JSON.stringify({
        event: "subscription.charged",
        payload: {
          payment: { entity: { amount: 14000 } },
        },
      });

      const signature = crypto.createHmac("sha256", testSecret).update(payload).digest("hex");

      // Attacker tampers amount to ₹28000
      const tamperedPayload = JSON.stringify({
        event: "subscription.charged",
        payload: {
          payment: { entity: { amount: 28000 } },
        },
      });

      expect(verifyWebhookSignature(tamperedPayload, signature, testSecret)).toBe(false);
    });

    it("rejects signature signed with an incorrect secret key", () => {
      const payload = JSON.stringify({ event: "order.paid" });
      const badSecret = "wrong_secret_attacker_key_32chars_len";
      const signature = crypto.createHmac("sha256", badSecret).update(payload).digest("hex");

      expect(verifyWebhookSignature(payload, signature, testSecret)).toBe(false);
    });

    it("rejects empty or malformed inputs without throwing unexpected exceptions", () => {
      expect(verifyWebhookSignature("", "sig", testSecret)).toBe(false);
      expect(verifyWebhookSignature("payload", "", testSecret)).toBe(false);
      expect(verifyWebhookSignature(null as any, "sig", testSecret)).toBe(false);
      expect(verifyWebhookSignature("payload", null as any, testSecret)).toBe(false);
      expect(verifyWebhookSignature("payload", "invalid_length_hex", testSecret)).toBe(false);
    });
  });

  describe("4. Webhook Plan Provisioning & State Resolution", () => {
    it("provisions Pro subscription and activation state from subscription.activated", () => {
      const webhookData = {
        event: "subscription.activated",
        payload: {
          subscription: {
            entity: {
              id: "sub_rzp_999",
              customer_id: "cust_rzp_888",
              status: "active",
              notes: {
                userId: "user-456",
                profileId: "profile-789",
                plan: "pro",
                billingCycle: "monthly",
              },
            },
          },
        },
      };

      const result = resolveWebhookPlanProvisioning(webhookData);
      expect(result.isActivation).toBe(true);
      expect(result.isCancellation).toBe(false);
      expect(result.userId).toBe("user-456");
      expect(result.profileId).toBe("profile-789");
      expect(result.plan).toBe("pro");
      expect(result.billingCycle).toBe("monthly");
      expect(result.amountInr).toBe(149);
      expect(result.status).toBe("active");
      expect(result.gatewaySubscriptionId).toBe("sub_rzp_999");
    });

    it("provisions Business annual subscription from payment.captured", () => {
      const webhookData = {
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_rzp_777",
              order_id: "order_rzp_666",
              amount: 358800, // in paise = ₹3,588
              status: "captured",
              notes: {
                userId: "user-biz-1",
                plan: "business",
                billingCycle: "annual",
              },
            },
          },
        },
      };

      const result = resolveWebhookPlanProvisioning(webhookData);
      expect(result.isActivation).toBe(true);
      expect(result.plan).toBe("business");
      expect(result.billingCycle).toBe("annual");
      expect(result.amountInr).toBe(3588);
      expect(result.status).toBe("active");
    });

    it("resolves subscription.cancelled event and triggers cancellation status", () => {
      const webhookData = {
        event: "subscription.cancelled",
        payload: {
          subscription: {
            entity: {
              id: "sub_cancelled_1",
              status: "cancelled",
              notes: {
                userId: "user-cancelling",
                plan: "pro",
              },
            },
          },
        },
      };

      const result = resolveWebhookPlanProvisioning(webhookData);
      expect(result.isActivation).toBe(false);
      expect(result.isCancellation).toBe(true);
      expect(result.status).toBe("cancelled");
      expect(result.userId).toBe("user-cancelling");
    });

    it("defaults to pro plan and monthly cycle when notes are missing or partial", () => {
      const webhookData = {
        event: "order.paid",
        payload: {
          payment: {
            entity: {
              amount: 14900,
              notes: {
                userId: "user-partial",
              },
            },
          },
        },
      };

      const result = resolveWebhookPlanProvisioning(webhookData as any);
      expect(result.isActivation).toBe(true);
      expect(result.plan).toBe("pro");
      expect(result.billingCycle).toBe("monthly");
      expect(result.amountInr).toBe(149);
      expect(result.status).toBe("active");
    });
  });

  describe("5. Multi-Profile Quota Enforcement", () => {
    it("allows 1 profile for Free plan and rejects 2nd profile creation", () => {
      // 0 existing profiles: allowed
      const check0 = enforceProfileQuota("free", 0);
      expect(check0.allowed).toBe(true);
      expect(check0.maxAllowed).toBe(1);

      // 1 existing profile: rejected (quota reached)
      const check1 = enforceProfileQuota("free", 1);
      expect(check1.allowed).toBe(false);
      expect(check1.maxAllowed).toBe(1);
      expect(check1.error).toContain("Free and Pro plans allow only 1 profile");

      // 2 existing profiles: rejected
      const check2 = enforceProfileQuota(null, 2);
      expect(check2.allowed).toBe(false);
    });

    it("allows 1 profile for Pro plan and rejects 2nd profile creation", () => {
      const check0 = enforceProfileQuota("pro", 0);
      expect(check0.allowed).toBe(true);
      expect(check0.maxAllowed).toBe(1);

      const check1 = enforceProfileQuota("pro", 1);
      expect(check1.allowed).toBe(false);
      expect(check1.maxAllowed).toBe(1);
      expect(check1.error).toContain("Upgrade to Business to manage up to 3 profiles");
    });

    it("allows up to 3 profiles for Business plan users and rejects 4th", () => {
      // 0 existing: allowed
      expect(enforceProfileQuota("business", 0).allowed).toBe(true);
      // 1 existing: allowed
      expect(enforceProfileQuota("business", 1).allowed).toBe(true);
      // 2 existing: allowed
      expect(enforceProfileQuota("business", 2).allowed).toBe(true);

      // 3 existing: rejected (limit 3 reached)
      const check3 = enforceProfileQuota("business", 3);
      expect(check3.allowed).toBe(false);
      expect(check3.maxAllowed).toBe(3);
      expect(check3.error).toContain("maximum 3 profiles allowed");

      // 4 existing: rejected
      const check4 = enforceProfileQuota("business", 4);
      expect(check4.allowed).toBe(false);
    });
  });

  describe("6. Admin Revenue & Subscription Telemetry Calculations", () => {
    it("calculates accurate MRR & ARR from mixed monthly and annual subscriptions", () => {
      const mockSubscriptions = [
        // Pro monthly: ₹149/mo
        { plan: "pro", billing_cycle: "monthly", amount_inr: 149, status: "active" },
        // Pro annual: ₹1788/yr -> ₹149/mo
        { plan: "pro", billing_cycle: "annual", amount_inr: 1788, status: "active" },
        // Business monthly: ₹299/mo
        { plan: "business", billing_cycle: "monthly", amount_inr: 299, status: "active" },
        // Business annual: ₹3588/yr -> ₹299/mo
        { plan: "business", billing_cycle: "annual", amount_inr: 3588, status: "active" },
        // Cancelled subscription: should not contribute to MRR
        { plan: "business", billing_cycle: "monthly", amount_inr: 299, status: "cancelled" },
      ];

      const activeSubs = mockSubscriptions.filter((s) => s.status === "active");
      expect(activeSubs).toHaveLength(4);

      const mrr = activeSubs.reduce((sum, s) => {
        return sum + (s.billing_cycle === "annual" ? Math.round(s.amount_inr / 12) : s.amount_inr);
      }, 0);

      // 149 + 149 + 299 + 299 = 896 MRR
      expect(mrr).toBe(896);
      const arr = mrr * 12;
      // 896 * 12 = 10,752 ARR
      expect(arr).toBe(10752);
    });

    it("filters subscriptions by plan and status", () => {
      const mockSubs = [
        { id: "1", plan: "pro", status: "active" },
        { id: "2", plan: "pro", status: "cancelled" },
        { id: "3", plan: "business", status: "active" },
        { id: "4", plan: "business", status: "past_due" },
      ];

      const filterSubs = (plan: string, status: string) =>
        mockSubs.filter(
          (s) => (plan === "all" || s.plan === plan) && (status === "all" || s.status === status),
        );

      expect(filterSubs("all", "all")).toHaveLength(4);
      expect(filterSubs("pro", "all")).toHaveLength(2);
      expect(filterSubs("business", "active")).toHaveLength(1);
      expect(filterSubs("all", "past_due")).toHaveLength(1);
      expect(filterSubs("business", "cancelled")).toHaveLength(0);
    });
  });
});
