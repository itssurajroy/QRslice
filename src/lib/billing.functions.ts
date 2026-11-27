import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import crypto from "node:crypto";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { Subscription } from "@/lib/types";

export type BillingCycle = "monthly" | "annual";
export type SubscriptionPlan = "pro" | "business";

export interface PlanPricing {
  monthlyAmount: number;
  annualAmount: number;
  currency: string;
}

export const PLAN_PRICING: Record<SubscriptionPlan, PlanPricing> = {
  pro: {
    monthlyAmount: 149,
    annualAmount: 1788,
    currency: "INR",
  },
  business: {
    monthlyAmount: 299,
    annualAmount: 3588,
    currency: "INR",
  },
};

export function getPlanPrice(plan: SubscriptionPlan, cycle: BillingCycle): number {
  const pricing = PLAN_PRICING[plan];
  if (!pricing) {
    throw new Error(`Invalid plan: ${plan}`);
  }
  return cycle === "annual" ? pricing.annualAmount : pricing.monthlyAmount;
}

export function getWebhookSecret(): string {
  return (
    process.env["RAZORPAY_WEBHOOK_SECRET"] ||
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ||
    "qrslice_test_webhook_secret_key_32c"
  );
}

/**
 * Verifies cryptographic HMAC-SHA256 webhook signature with timing-safe comparison.
 */
export function verifyWebhookSignature(
  rawPayload: string,
  signature: string,
  secret?: string,
): boolean {
  if (
    !rawPayload ||
    !signature ||
    typeof rawPayload !== "string" ||
    typeof signature !== "string"
  ) {
    return false;
  }
  const activeSecret = secret || getWebhookSecret();
  try {
    const expectedSignature = crypto
      .createHmac("sha256", activeSecret)
      .update(rawPayload)
      .digest("hex");

    const expectedDigest = crypto
      .createHash("sha256")
      .update(Buffer.from(expectedSignature, "utf8"))
      .digest();
    const actualDigest = crypto
      .createHash("sha256")
      .update(Buffer.from(signature.trim().toLowerCase(), "utf8"))
      .digest();

    return crypto.timingSafeEqual(expectedDigest, actualDigest);
  } catch {
    return false;
  }
}

/**
 * Enforces multi-profile quotas: Business allows up to 3 profiles, Free/Pro allows 1.
 */
export function enforceProfileQuota(
  plan: string | null | undefined,
  existingProfilesCount: number,
): { allowed: boolean; maxAllowed: number; error?: string } {
  const maxAllowed = plan === "business" ? 3 : 1;
  if (existingProfilesCount >= maxAllowed) {
    return {
      allowed: false,
      maxAllowed,
      error:
        plan === "business"
          ? "Profile limit reached for Business plan (maximum 3 profiles allowed)."
          : "Free and Pro plans allow only 1 profile. Upgrade to Business to manage up to 3 profiles.",
    };
  }
  return {
    allowed: true,
    maxAllowed,
  };
}

export interface CreateCheckoutSessionInput {
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  profileId?: string;
  userId: string;
  userEmail?: string;
  userName?: string;
}

export interface CheckoutSessionResult {
  sessionId: string;
  orderId: string;
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  amount: number;
  currency: string;
  keyId: string;
  customer: {
    userId: string;
    email: string;
    name: string;
  };
  notes: {
    userId: string;
    profileId?: string;
    plan: SubscriptionPlan;
    billingCycle: BillingCycle;
  };
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: "created";
}

/**
 * Pure calculation logic for subscription checkout intent.
 */
export function createCheckoutSessionCore(
  input: CreateCheckoutSessionInput,
): CheckoutSessionResult {
  const { plan, billingCycle, profileId, userId, userEmail = "", userName = "" } = input;

  if (plan !== "pro" && plan !== "business") {
    throw new Error(`Unsupported plan: ${plan}. Must be 'pro' or 'business'.`);
  }
  if (billingCycle !== "monthly" && billingCycle !== "annual") {
    throw new Error(`Unsupported billing cycle: ${billingCycle}. Must be 'monthly' or 'annual'.`);
  }

  const amount = getPlanPrice(plan, billingCycle);
  const now = new Date();
  const periodEnd = new Date(now);
  if (billingCycle === "annual") {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  }

  const randomHex = crypto.randomBytes(8).toString("hex");
  const sessionId = `cs_${randomHex}`;
  const orderId = `sub_${randomHex}`;
  const keyId = process.env["RAZORPAY_KEY_ID"] || "rzp_test_qrslice_mock";

  return {
    sessionId,
    orderId,
    plan,
    billingCycle,
    amount,
    currency: "INR",
    keyId,
    customer: {
      userId,
      email: userEmail,
      name: userName,
    },
    notes: {
      userId,
      ...(profileId ? { profileId } : {}),
      plan,
      billingCycle,
    },
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: periodEnd.toISOString(),
    status: "created",
  };
}

export interface WebhookEventPayload {
  event: string;
  payload: {
    subscription?: {
      entity?: {
        id?: string;
        plan_id?: string;
        customer_id?: string;
        status?: string;
        current_start?: number;
        current_end?: number;
        notes?: Record<string, any>;
      };
    };
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        notes?: Record<string, any>;
      };
    };
  };
}

/**
 * Pure core for processing billing webhook event data and calculating state transitions.
 */
export function resolveWebhookPlanProvisioning(eventData: WebhookEventPayload) {
  const event = eventData.event;
  const subEntity = eventData.payload?.subscription?.entity;
  const payEntity = eventData.payload?.payment?.entity;

  const notes = subEntity?.notes || payEntity?.notes || {};
  const userId = notes.userId || notes.user_id;
  const profileId = notes.profileId || notes.profile_id;
  const rawPlan = notes.plan;
  const plan: SubscriptionPlan = rawPlan === "business" ? "business" : "pro";
  const billingCycle: BillingCycle = notes.billingCycle === "annual" ? "annual" : "monthly";

  const gatewaySubscriptionId = subEntity?.id || payEntity?.order_id || `sub_${Date.now()}`;
  const gatewayCustomerId = subEntity?.customer_id || null;
  const amountInr = payEntity?.amount ? payEntity.amount / 100 : getPlanPrice(plan, billingCycle);

  const isActivation =
    event === "subscription.activated" ||
    event === "subscription.charged" ||
    event === "payment.captured" ||
    event === "order.paid";

  const isCancellation =
    event === "subscription.cancelled" ||
    event === "subscription.halted" ||
    event === "subscription.expired";

  const now = new Date();
  const periodEnd = new Date(now);
  if (billingCycle === "annual") {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  }

  return {
    isActivation,
    isCancellation,
    userId,
    profileId,
    plan,
    billingCycle,
    gatewaySubscriptionId,
    gatewayCustomerId,
    amountInr,
    status: isActivation ? "active" : isCancellation ? "cancelled" : "past_due",
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: periodEnd.toISOString(),
  };
}

/**
 * Server Function: createCheckoutSession
 * Creates a subscription checkout session intent for INR plans.
 */
export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { plan: SubscriptionPlan; billingCycle: BillingCycle; profileId?: string }) => ({
    plan: d.plan,
    billingCycle: d.billingCycle,
    profileId: d.profileId ? String(d.profileId) : undefined,
  }))
  .handler(async ({ data, context }) => {
    if (data.profileId) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("id", data.profileId)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!profile) {
        throw new Error("Unauthorized or profile not found");
      }
    }
    return createCheckoutSessionCore({
      plan: data.plan,
      billingCycle: data.billingCycle,
      profileId: data.profileId,
      userId: context.userId,
      userEmail: context.claims.email,
      userName: (context.claims.user_metadata as any)?.full_name || "",
    });
  });

/**
 * Server Function: handleBillingWebhook
 * Verifies cryptographic HMAC-SHA256 webhook signature and provisions subscription/profile plans.
 */
export const handleBillingWebhook = createServerFn({ method: "POST" })
  .validator((d: { rawBody: string; signature?: string }) => d)
  .handler(async ({ data }) => {
    const request = getRequest();
    const signature = data.signature || request?.headers?.get("x-razorpay-signature") || "";

    const secret = getWebhookSecret();
    const isValid = verifyWebhookSignature(data.rawBody, signature, secret);

    if (!isValid) {
      throw new Error("Invalid webhook signature");
    }

    let parsed: WebhookEventPayload;
    try {
      parsed = JSON.parse(data.rawBody);
    } catch {
      throw new Error("Invalid webhook JSON payload");
    }

    const {
      isActivation,
      isCancellation,
      userId,
      profileId,
      plan,
      billingCycle,
      gatewaySubscriptionId,
      gatewayCustomerId,
      amountInr,
      status,
      currentPeriodStart,
      currentPeriodEnd,
    } = resolveWebhookPlanProvisioning(parsed);

    if (!userId) {
      return { received: true, ignored: "Missing userId in webhook notes" };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (isActivation) {
      let existingSubId: string | undefined;
      if (gatewaySubscriptionId) {
        const { data: existing } = await supabaseAdmin
          .from("subscriptions")
          .select("id")
          .eq("gateway_subscription_id", gatewaySubscriptionId)
          .maybeSingle();
        if (existing?.id) {
          existingSubId = existing.id;
        }
      }

      if (existingSubId) {
        await supabaseAdmin
          .from("subscriptions")
          .update({
            profile_id: profileId || null,
            plan,
            billing_cycle: billingCycle,
            gateway: "razorpay",
            gateway_customer_id: gatewayCustomerId,
            status: "active",
            amount_inr: amountInr,
            current_period_start: currentPeriodStart,
            current_period_end: currentPeriodEnd,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingSubId);
      } else {
        await supabaseAdmin.from("subscriptions").insert({
          user_id: userId,
          profile_id: profileId || null,
          plan,
          billing_cycle: billingCycle,
          gateway: "razorpay",
          gateway_subscription_id: gatewaySubscriptionId,
          gateway_customer_id: gatewayCustomerId,
          status: "active",
          amount_inr: amountInr,
          current_period_start: currentPeriodStart,
          current_period_end: currentPeriodEnd,
          updated_at: new Date().toISOString(),
        });
      }

      // Elevate profile(s) plan using supabaseAdmin service role
      if (profileId) {
        await supabaseAdmin
          .from("profiles")
          .update({ plan, updated_at: new Date().toISOString() })
          .eq("id", profileId);
      } else {
        await supabaseAdmin
          .from("profiles")
          .update({ plan, updated_at: new Date().toISOString() })
          .eq("user_id", userId);
      }
    } else if (isCancellation) {
      // Update subscription status to cancelled
      let cancelQuery = supabaseAdmin
        .from("subscriptions")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (gatewaySubscriptionId) {
        cancelQuery = cancelQuery.eq("gateway_subscription_id", gatewaySubscriptionId);
      }
      await cancelQuery;

      // Revert profiles to free if no other active subscription exists
      const { data: remainingSubs } = await supabaseAdmin
        .from("subscriptions")
        .select("plan")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1);

      const nextPlan = remainingSubs?.[0]?.plan || "free";

      await supabaseAdmin
        .from("profiles")
        .update({ plan: nextPlan, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
    }

    return { received: true, status };
  });

/**
 * Server Function: getSubscriptionStatus
 * Returns the creator's active subscription, renewal dates, and billing cycle.
 */
export const getSubscriptionStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId?: string } | undefined) => d || {})
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Fetch subscription rows
    const { data: subs, error } = await supabaseAdmin
      .from("subscriptions")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Billing] Failed to load subscription:", error);
    }

    const activeSub = subs?.find((s) => s.status === "active") || subs?.[0] || null;

    // Also check profile's current plan
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", context.userId)
      .order("created_at")
      .limit(1)
      .maybeSingle();

    const plan: SubscriptionPlan | "free" =
      activeSub?.status === "active" ? activeSub.plan : (profile?.plan as any) || "free";

    return {
      hasSubscription: !!activeSub && activeSub.status === "active",
      subscription: activeSub,
      plan,
      status: activeSub?.status || (plan !== "free" ? "active" : "none"),
      billingCycle: activeSub?.billing_cycle || (plan !== "free" ? "monthly" : null),
      renewalDate: activeSub?.current_period_end || null,
      amountInr: activeSub?.amount_inr || (plan === "business" ? 299 : plan === "pro" ? 149 : 0),
    };
  });

/**
 * Server Function: cancelSubscription
 * Allows creators to cancel their active plan.
 */
export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { subscriptionId?: string } | undefined) => d || {})
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("subscriptions")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", context.userId);

    if (data?.subscriptionId) {
      query = query.eq("id", data.subscriptionId);
    }

    const { error } = await query;
    if (error) {
      throw new Error("Could not cancel subscription. Please try again.");
    }

    // Check remaining active subscriptions before downgrading
    const { data: remainingSubs } = await supabaseAdmin
      .from("subscriptions")
      .select("plan")
      .eq("user_id", context.userId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1);

    const nextPlan = remainingSubs?.[0]?.plan || "free";

    await supabaseAdmin
      .from("profiles")
      .update({ plan: nextPlan, updated_at: new Date().toISOString() })
      .eq("user_id", context.userId);

    return {
      success: true,
      message: `Subscription cancelled successfully.${nextPlan === "free" ? " Your account has returned to Free." : ` Remaining active tier: ${nextPlan}.`}`,
    };
  });

/**
 * Server Function: confirmSubscriptionMock
 * Direct provisioning helper for seamless in-app upgrades in dev/demo/checkout environments.
 */
export const confirmSubscriptionMock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { plan: SubscriptionPlan; billingCycle: BillingCycle; profileId?: string }) => ({
    plan: d.plan,
    billingCycle: d.billingCycle,
    profileId: d.profileId ? String(d.profileId) : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Enforce profile ownership if profileId is specified
    if (data.profileId) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("id", data.profileId)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!profile) {
        throw new Error("Unauthorized or profile not found");
      }
    }

    const amount = getPlanPrice(data.plan, data.billingCycle);

    const now = new Date();
    const periodEnd = new Date(now);
    if (data.billingCycle === "annual") {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const gatewaySubId = `sub_${crypto.randomBytes(8).toString("hex")}`;
    const gatewayCustId = `cust_${crypto.randomBytes(6).toString("hex")}`;

    // 1. Insert/update subscription row
    const { data: sub, error: subError } = await supabaseAdmin
      .from("subscriptions")
      .insert({
        user_id: context.userId,
        profile_id: data.profileId || null,
        plan: data.plan,
        billing_cycle: data.billingCycle,
        gateway: "razorpay",
        gateway_subscription_id: gatewaySubId,
        gateway_customer_id: gatewayCustId,
        status: "active",
        amount_inr: amount,
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
      })
      .select()
      .single();

    if (subError) {
      console.error("[Billing] Failed to create subscription record:", subError);
    }

    // 2. Update profiles plan using service role
    if (data.profileId) {
      await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: new Date().toISOString() })
        .eq("id", data.profileId)
        .eq("user_id", context.userId);
    } else {
      await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: new Date().toISOString() })
        .eq("user_id", context.userId);
    }

    return {
      success: true,
      subscription: sub,
      plan: data.plan,
      amount,
      message: `Successfully upgraded to ${data.plan === "business" ? "Business" : "Pro"} plan!`,
    };
  });
