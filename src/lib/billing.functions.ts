import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  PLAN_PRICING,
  getPlanPrice as getCanonicalPlanPrice,
  type BillingCycle,
  type PlanPricing,
  type SubscriptionPlan,
} from "@/lib/plans";

export { PLAN_PRICING };
export type { BillingCycle, PlanPricing, SubscriptionPlan };

export function getPlanPrice(plan: SubscriptionPlan, cycle: BillingCycle = "monthly"): number {
  if (plan !== "pro" && plan !== "business") {
    throw new Error(`Invalid plan: ${String(plan)}`);
  }
  return getCanonicalPlanPrice(plan, cycle);
}

// ============================================================================
// Pure-JS Web-Compatible SHA-256 / HMAC-SHA256 & Constant-Time Helpers
// (Zero node:crypto imports so Vite client/SSR/Cloudflare Worker bundles stay clean)
// ============================================================================

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15]!;
      const w2 = w[i - 2]!;
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => ov.setUint32(idx * 4, val, false));
  return out;
}

function hmacSha256Hex(secret: string, message: string): string {
  const enc = new TextEncoder();
  let key: Uint8Array = enc.encode(secret);
  if (key.length > 64) key = sha256Bytes(key);
  const oPad = new Uint8Array(64);
  const iPad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const b = i < key.length ? key[i]! : 0;
    oPad[i] = b ^ 0x5c;
    iPad[i] = b ^ 0x36;
  }
  const msgBytes = enc.encode(message);
  const inner = new Uint8Array(64 + msgBytes.length);
  inner.set(iPad);
  inner.set(msgBytes, 64);
  const innerHash = sha256Bytes(inner);
  const outer = new Uint8Array(64 + 32);
  outer.set(oPad);
  outer.set(innerHash, 64);
  const digest = sha256Bytes(outer);
  return Array.from(digest, (x) => x.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqualStrings(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ha = sha256Bytes(enc.encode(a));
  const hb = sha256Bytes(enc.encode(b));
  let diff = 0;
  for (let i = 0; i < 32; i++) {
    diff |= ha[i]! ^ hb[i]!;
  }
  return diff === 0;
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getWebhookSecret(overrideSecret?: string): string {
  if (overrideSecret) return overrideSecret;
  return (
    process.env["RAZORPAY_WEBHOOK_SECRET"] ||
    process.env["RAZORPAY_KEY_SECRET"] ||
    process.env["RAZORPAY_SECRET"] ||
    ""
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
  const activeSecret = getWebhookSecret(secret);
  if (!activeSecret) {
    return false;
  }
  try {
    const expectedSignature = hmacSha256Hex(activeSecret, rawPayload);
    return constantTimeEqualStrings(expectedSignature, signature.trim().toLowerCase());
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

  const hex = randomHex(8);
  const sessionId = `cs_${hex}`;
  const orderId = `sub_${hex}`;
  const keyId = process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"] || "";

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
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        currency?: string;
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
  const orderEntity = eventData.payload?.order?.entity;

  const hasKeys = (obj: unknown): obj is Record<string, any> =>
    Boolean(obj && typeof obj === "object" && Object.keys(obj).length > 0);
  const notes =
    (hasKeys(subEntity?.notes) ? subEntity?.notes : null) ||
    (hasKeys(payEntity?.notes) ? payEntity?.notes : null) ||
    (hasKeys(orderEntity?.notes) ? orderEntity?.notes : null) ||
    {};
  const userId = notes.userId || notes.user_id;
  const profileId = notes.profileId || notes.profile_id;
  const rawPlan = notes.plan;
  const plan: SubscriptionPlan = rawPlan === "business" ? "business" : "pro";
  const billingCycle: BillingCycle = notes.billingCycle === "annual" ? "annual" : "monthly";

  const gatewaySubscriptionId =
    subEntity?.id || payEntity?.order_id || orderEntity?.id || `sub_${Date.now()}`;
  const gatewayCustomerId = subEntity?.customer_id || null;
  const rawEntityAmountPaise =
    typeof payEntity?.amount === "number"
      ? payEntity.amount
      : typeof orderEntity?.amount === "number"
        ? orderEntity.amount
        : undefined;
  const amountInr =
    rawEntityAmountPaise !== undefined
      ? rawEntityAmountPaise / 100
      : getPlanPrice(plan, billingCycle);

  const isActivation =
    event === "subscription.activated" ||
    event === "subscription.charged" ||
    event === "payment.captured" ||
    event === "order.paid";

  const isCancellation =
    event === "subscription.cancelled" ||
    event === "subscription.halted" ||
    event === "subscription.expired";

  const isPause = event === "subscription.paused";

  const now = subEntity?.current_start ? new Date(subEntity.current_start * 1000) : new Date();
  const periodEnd = subEntity?.current_end
    ? new Date(subEntity.current_end * 1000)
    : (() => {
        const end = new Date(now);
        if (billingCycle === "annual") {
          end.setFullYear(end.getFullYear() + 1);
        } else {
          end.setMonth(end.getMonth() + 1);
        }
        return end;
      })();

  const status: "active" | "cancelled" | "past_due" = isActivation
    ? "active"
    : isCancellation
      ? "cancelled"
      : isPause
        ? "past_due"
        : "past_due";

  return {
    isActivation,
    isCancellation,
    isPause,
    userId,
    profileId,
    plan,
    billingCycle,
    gatewaySubscriptionId,
    gatewayCustomerId,
    amountInr,
    status,
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: periodEnd.toISOString(),
  };
}

/**
 * Shared idempotent DB synchronization helper for subscription webhook events.
 * Used by both `handleBillingWebhook` server function and `/api/webhooks/razorpay` route.
 */
export async function syncSubscriptionWebhookCore(parsed: WebhookEventPayload): Promise<{
  received: boolean;
  ignored?: string;
  status?: string;
}> {
  const subEntity = parsed.payload?.subscription?.entity;
  const payEntity = parsed.payload?.payment?.entity;
  const orderEntity = parsed.payload?.order?.entity;

  if (
    subEntity?.notes?.purpose === "sandbox_tool" ||
    payEntity?.notes?.purpose === "sandbox_tool" ||
    orderEntity?.notes?.purpose === "sandbox_tool"
  ) {
    return { received: true, ignored: "Sandbox tool order cannot provision subscriptions" };
  }

  const {
    isActivation,
    isCancellation,
    isPause,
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

  if (isActivation) {
    const expectedPriceInr = getPlanPrice(plan, billingCycle);
    const requiresPaymentOrOrderAmount =
      parsed.event === "payment.captured" || parsed.event === "order.paid";

    if (parsed.event === "payment.captured") {
      if (
        !payEntity ||
        typeof payEntity.amount !== "number" ||
        !Number.isFinite(payEntity.amount)
      ) {
        return {
          received: true,
          ignored: "Missing or invalid payment amount",
        };
      }
    }

    if (parsed.event === "order.paid") {
      if (!orderEntity && !payEntity) {
        return {
          received: true,
          ignored: "Missing order/payment entity in order.paid webhook",
        };
      }
      if (
        orderEntity &&
        (typeof orderEntity.amount !== "number" || !Number.isFinite(orderEntity.amount))
      ) {
        return {
          received: true,
          ignored: "Missing or invalid order amount",
        };
      }
    }

    if (payEntity) {
      if (payEntity.currency !== undefined) {
        const payCurrency = String(payEntity.currency).trim().toUpperCase();
        if (payCurrency !== "INR") {
          return {
            received: true,
            ignored: `Non-INR payment currency: ${payCurrency || "empty"}`,
          };
        }
      }
      if (requiresPaymentOrOrderAmount || payEntity.amount !== undefined) {
        if (typeof payEntity.amount !== "number" || !Number.isFinite(payEntity.amount)) {
          return {
            received: true,
            ignored: "Missing or invalid payment amount",
          };
        }
        const payAmountInr = payEntity.amount / 100;
        if (payAmountInr < expectedPriceInr) {
          return {
            received: true,
            ignored: `Underpaid payment amount: ${payAmountInr} INR < ${expectedPriceInr} INR`,
          };
        }
      }
    }

    if (orderEntity) {
      if (orderEntity.currency !== undefined) {
        const orderCurrency = String(orderEntity.currency).trim().toUpperCase();
        if (orderCurrency !== "INR") {
          return {
            received: true,
            ignored: `Non-INR order currency: ${orderCurrency || "empty"}`,
          };
        }
      }
      if (requiresPaymentOrOrderAmount || orderEntity.amount !== undefined) {
        if (typeof orderEntity.amount !== "number" || !Number.isFinite(orderEntity.amount)) {
          return {
            received: true,
            ignored: "Missing or invalid order amount",
          };
        }
        const orderAmountInr = orderEntity.amount / 100;
        if (orderAmountInr < expectedPriceInr) {
          return {
            received: true,
            ignored: `Underpaid order amount: ${orderAmountInr} INR < ${expectedPriceInr} INR`,
          };
        }
      }
    }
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

    if (profileId) {
      await supabaseAdmin
        .from("profiles")
        .update({ plan, updated_at: new Date().toISOString() })
        .eq("id", profileId)
        .eq("user_id", userId);
    } else {
      await supabaseAdmin
        .from("profiles")
        .update({ plan, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
    }
  } else if (isCancellation || isPause) {
    const nextSubStatus = isCancellation ? "cancelled" : "past_due";
    let updateQuery = supabaseAdmin
      .from("subscriptions")
      .update({
        status: nextSubStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (gatewaySubscriptionId) {
      updateQuery = updateQuery.eq("gateway_subscription_id", gatewaySubscriptionId);
    }
    await updateQuery;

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
}

// Bounded in-memory intent registry for verifying subscription checkout order parameters
interface SubscriptionOrderIntent {
  userId: string;
  profileId?: string;
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  amountInr: number;
  amountPaise: number;
  sandbox: boolean;
  createdAt: number;
}

const MAX_INTENT_CACHE = 500;
const subscriptionOrderIntents = new Map<string, SubscriptionOrderIntent>();

function recordSubscriptionIntent(orderId: string, intent: SubscriptionOrderIntent): void {
  if (subscriptionOrderIntents.size >= MAX_INTENT_CACHE) {
    const oldestKey = subscriptionOrderIntents.keys().next().value;
    if (oldestKey) subscriptionOrderIntents.delete(oldestKey);
  }
  subscriptionOrderIntents.set(orderId, intent);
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
 * Server Function: createSubscriptionOrder
 * Creates a server-side Razorpay order (or sandbox order only in non-prod sandbox mode)
 * for subscription plan upgrades.
 */
export const createSubscriptionOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { plan: SubscriptionPlan; billingCycle: BillingCycle; profileId?: string }) => {
    if (d.plan !== "pro" && d.plan !== "business") {
      throw new Error(`Unsupported plan: ${String(d.plan)}. Must be 'pro' or 'business'.`);
    }
    if (d.billingCycle !== "monthly" && d.billingCycle !== "annual") {
      throw new Error(`Unsupported billing cycle: ${String(d.billingCycle)}.`);
    }
    return {
      plan: d.plan,
      billingCycle: d.billingCycle,
      profileId: d.profileId ? String(d.profileId).trim() : undefined,
    };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRow } = await supabaseAdmin
      .from("user_roles")
      .select("suspended")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (roleRow?.suspended) {
      throw new Error("Unauthorized (403): Account is suspended.");
    }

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

    const amountInr = getPlanPrice(data.plan, data.billingCycle);
    const amountPaise = amountInr * 100;

    const { getRazorpayCredentials, createRazorpayOrder } = await import("./razorpay.server");
    const { keyId, keySecret } = getRazorpayCredentials();

    const isProduction = process.env["NODE_ENV"] === "production";
    const isSandboxEnabled =
      !isProduction &&
      (process.env["ALLOW_MOCK_BILLING"] === "true" ||
        process.env["ENABLE_SANDBOX_PAYMENTS"] === "true" ||
        process.env["NODE_ENV"] === "test");

    if (keyId && keySecret) {
      const rzpOrder = await createRazorpayOrder({
        amount: amountPaise,
        currency: "INR",
        receipt: `sub_${randomHex(6)}`,
        notes: {
          type: "subscription",
          userId: context.userId,
          ...(data.profileId ? { profileId: data.profileId } : {}),
          plan: data.plan,
          billingCycle: data.billingCycle,
        },
      });

      recordSubscriptionIntent(rzpOrder.order_id, {
        userId: context.userId,
        profileId: data.profileId,
        plan: data.plan,
        billingCycle: data.billingCycle,
        amountInr,
        amountPaise,
        sandbox: false,
        createdAt: Date.now(),
      });

      return {
        sandbox: false,
        orderId: rzpOrder.order_id,
        amountInr,
        amountPaise: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId,
        plan: data.plan,
        billingCycle: data.billingCycle,
        profileId: data.profileId,
        customer: {
          userId: context.userId,
          email: context.claims.email || "",
          name: (context.claims.user_metadata as any)?.full_name || "",
        },
      };
    }

    if (isSandboxEnabled) {
      const sandboxOrderId = `order_sandbox_${randomHex(8)}`;
      recordSubscriptionIntent(sandboxOrderId, {
        userId: context.userId,
        profileId: data.profileId,
        plan: data.plan,
        billingCycle: data.billingCycle,
        amountInr,
        amountPaise,
        sandbox: true,
        createdAt: Date.now(),
      });

      return {
        sandbox: true,
        orderId: sandboxOrderId,
        amountInr,
        amountPaise,
        currency: "INR",
        keyId: keyId || "rzp_test_sandbox",
        plan: data.plan,
        billingCycle: data.billingCycle,
        profileId: data.profileId,
        customer: {
          userId: context.userId,
          email: context.claims.email || "",
          name: (context.claims.user_metadata as any)?.full_name || "",
        },
      };
    }

    throw new Error("Razorpay billing is not configured on the server.");
  });

/**
 * Server Function: verifySubscriptionPayment
 * Cryptographically verifies Razorpay HMAC-SHA256 payment signature + amount/plan/userId binding
 * before activating `subscriptions` and elevating `profiles.plan`.
 */
export const verifySubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      plan: SubscriptionPlan;
      billingCycle: BillingCycle;
      profileId?: string;
      amountInr?: number;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature?: string;
    }) => {
      if (d.plan !== "pro" && d.plan !== "business") {
        throw new Error(`Unsupported plan: ${String(d.plan)}.`);
      }
      if (d.billingCycle !== "monthly" && d.billingCycle !== "annual") {
        throw new Error(`Unsupported billing cycle: ${String(d.billingCycle)}.`);
      }
      const razorpayOrderId = String(d.razorpayOrderId ?? "").trim();
      const razorpayPaymentId = String(d.razorpayPaymentId ?? "").trim();
      if (!razorpayOrderId || !razorpayPaymentId) {
        throw new Error("Missing Razorpay order ID or payment ID.");
      }
      return {
        plan: d.plan,
        billingCycle: d.billingCycle,
        profileId: d.profileId ? String(d.profileId).trim() : undefined,
        amountInr: d.amountInr !== undefined ? Number(d.amountInr) : undefined,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature: d.razorpaySignature ? String(d.razorpaySignature).trim() : undefined,
      };
    },
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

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

    const expectedAmountInr = getPlanPrice(data.plan, data.billingCycle);
    const expectedAmountPaise = expectedAmountInr * 100;

    if (data.amountInr !== undefined && Math.round(data.amountInr) !== expectedAmountInr) {
      throw new Error("Payment amount does not match selected plan pricing.");
    }

    const isProduction = process.env["NODE_ENV"] === "production";
    const isSandboxEnabled =
      !isProduction &&
      (process.env["ALLOW_MOCK_BILLING"] === "true" ||
        process.env["ENABLE_SANDBOX_PAYMENTS"] === "true" ||
        process.env["NODE_ENV"] === "test");

    const isSandboxOrder = data.razorpayOrderId.startsWith("order_sandbox_");

    const intent = subscriptionOrderIntents.get(data.razorpayOrderId);
    if (intent) {
      if (
        intent.userId !== context.userId ||
        intent.plan !== data.plan ||
        intent.billingCycle !== data.billingCycle ||
        intent.amountInr !== expectedAmountInr ||
        intent.amountPaise !== expectedAmountPaise ||
        (intent.profileId && data.profileId && intent.profileId !== data.profileId) ||
        (!isSandboxOrder && intent.sandbox)
      ) {
        throw new Error("Unauthorized (403): Order intent does not match account or plan.");
      }
    }

    if (isSandboxOrder) {
      if (!isSandboxEnabled) {
        throw new Error("Unauthorized (403): Sandbox subscription payments are disabled.");
      }
      if (!intent || !intent.sandbox) {
        throw new Error("Unauthorized (403): Invalid or missing sandbox order intent.");
      }
    } else {
      const { verifyRazorpaySignature, fetchRazorpayOrderStatus } =
        await import("./razorpay.server");

      // 1. Cryptographic HMAC-SHA256 verification (timing-safe)
      verifyRazorpaySignature({
        order_id: data.razorpayOrderId,
        payment_id: data.razorpayPaymentId,
        signature: data.razorpaySignature,
      });

      // 2. Cross-check Razorpay remote order metadata (fail closed if neither intent nor remoteOrder confirms)
      const remoteOrder = await fetchRazorpayOrderStatus(data.razorpayOrderId);

      const intentConfirmed = Boolean(
        intent &&
        !intent.sandbox &&
        intent.userId === context.userId &&
        intent.plan === data.plan &&
        intent.billingCycle === data.billingCycle &&
        intent.amountInr === expectedAmountInr &&
        intent.amountPaise === expectedAmountPaise,
      );

      let remoteOrderConfirmed = false;
      if (remoteOrder) {
        if (remoteOrder.notes?.purpose === "sandbox_tool") {
          throw new Error("Unauthorized (403): Sandbox tool orders cannot activate subscriptions.");
        }
        if (remoteOrder.amount !== expectedAmountPaise || remoteOrder.currency !== "INR") {
          throw new Error("Order amount or currency mismatch on payment gateway.");
        }
        const remoteUserId = remoteOrder.notes?.userId || remoteOrder.notes?.user_id;
        if (remoteUserId && remoteUserId !== context.userId) {
          throw new Error("Unauthorized (403): Order belongs to a different user.");
        }
        if (remoteOrder.notes?.plan && remoteOrder.notes.plan !== data.plan) {
          throw new Error("Order plan mismatch on payment gateway.");
        }
        if (
          remoteOrder.notes?.billingCycle &&
          remoteOrder.notes.billingCycle !== data.billingCycle
        ) {
          throw new Error("Order billing cycle mismatch on payment gateway.");
        }

        remoteOrderConfirmed = Boolean(
          remoteOrder.amount === expectedAmountPaise &&
          remoteOrder.currency === "INR" &&
          remoteUserId === context.userId &&
          remoteOrder.notes?.plan === data.plan &&
          remoteOrder.notes?.billingCycle === data.billingCycle &&
          remoteOrder.notes?.purpose !== "sandbox_tool",
        );
      }

      if (!intentConfirmed && !remoteOrderConfirmed) {
        throw new Error("Unauthorized (403): Unable to verify order amount, plan, and ownership.");
      }
    }

    const now = new Date();
    const periodEnd = new Date(now);
    if (data.billingCycle === "annual") {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    // Idempotent activation keyed on gateway_subscription_id = razorpayOrderId
    const { data: existing } = await supabaseAdmin
      .from("subscriptions")
      .select("*")
      .eq("gateway_subscription_id", data.razorpayOrderId)
      .maybeSingle();

    let sub = existing;
    if (!sub) {
      const { data: inserted, error: subErr } = await supabaseAdmin
        .from("subscriptions")
        .insert({
          user_id: context.userId,
          profile_id: data.profileId || null,
          plan: data.plan,
          billing_cycle: data.billingCycle,
          gateway: "razorpay",
          gateway_subscription_id: data.razorpayOrderId,
          gateway_customer_id: data.razorpayPaymentId,
          status: "active",
          amount_inr: expectedAmountInr,
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        })
        .select()
        .single();

      if (subErr) {
        console.error("[Billing] Failed to create subscription record:", subErr);
      }
      sub = inserted;
    } else if (sub.user_id !== context.userId) {
      throw new Error("Unauthorized (403): Subscription order belongs to another account.");
    }

    // Elevate profile(s) plan using service role
    if (data.profileId) {
      await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: now.toISOString() })
        .eq("id", data.profileId)
        .eq("user_id", context.userId);
    } else {
      await supabaseAdmin
        .from("profiles")
        .update({ plan: data.plan, updated_at: now.toISOString() })
        .eq("user_id", context.userId);
    }

    subscriptionOrderIntents.delete(data.razorpayOrderId);

    return {
      success: true,
      subscription: sub,
      plan: data.plan,
      amount: expectedAmountInr,
      message: `Successfully upgraded to ${data.plan === "business" ? "Business" : "Pro"} plan!`,
    };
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
    if (!secret) {
      throw new Error("Webhook secret is not configured on the server.");
    }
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

    return await syncSubscriptionWebhookCore(parsed);
  });

/**
 * Server Function: getSubscriptionStatus
 * Returns the creator's active subscription, renewal dates, and billing cycle.
 */
export const getSubscriptionStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId?: string } | undefined) => d || {})
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: subs, error } = await supabaseAdmin
      .from("subscriptions")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Billing] Failed to load subscription:", error);
    }

    const activeSub = subs?.find((s) => s.status === "active") || subs?.[0] || null;

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", context.userId)
      .order("created_at")
      .limit(1)
      .maybeSingle();

    const plan: SubscriptionPlan | "free" =
      activeSub?.status === "active" ? activeSub.plan : (profile?.plan as any) || "free";

    const cycle: BillingCycle = activeSub?.billing_cycle === "annual" ? "annual" : "monthly";

    return {
      hasSubscription: !!activeSub && activeSub.status === "active",
      subscription: activeSub,
      plan,
      status: activeSub?.status || (plan !== "free" ? "active" : "none"),
      billingCycle: activeSub?.billing_cycle || (plan !== "free" ? "monthly" : null),
      renewalDate: activeSub?.current_period_end || null,
      amountInr: activeSub?.amount_inr || (plan === "free" ? 0 : getPlanPrice(plan, cycle)),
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
 * Strictly gated to explicit non-production sandbox mode (`ALLOW_MOCK_BILLING === "true"` and `NODE_ENV !== "production"`).
 * Throws Unauthorized (403) in all other environments.
 */
export const confirmSubscriptionMock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { plan: SubscriptionPlan; billingCycle: BillingCycle; profileId?: string }) => ({
    plan: d.plan,
    billingCycle: d.billingCycle,
    profileId: d.profileId ? String(d.profileId) : undefined,
  }))
  .handler(async ({ data, context }) => {
    const isMockAllowed =
      process.env["ALLOW_MOCK_BILLING"] === "true" && process.env["NODE_ENV"] !== "production";

    if (!isMockAllowed) {
      throw new Error("Unauthorized (403): Mock billing upgrades are disabled.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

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

    const gatewaySubId = `sub_${randomHex(8)}`;
    const gatewayCustId = `cust_${randomHex(6)}`;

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
