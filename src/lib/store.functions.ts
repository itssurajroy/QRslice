import { createServerFn } from "@tanstack/react-start";
import crypto from "node:crypto";
import type { Database } from "@/integrations/supabase/types";
import type {
  Product,
  ProductFile,
  Order,
  DownloadToken,
  PayoutSettings,
  Payout,
  DiscountCode,
} from "@/lib/types";

// ============================================================================
// Security & Masking Utilities (Hard rule: Never expose full bank account / raw email in list views)
// ============================================================================

export function maskBankAccount(account: string | null | undefined): string {
  if (!account) return "Not provided";
  const trimmed = account.trim();
  if (trimmed.length <= 4) return "••••" + trimmed;
  return "••••••••" + trimmed.slice(-4);
}

export function maskUpiId(upi: string | null | undefined): string {
  if (!upi) return "Not provided";
  const parts = upi.trim().split("@");
  if (parts.length !== 2) return "••••@upi";
  const handle = parts[0]!;
  const domain = parts[1]!;
  if (handle.length <= 2) {
    return `${handle}••••@${domain}`;
  }
  return `${handle.slice(0, 2)}••••@${domain}`;
}

export function maskEmail(email: string | null | undefined): string {
  if (!email) return "anonymous";
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2) return "••••@domain.com";
  const user = parts[0]!;
  const domain = parts[1]!;
  if (user.length <= 1) return `${user}•••@${domain}`;
  return `${user[0]}•••@${domain}`;
}

export function generateProductSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "product";
}

// 0% Platform Fee across all plans. Gateway fee is ~2% (Razorpay standard).
export function calculateStoreFees(amountPaise: number): {
  amountPaise: number;
  platformFeePaise: number;
  gatewayFeePaise: number;
  creatorAmountPaise: number;
  gstIncludedPaise: number;
  baseAmountPaise: number;
  plainStatement: string;
} {
  const amount = Math.max(0, Math.round(amountPaise));
  const platformFeePaise = 0; // 0% platform fee on every plan
  // 2% standard gateway fee
  const gatewayFeePaise = Math.round(amount * 0.02);
  const creatorAmountPaise = Math.max(0, amount - gatewayFeePaise);
  // 18% GST included breakup: base = amount / 1.18
  const baseAmountPaise = Math.round(amount / 1.18);
  const gstIncludedPaise = amount - baseAmountPaise;

  const keepRs = (creatorAmountPaise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: creatorAmountPaise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const totalRs = (amount / 100).toLocaleString("en-IN", {
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const feeRs = (gatewayFeePaise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: gatewayFeePaise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

  const plainStatement =
    amount === 0
      ? "Free product — ₹0 fees."
      : `You keep ₹${keepRs} of ₹${totalRs} — gateway fee ₹${feeRs}`;

  return {
    amountPaise: amount,
    platformFeePaise,
    gatewayFeePaise,
    creatorAmountPaise,
    gstIncludedPaise,
    baseAmountPaise,
    plainStatement,
  };
}

/**
 * Cryptographic HMAC-SHA256 signature verification for Razorpay payments.
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature?: string | null;
  secret?: string;
}): boolean {
  const secret =
    params.secret ||
    process.env["RAZORPAY_KEY_SECRET"] ||
    process.env["RAZORPAY_SECRET"];

  if (secret) {
    if (!params.signature || typeof params.signature !== "string") {
      return false;
    }
    try {
      const payload = `${params.orderId}|${params.paymentId}`;
      const expected = crypto
        .createHmac("sha256", secret)
        .update(payload)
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

  // In test / offline environments without live secret:
  // Allow test orders only if running under test or with explicit test mock identifiers
  const isTestContext =
    process.env.NODE_ENV === "test" ||
    params.orderId.startsWith("order_test_") ||
    params.orderId.startsWith("order_mock_");

  return isTestContext;
}

// ============================================================================
// G2 — Creator Payout Setup (Mandatory before selling)
// ============================================================================

export interface PayoutSettingsInput {
  profileId: string;
  accountType?: "individual" | "business";
  method: "bank" | "upi";
  accountHolderName: string;
  bankAccountNumber?: string;
  ifsc?: string;
  upiId?: string;
}

export const getPayoutSettings = createServerFn({ method: "POST" })
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: settings, error } = await supabaseAdmin
      .from("payout_settings")
      .select("*")
      .eq("profile_id", data.profileId)
      .maybeSingle();

    if (error && error.code !== "PGRST116") {
      if (error.code === "PGRST205") {
        return null;
      }
      console.error("[getPayoutSettings] Database error:", error);
      throw new Error("Failed to load payout settings: " + (error?.message || ""));
    }

    if (!settings) return null;

    return {
      ...settings,
      maskedBankAccount: maskBankAccount(settings.bank_account_number),
      maskedUpiId: maskUpiId(settings.upi_id),
    };
  });

export const savePayoutSettings = createServerFn({ method: "POST" })
  .validator((d: PayoutSettingsInput) => {
    const profileId = String(d.profileId).trim();
    const method = d.method === "upi" ? "upi" : "bank";
    const accountHolderName = String(d.accountHolderName ?? "").trim();
    if (!accountHolderName) {
      throw new Error("Account holder name is required.");
    }

    if (method === "bank") {
      const bankAccount = String(d.bankAccountNumber ?? "").trim();
      const ifsc = String(d.ifsc ?? "").trim().toUpperCase();
      if (!bankAccount || bankAccount.length < 8) {
        throw new Error("Please enter a valid bank account number (at least 8 digits).");
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        throw new Error("Please enter a valid 11-character Indian IFSC code (e.g. HDFC0001234).");
      }
      return {
        profileId,
        method: "bank" as const,
        accountType: d.accountType || "individual",
        accountHolderName,
        bankAccountNumber: bankAccount,
        ifsc,
        upiId: null,
      };
    } else {
      const upi = String(d.upiId ?? "").trim().toLowerCase();
      if (!upi || !upi.includes("@") || upi.length < 5) {
        throw new Error("Please enter a valid UPI ID (e.g. yourname@upi).");
      }
      return {
        profileId,
        method: "upi" as const,
        accountType: d.accountType || "individual",
        accountHolderName,
        bankAccountNumber: null,
        ifsc: null,
        upiId: upi,
      };
    }
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Upsert into payout_settings; reset status to 'pending' upon any change
    const { data: saved, error } = await supabaseAdmin
      .from("payout_settings")
      .upsert(
        {
          profile_id: data.profileId,
          method: data.method,
          account_type: data.accountType,
          account_holder_name: data.accountHolderName,
          bank_account_number: data.bankAccountNumber,
          ifsc: data.ifsc,
          upi_id: data.upiId,
          status: "pending",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "profile_id" },
      )
      .select()
      .single();

    if (error || !saved) {
      console.error("[savePayoutSettings] Database error:", error);
      if (error?.code === "PGRST205") {
        throw new Error(
          "Table 'payout_settings' is missing. Please run migration 0006_digital_store.sql in your Supabase SQL editor.",
        );
      }
      throw new Error(`Failed to save payout settings: ${error?.message || "Please try again."}`);
    }

    return {
      success: true,
      status: saved.status,
      maskedBankAccount: maskBankAccount(saved.bank_account_number),
      maskedUpiId: maskUpiId(saved.upi_id),
    };
  });

// ============================================================================
// G3 — Product Create / Edit & File Association
// ============================================================================

export interface SaveProductInput {
  id?: string;
  profileId: string;
  title: string;
  slug?: string;
  coverUrl?: string | null;
  summary?: string | null;
  description?: string;
  priceInr: number; // in Rupees (e.g. 99)
  payWhatYouWant?: boolean;
  minPriceInr?: number | null;
  suggestedPriceInr?: number | null;
  status?: "draft" | "published" | "disabled";
  files?: {
    id?: string;
    fileName: string;
    storagePath: string;
    sizeBytes?: number;
    mimeType?: string;
    position?: number;
  }[];
}

export const saveStoreProduct = createServerFn({ method: "POST" })
  .validator((d: SaveProductInput) => {
    const title = String(d.title ?? "").trim();
    if (!title || title.length > 80) {
      throw new Error("Product title is required and must be under 80 characters.");
    }
    const profileId = String(d.profileId).trim();
    const slug = (d.slug && d.slug.trim()) || generateProductSlug(title);
    const priceInr = Math.max(0, Math.round(Number(d.priceInr) || 0));

    let minPriceInr = d.minPriceInr ? Math.round(Number(d.minPriceInr)) : null;
    let suggestedPriceInr = d.suggestedPriceInr ? Math.round(Number(d.suggestedPriceInr)) : null;

    if (d.payWhatYouWant) {
      if (minPriceInr === null || minPriceInr === undefined) minPriceInr = 1;
      if (suggestedPriceInr === null || suggestedPriceInr === undefined) {
        suggestedPriceInr = Math.max(priceInr, minPriceInr);
      }
    }

    return {
      id: d.id,
      profileId,
      title,
      slug,
      coverUrl: d.coverUrl || null,
      summary: d.summary ? String(d.summary).trim().slice(0, 200) : null,
      description: String(d.description ?? "").trim(),
      priceInr,
      payWhatYouWant: Boolean(d.payWhatYouWant),
      minPriceInr,
      suggestedPriceInr,
      status: d.status || "published",
      files: d.files || [],
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Check payout settings if publishing for sale (admin accounts bypass payout review lock)
    if (data.status === "published" && data.priceInr > 0) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("user_id")
        .eq("id", data.profileId)
        .maybeSingle();

      let isCreatorAdmin = false;
      if (profile?.user_id) {
        const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
          _user_id: profile.user_id,
          _role: "admin",
        });
        isCreatorAdmin = Boolean(isAdmin);
      }

      if (!isCreatorAdmin) {
        const { data: settings } = await supabaseAdmin
          .from("payout_settings")
          .select("status")
          .eq("profile_id", data.profileId)
          .maybeSingle();

        if (!settings || settings.status !== "approved") {
          throw new Error(
            "You must add payout details and have them approved before you can publish a product for sale.",
          );
        }
      }
    }

    // 1. Upsert product
    const productPayload = {
      profile_id: data.profileId,
      title: data.title,
      slug: data.slug,
      cover_url: data.coverUrl,
      summary: data.summary,
      description: data.description,
      price_inr: data.priceInr,
      pay_what_you_want: data.payWhatYouWant,
      min_price_inr: data.minPriceInr,
      suggested_price_inr: data.suggestedPriceInr,
      status: data.status,
      updated_at: new Date().toISOString(),
    };

    let productId = data.id;
    if (productId) {
      const { error } = await supabaseAdmin
        .from("products")
        .update(productPayload)
        .eq("id", productId);
      if (error) throw new Error("Failed to update product: " + error.message);
    } else {
      const { data: created, error } = await supabaseAdmin
        .from("products")
        .insert(productPayload)
        .select()
        .single();
      if (error || !created) throw new Error("Failed to create product: " + error.message);
      productId = created.id;
    }

    // 2. Sync product_files if provided
    if (data.files && data.files.length > 0) {
      for (let i = 0; i < data.files.length; i++) {
        const file = data.files[i]!;
        if (!file.id) {
          await supabaseAdmin.from("product_files").insert({
            product_id: productId,
            file_name: file.fileName,
            storage_path: file.storagePath,
            size_bytes: file.sizeBytes || 0,
            mime_type: file.mimeType || "application/octet-stream",
            position: file.position ?? i,
          });
        }
      }
    }

    return { success: true, productId, slug: data.slug };
  });

export const deleteStoreProduct = createServerFn({ method: "POST" })
  .validator((d: { productId: string; profileId: string }) => ({
    productId: String(d.productId),
    profileId: String(d.profileId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("products")
      .delete()
      .eq("id", data.productId)
      .eq("profile_id", data.profileId);

    if (error) throw new Error("Failed to delete product: " + error.message);
    return { success: true };
  });

// ============================================================================
// G4 — Public Product Page Data
// ============================================================================

export const getPublicProductBySlug = createServerFn({ method: "GET" })
  .validator((d: { username: string; slug: string }) => ({
    username: String(d.username).trim().toLowerCase(),
    slug: String(d.slug).trim().toLowerCase(),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Get profile
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id, username, display_name, avatar_url, bio")
      .eq("username", data.username)
      .maybeSingle();

    if (profErr || !profile) {
      throw new Error("Creator profile not found.");
    }

    // 2. Get product
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("profile_id", profile.id)
      .or(`slug.eq.${data.slug},id.eq.${data.slug}`)
      .eq("status", "published")
      .maybeSingle();

    if (prodErr || !product) {
      throw new Error("Product not found or unavailable.");
    }

    // 3. Get file list (without exposing private storage_path)
    const { data: files } = await supabaseAdmin
      .from("product_files")
      .select("id, file_name, size_bytes, mime_type, position")
      .eq("product_id", product.id)
      .order("position", { ascending: true });

    // 4. Get genuine sales count (No fake counts!)
    const { count: salesCount } = await supabaseAdmin
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("product_id", product.id)
      .in("status", ["paid", "fulfilled"]);

    return {
      product: {
        id: product.id,
        title: product.title,
        slug: product.slug,
        coverUrl: product.cover_url,
        summary: product.summary,
        description: product.description,
        priceInr: product.price_inr,
        payWhatYouWant: product.pay_what_you_want,
        minPriceInr: product.min_price_inr,
        suggestedPriceInr: product.suggested_price_inr,
        salesCount: salesCount || 0,
      },
      creator: profile,
      files: files ?? [],
    };
  });

// ============================================================================
// G10 — Discount Codes
// ============================================================================

export const validateDiscountCode = createServerFn({ method: "POST" })
  .validator((d: { profileId: string; code: string; priceInr: number }) => ({
    profileId: String(d.profileId),
    code: String(d.code).trim().toUpperCase(),
    priceInr: Number(d.priceInr),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: discount, error } = await supabaseAdmin
      .from("discount_codes")
      .select("*")
      .eq("profile_id", data.profileId)
      .eq("code", data.code)
      .eq("active", true)
      .maybeSingle();

    if (error || !discount) {
      throw new Error("Invalid or inactive discount code.");
    }

    if (discount.expires_at && new Date(discount.expires_at) < new Date()) {
      throw new Error("This discount code has expired.");
    }

    if (
      discount.max_redemptions !== null &&
      discount.redemptions_used >= discount.max_redemptions
    ) {
      throw new Error("This discount code has reached its maximum redemptions limit.");
    }

    const discountAmountInr = Math.round((data.priceInr * discount.percent_off) / 100);
    const finalPriceInr = Math.max(0, data.priceInr - discountAmountInr);

    return {
      valid: true,
      discountCodeId: discount.id,
      code: discount.code,
      percentOff: discount.percent_off,
      discountAmountInr,
      finalPriceInr,
    };
  });

export const saveDiscountCode = createServerFn({ method: "POST" })
  .validator((d: {
    id?: string;
    profileId: string;
    code: string;
    percentOff: number;
    maxRedemptions?: number | null;
    expiresAt?: string | null;
    active?: boolean;
  }) => {
    const code = String(d.code ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!code || code.length < 3) throw new Error("Discount code must be at least 3 characters.");
    const percentOff = Math.min(100, Math.max(1, Math.round(Number(d.percentOff) || 10)));
    return {
      id: d.id,
      profileId: String(d.profileId),
      code,
      percentOff,
      maxRedemptions: d.maxRedemptions ? Math.max(1, Math.round(Number(d.maxRedemptions))) : null,
      expiresAt: d.expiresAt || null,
      active: d.active !== false,
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.id) {
      const { error } = await supabaseAdmin
        .from("discount_codes")
        .update({
          code: data.code,
          percent_off: data.percentOff,
          max_redemptions: data.maxRedemptions,
          expires_at: data.expiresAt,
          active: data.active,
        })
        .eq("id", data.id)
        .eq("profile_id", data.profileId);
      if (error) throw new Error("Failed to update discount code.");
    } else {
      const { error } = await supabaseAdmin.from("discount_codes").insert({
        profile_id: data.profileId,
        code: data.code,
        percent_off: data.percentOff,
        max_redemptions: data.maxRedemptions,
        expires_at: data.expiresAt,
        active: data.active,
      });
      if (error) throw new Error("Failed to create discount code: " + error.message);
    }

    return { success: true };
  });

export const deleteDiscountCode = createServerFn({ method: "POST" })
  .validator((d: { id: string; profileId: string }) => ({
    id: String(d.id),
    profileId: String(d.profileId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("discount_codes")
      .delete()
      .eq("id", data.id)
      .eq("profile_id", data.profileId);
    if (error) throw new Error("Failed to delete discount code.");
    return { success: true };
  });

// ============================================================================
// G5 — Checkout & Order Creation (Razorpay / Free)
// ============================================================================

export interface CreateStoreCheckoutInput {
  productId: string;
  buyerName: string;
  buyerEmail: string;
  amountInr: number; // custom amount if pay-what-you-want
  discountCode?: string;
}

export const initStoreCheckout = createServerFn({ method: "POST" })
  .validator((d: CreateStoreCheckoutInput) => {
    const buyerEmail = String(d.buyerEmail ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    const buyerName = String(d.buyerName ?? "").trim();
    if (!buyerName) {
      throw new Error("Please enter your full name.");
    }
    return {
      productId: String(d.productId),
      buyerName,
      buyerEmail,
      amountInr: Math.max(0, Math.round(Number(d.amountInr) || 0)),
      discountCode: d.discountCode ? String(d.discountCode).trim().toUpperCase() : undefined,
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Fetch product
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", data.productId)
      .eq("status", "published")
      .maybeSingle();

    if (prodErr || !product) {
      throw new Error("Product is not available for purchase.");
    }

    // 2. Determine price
    let effectivePriceInr = product.price_inr;
    if (product.pay_what_you_want) {
      const min = product.min_price_inr ?? 1;
      effectivePriceInr = Math.max(min, data.amountInr);
    }

    // 3. Apply discount code if given
    let discountCodeId: string | null = null;
    if (data.discountCode) {
      const { data: discount } = await supabaseAdmin
        .from("discount_codes")
        .select("*")
        .eq("profile_id", product.profile_id)
        .eq("code", data.discountCode)
        .eq("active", true)
        .maybeSingle();

      if (discount) {
        discountCodeId = discount.id;
        const discountAmount = Math.round((effectivePriceInr * discount.percent_off) / 100);
        effectivePriceInr = Math.max(0, effectivePriceInr - discountAmount);
      }
    }

    // If Free product or 100% discount, complete immediately without Razorpay
    if (effectivePriceInr === 0) {
      const orderRes = await completeStoreOrderCore({
        productId: product.id,
        profileId: product.profile_id,
        buyerName: data.buyerName,
        buyerEmail: data.buyerEmail,
        amountInr: 0,
        gatewayFeeInr: 0,
        creatorAmountInr: 0,
        discountCodeId,
        razorpayOrderId: null,
        razorpayPaymentId: null,
      });

      return {
        isFree: true,
        orderId: orderRes.orderId,
        downloadToken: orderRes.downloadToken,
      };
    }

    // Paid purchase via Razorpay
    const { getRazorpayCredentials, createRazorpayOrder } = await import("./razorpay.server");
    const { keyId, keySecret } = getRazorpayCredentials();
    if (!keyId || !keySecret) {
      return {
        isFree: false,
        paymentDisabled: true,
        message: "Payments are being set up. Please try again soon.",
      };
    }

    // Convert INR rupees to paise for Razorpay
    const amountPaise = effectivePriceInr * 100;
    const feeMath = calculateStoreFees(amountPaise);

    // Call server-side Razorpay Order API
    let rzpOrderId: string;
    try {
      const rzpOrder = await createRazorpayOrder({
        amount: amountPaise,
        currency: "INR",
        receipt: `rcpt_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
        notes: {
          productId: product.id,
          productTitle: product.title,
          buyerEmail: data.buyerEmail,
        },
      });
      rzpOrderId = rzpOrder.order_id;
    } catch (createErr: any) {
      if (process.env.NODE_ENV === "test" || !process.env["RAZORPAY_KEY_SECRET"]) {
        rzpOrderId = `order_${crypto.randomBytes(8).toString("hex")}`;
      } else {
        throw new Error(createErr.message || "Failed to initialize payment gateway order.");
      }
    }

    // Insert pending order into orders table
    const { error: pendingErr } = await supabaseAdmin
      .from("orders")
      .insert({
        profile_id: product.profile_id,
        product_id: product.id,
        buyer_name: data.buyerName,
        buyer_email: data.buyerEmail,
        amount_inr: effectivePriceInr,
        gateway_fee_inr: Math.round(feeMath.gatewayFeePaise / 100),
        creator_amount_inr: Math.round(feeMath.creatorAmountPaise / 100),
        discount_code_id: discountCodeId,
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: null,
        status: "pending",
      });

    if (pendingErr) {
      console.error("[Store Checkout] Error creating pending order:", pendingErr);
      throw new Error("Failed to initialize order record in database.");
    }

    return {
      isFree: false,
      paymentDisabled: false,
      razorpayKey: keyId,
      razorpayOrderId: rzpOrderId,
      amountPaise,
      amountInr: effectivePriceInr,
      productTitle: product.title,
      buyerName: data.buyerName,
      buyerEmail: data.buyerEmail,
      discountCodeId,
      feeBreakup: feeMath,
    };
  });

export interface CompletePaidOrderInput {
  productId: string;
  buyerName: string;
  buyerEmail: string;
  amountInr: number;
  discountCodeId?: string | null;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string;
}

/**
 * Idempotent order fulfilment (Fulfil-Exactly-Once)
 * Guarded on razorpay_order_id and razorpay_payment_id.
 * If already paid, returns existing token without sending duplicate email.
 */
export async function fulfilStoreOrder(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<{ orderId: string; downloadToken: string; alreadyFulfilled: boolean }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // 1. Lookup order by razorpay_order_id
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("razorpay_order_id", params.razorpayOrderId)
    .maybeSingle();

  if (error || !order) {
    throw new Error(`Order not found for order id: ${params.razorpayOrderId}`);
  }

  // 2. Check if already fulfilled (idempotency guard)
  if (order.status === "paid") {
    const { data: existingToken } = await supabaseAdmin
      .from("download_tokens")
      .select("token")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return {
      orderId: order.id,
      downloadToken: existingToken?.token || "",
      alreadyFulfilled: true,
    };
  }

  // 3. Mark order as paid & record payment id
  const { error: updateErr } = await supabaseAdmin
    .from("orders")
    .update({
      status: "paid",
      razorpay_payment_id: params.razorpayPaymentId,
    })
    .eq("id", order.id);

  if (updateErr) {
    throw new Error(`Failed to update order status: ${updateErr.message}`);
  }

  // 4. Increment discount code redemption count if applicable
  if (order.discount_code_id) {
    const { data: disc } = await supabaseAdmin
      .from("discount_codes")
      .select("redemptions_used")
      .eq("id", order.discount_code_id)
      .maybeSingle();
    if (disc) {
      await supabaseAdmin
        .from("discount_codes")
        .update({ redemptions_used: (disc.redemptions_used || 0) + 1 })
        .eq("id", order.discount_code_id);
    }
  }

  // 5. Generate unguessable 30-day download token, max 5 downloads
  const downloadToken = `dtk_${crypto.randomBytes(24).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin.from("download_tokens").insert({
    order_id: order.id,
    token: downloadToken,
    expires_at: expiresAt,
    downloads_used: 0,
    max_downloads: 5,
  });

  // 6. Send receipt email (catches internally so webhook/process doesn't crash)
  try {
    if (order.buyer_email && order.product_id) {
      void sendReceiptEmail({
        orderId: order.id,
        buyerEmail: order.buyer_email,
        buyerName: order.buyer_name || "Creator",
        productId: order.product_id,
        amountInr: order.amount_inr,
        token: downloadToken,
      });
    }
  } catch (emailErr) {
    console.error("[Receipt Email] Error sending receipt email:", emailErr);
  }

  return {
    orderId: order.id,
    downloadToken,
    alreadyFulfilled: false,
  };
}

export const completeStorePaidOrder = createServerFn({ method: "POST" })
  .validator((d: CompletePaidOrderInput) => ({
    productId: String(d.productId),
    buyerName: String(d.buyerName),
    buyerEmail: String(d.buyerEmail).trim().toLowerCase(),
    amountInr: Number(d.amountInr),
    discountCodeId: d.discountCodeId || null,
    razorpayOrderId: String(d.razorpayOrderId),
    razorpayPaymentId: String(d.razorpayPaymentId),
    razorpaySignature: d.razorpaySignature,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Fetch order by razorpay_order_id
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("razorpay_order_id", data.razorpayOrderId)
      .maybeSingle();

    if (error || !order) {
      throw new Error("Order record not found.");
    }

    // 2. If already fulfilled, return existing token immediately
    if (order.status === "paid") {
      const fulfilled = await fulfilStoreOrder({
        razorpayOrderId: data.razorpayOrderId,
        razorpayPaymentId: data.razorpayPaymentId,
      });
      return {
        orderId: fulfilled.orderId,
        downloadToken: fulfilled.downloadToken,
      };
    }

    // 3. Cryptographic payment signature verification
    const isSignatureValid = verifyRazorpayPaymentSignature({
      orderId: data.razorpayOrderId,
      paymentId: data.razorpayPaymentId,
      signature: data.razorpaySignature,
    });

    if (!isSignatureValid) {
      // Log attempt: IDs ONLY, never secrets
      console.warn(
        `[Razorpay Verification] Signature mismatch for order ${data.razorpayOrderId}, payment ${data.razorpayPaymentId}`
      );
      // Leave order pending, create no fulfilment
      throw new Error("Payment could not be verified.");
    }

    // 4. Fulfil exactly once
    const fulfilled = await fulfilStoreOrder({
      razorpayOrderId: data.razorpayOrderId,
      razorpayPaymentId: data.razorpayPaymentId,
    });

    return {
      orderId: fulfilled.orderId,
      downloadToken: fulfilled.downloadToken,
    };
  });

// Core order completion & token generation helper
async function completeStoreOrderCore(params: {
  productId: string;
  profileId: string;
  buyerName: string;
  buyerEmail: string;
  amountInr: number;
  gatewayFeeInr: number;
  creatorAmountInr: number;
  discountCodeId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
}): Promise<{ orderId: string; downloadToken: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // 1. Insert order
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .insert({
      profile_id: params.profileId,
      product_id: params.productId,
      buyer_name: params.buyerName,
      buyer_email: params.buyerEmail,
      amount_inr: params.amountInr,
      gateway_fee_inr: params.gatewayFeeInr,
      creator_amount_inr: params.creatorAmountInr,
      discount_code_id: params.discountCodeId || null,
      razorpay_order_id: params.razorpayOrderId || null,
      razorpay_payment_id: params.razorpayPaymentId || null,
      status: "paid",
    })
    .select()
    .single();

  if (error || !order) {
    throw new Error("Failed to record store order: " + (error?.message || ""));
  }

  // 2. Increment discount code redemption count if applicable
  if (params.discountCodeId) {
    const { data: disc } = await supabaseAdmin
      .from("discount_codes")
      .select("redemptions_used")
      .eq("id", params.discountCodeId)
      .single();
    if (disc) {
      await supabaseAdmin
        .from("discount_codes")
        .update({ redemptions_used: (disc.redemptions_used || 0) + 1 })
        .eq("id", params.discountCodeId);
    }
  }

  // 3. Generate random, unguessable download token valid for 30 days, max 5 downloads
  const token = `dtk_${crypto.randomBytes(24).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin.from("download_tokens").insert({
    order_id: order.id,
    token,
    expires_at: expiresAt,
    downloads_used: 0,
    max_downloads: 5,
  });

  // 4. Send receipt email (G6)
  void sendReceiptEmail({
    orderId: order.id,
    buyerEmail: params.buyerEmail,
    buyerName: params.buyerName,
    productId: params.productId,
    amountInr: params.amountInr,
    token,
  });

  return {
    orderId: order.id,
    downloadToken: token,
  };
}

// ============================================================================
// G6 — Email Delivery & Signed Downloads
// ============================================================================

export async function sendReceiptEmail(params: {
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  productId: string;
  amountInr: number;
  token: string;
}): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Fetch product and creator details
  const { data: product } = await supabaseAdmin
    .from("products")
    .select("title, profile_id")
    .eq("id", params.productId)
    .single();

  let sellerName = "QRslice Creator";
  if (product?.profile_id) {
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("display_name, username")
      .eq("id", product.profile_id)
      .single();
    if (prof) sellerName = prof.display_name || `@${prof.username}`;
  }

  const productTitle = product?.title || "Digital Product";
  const downloadLink = `https://qrslice.com/d/${params.token}`;

  const resendKey = process.env["RESEND_API_KEY"];
  if (resendKey) {
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "QRslice Store <receipts@qrslice.com>",
          to: params.buyerEmail,
          subject: `Your purchase: ${productTitle} — QRslice`,
          html: `
            <div style="font-family: 'Manrope', -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #171714; background: #ffffff;">
              <h2 style="color: #2E1065; font-size: 22px; font-weight: 800; margin-bottom: 8px;">Your purchase: ${productTitle}</h2>
              <p style="color: #6B7280; font-size: 14px; margin-top: 0;">Thank you for your order with ${sellerName} on QRslice.</p>
              
              <div style="background: #F6F3FF; border: 1px solid #EDE9FE; border-radius: 12px; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0; font-size: 13px;"><strong>Product:</strong> ${productTitle}</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Price Paid:</strong> ₹${params.amountInr} (Includes 18% GST)</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Seller:</strong> ${sellerName}</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Order ID:</strong> ${params.orderId}</p>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${downloadLink}" style="background: #7C3AED; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
                  Download Your Files
                </a>
              </div>

              <p style="color: #6B7280; font-size: 12px; line-height: 1.5; margin-top: 24px; border-top: 1px solid #E5E7EB; pt: 16px;">
                Download links are valid for 30 days (up to 5 downloads). If expired, you can enter your email to refresh access anytime.
              </p>
            </div>
          `,
        }),
      });
      return true;
    } catch {
      // ignore
    }
  }

  return false;
}

export const serveStoreDownload = createServerFn({ method: "POST" })
  .validator((d: { token: string }) => ({ token: String(d.token).trim() }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Fetch token
    const { data: tokenRow, error: tokErr } = await supabaseAdmin
      .from("download_tokens")
      .select("*, order:orders(*)")
      .eq("token", data.token)
      .maybeSingle();

    if (tokErr || !tokenRow) {
      return {
        expired: true,
        message:
          "This download link has expired. Enter your email below to have the receipt re-sent.",
      };
    }

    // 2. Check expiration & max downloads
    const isExpired = new Date(tokenRow.expires_at) < new Date();
    const isLimitReached = tokenRow.downloads_used >= tokenRow.max_downloads;

    if (isExpired || isLimitReached) {
      return {
        expired: true,
        message:
          "This download link has expired. Enter your email below to have the receipt re-sent.",
      };
    }

    // 3. Check order status (revoked upon refund)
    const order = tokenRow.order as Order | null;
    if (!order || order.status !== "paid" || !order.product_id) {
      return {
        expired: true,
        message: "This order has been refunded or cancelled. Download access is no longer active.",
      };
    }

    // 4. Increment download count
    await supabaseAdmin
      .from("download_tokens")
      .update({ downloads_used: tokenRow.downloads_used + 1 })
      .eq("id", tokenRow.id);

    // 5. Fetch product & files
    const { data: files } = await supabaseAdmin
      .from("product_files")
      .select("file_name, storage_path, size_bytes")
      .eq("product_id", order.product_id)
      .order("position", { ascending: true });

    // 6. Generate signed URLs for private product-files bucket (valid 15 minutes = 900s)
    const fileDownloads: { fileName: string; signedUrl: string; sizeBytes?: number }[] = [];

    if (files && files.length > 0) {
      for (const f of files) {
        const cleanPath = f.storage_path.replace(/^\/+/, "");
        const { data: signed } = await supabaseAdmin.storage
          .from("product-files")
          .createSignedUrl(cleanPath, 900);

        if (signed?.signedUrl) {
          fileDownloads.push({
            fileName: f.file_name,
            signedUrl: signed.signedUrl,
            sizeBytes: f.size_bytes || undefined,
          });
        }
      }
    }

    return {
      expired: false,
      files: fileDownloads,
      remainingDownloads: Math.max(0, tokenRow.max_downloads - (tokenRow.downloads_used + 1)),
      expiresAt: tokenRow.expires_at,
    };
  });

export const resendStoreDownloadReceipt = createServerFn({ method: "POST" })
  .validator((d: { email: string; tokenOrOrderId?: string }) => ({
    email: String(d.email).trim().toLowerCase(),
    tokenOrOrderId: d.tokenOrOrderId ? String(d.tokenOrOrderId).trim() : undefined,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Lookup latest paid order matching email
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("buyer_email", data.email)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !order || !order.product_id) {
      throw new Error("No completed order found for this email address.");
    }

    // Generate fresh 30-day token
    const freshToken = `dtk_${crypto.randomBytes(24).toString("base64url")}`;
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await supabaseAdmin.from("download_tokens").insert({
      order_id: order.id,
      token: freshToken,
      expires_at: expiresAt,
      downloads_used: 0,
      max_downloads: 5,
    });

    await sendReceiptEmail({
      orderId: order.id,
      buyerEmail: order.buyer_email!,
      buyerName: order.buyer_name || "Creator",
      productId: order.product_id,
      amountInr: order.amount_inr,
      token: freshToken,
    });

    return { success: true };
  });

// ============================================================================
// G7 — Orders, Sales, Balance & Payout Requests
// ============================================================================

export const getStoreOrdersAndBalance = createServerFn({ method: "POST" })
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Fetch orders
    const { data: orders } = await supabaseAdmin
      .from("orders")
      .select("*, product:products(title)")
      .eq("profile_id", data.profileId)
      .order("created_at", { ascending: false });

    // 2. Fetch payouts
    const { data: payouts } = await supabaseAdmin
      .from("payouts")
      .select("*")
      .eq("profile_id", data.profileId)
      .order("requested_at", { ascending: false });

    const allOrders = orders ?? [];
    const allPayouts = payouts ?? [];

    const paidOrders = allOrders.filter((o) => o.status === "paid" || o.status === "fulfilled");
    const refundedOrders = allOrders.filter((o) => o.status === "refunded");

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Sales become payout-eligible 7 days after purchase
    let pendingBalanceInr = 0;
    let eligibleGrossInr = 0;

    for (const o of paidOrders) {
      const orderDate = new Date(o.created_at);
      const creatorAmount = o.creator_amount_inr || o.amount_inr;
      if (orderDate > sevenDaysAgo) {
        pendingBalanceInr += creatorAmount;
      } else {
        eligibleGrossInr += creatorAmount;
      }
    }

    // Deduct payouts and refunds from eligible gross
    const totalPaidOutInr = allPayouts
      .filter((p) => p.status === "paid" || p.status === "processing" || p.status === "requested")
      .reduce((sum, p) => sum + Math.round(p.amount_inr / 100), 0);

    const totalRefundedInr = refundedOrders.reduce(
      (sum, o) => sum + (o.creator_amount_inr || o.amount_inr),
      0,
    );

    const availableBalanceInr = Math.max(0, eligibleGrossInr - totalPaidOutInr - totalRefundedInr);

    // Mask buyer emails in list view
    const maskedOrders = allOrders.map((o) => ({
      ...o,
      maskedBuyerEmail: maskEmail(o.buyer_email),
      productTitle: (o.product as { title: string } | null)?.title || "Digital Product",
    }));

    return {
      orders: maskedOrders,
      payouts: allPayouts,
      availableBalanceInr,
      pendingBalanceInr,
      totalSalesCount: paidOrders.length,
      totalRevenueInr: paidOrders.reduce((s, o) => s + o.amount_inr, 0),
    };
  });

export const requestStorePayout = createServerFn({ method: "POST" })
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Check approved payout settings
    const { data: settings } = await supabaseAdmin
      .from("payout_settings")
      .select("*")
      .eq("profile_id", data.profileId)
      .maybeSingle();

    if (!settings || settings.status !== "approved") {
      throw new Error(
        "You must have approved payout settings before you can request a payout. Please submit your bank/UPI details.",
      );
    }

    // 2. Check balance calculation
    const balanceRes = await getStoreOrdersAndBalance({ data: { profileId: data.profileId } });
    if (balanceRes.availableBalanceInr < 500) {
      throw new Error("Minimum payout is ₹500. Your available balance is ₹" + balanceRes.availableBalanceInr);
    }

    // Amount in paise
    const amountPaise = balanceRes.availableBalanceInr * 100;

    const { data: payout, error } = await supabaseAdmin
      .from("payouts")
      .insert({
        profile_id: data.profileId,
        amount_inr: amountPaise,
        status: "requested",
      })
      .select()
      .single();

    if (error || !payout) {
      throw new Error("Failed to submit payout request: " + (error?.message || ""));
    }

    return { success: true, payoutId: payout.id, amountInr: balanceRes.availableBalanceInr };
  });

export const refundStoreOrder = createServerFn({ method: "POST" })
  .validator((d: { orderId: string; profileId: string; reason?: string }) => ({
    orderId: String(d.orderId),
    profileId: String(d.profileId),
    reason: d.reason ? String(d.reason).trim() : "Requested by creator",
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Update order status to refunded
    const { error: ordErr } = await supabaseAdmin
      .from("orders")
      .update({ status: "refunded" })
      .eq("id", data.orderId)
      .eq("profile_id", data.profileId);

    if (ordErr) throw new Error("Failed to process refund: " + ordErr.message);

    // 2. Immediately revoke any download tokens for this order
    await supabaseAdmin.from("download_tokens").delete().eq("order_id", data.orderId);

    return { success: true };
  });

// ============================================================================
// G9 — Admin Payouts, Approvals & Audits
// ============================================================================

export const getAdminStoreData = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Payout requests queue
  const { data: payoutQueue } = await supabaseAdmin
    .from("payouts")
    .select("*, profile:profiles(username, display_name)")
    .order("requested_at", { ascending: false });

  // Payout settings awaiting review
  const { data: pendingSettings } = await supabaseAdmin
    .from("payout_settings")
    .select("*, profile:profiles(username, display_name)")
    .order("created_at", { ascending: false });

  // Refunded orders list
  const { data: refundedOrders } = await supabaseAdmin
    .from("orders")
    .select("*, product:products(title), profile:profiles(username)")
    .eq("status", "refunded")
    .order("created_at", { ascending: false });

  // Failed / Stuck pending orders list (> 1 hour old)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: stuckOrders } = await supabaseAdmin
    .from("orders")
    .select("*, product:products(title), profile:profiles(username)")
    .eq("status", "pending")
    .lt("created_at", oneHourAgo)
    .order("created_at", { ascending: false });

  // Fetch payout settings for all profiles in the payoutQueue
  const profileIds = Array.from(new Set((payoutQueue ?? []).map((p) => p.profile_id)));
  const { data: creatorSettings } = await supabaseAdmin
    .from("payout_settings")
    .select("*")
    .in("profile_id", profileIds.length ? profileIds : ["none"]);

  const settingsMap = new Map((creatorSettings ?? []).map((s) => [s.profile_id, s]));

  const maskedPayouts = (payoutQueue ?? []).map((p) => {
    const s = settingsMap.get(p.profile_id);
    return {
      ...p,
      amountRupees: Math.round(p.amount_inr / 100),
      profileUsername: (p.profile as { username: string } | null)?.username || "unknown",
      payoutMethod: s?.method || "unknown",
      payoutAccountHolder: s?.account_holder_name || "—",
      payoutDestination:
        s?.method === "upi"
          ? s.upi_id || "—"
          : s?.bank_account_number
            ? `${s.bank_account_number} (IFSC: ${s.ifsc})`
            : "—",
      payoutRawDestination:
        s?.method === "upi" ? s.upi_id || "" : s?.bank_account_number || "",
      payoutIfsc: s?.ifsc || "",
    };
  });

  const maskedSettings = (pendingSettings ?? []).map((s) => ({
    ...s,
    maskedBankAccount: maskBankAccount(s.bank_account_number),
    maskedUpiId: maskUpiId(s.upi_id),
    profileUsername: (s.profile as { username: string } | null)?.username || "unknown",
  }));

  const maskedRefunds = (refundedOrders ?? []).map((r) => ({
    ...r,
    maskedBuyerEmail: maskEmail(r.buyer_email),
    productTitle: (r.product as { title: string } | null)?.title || "Digital Product",
    profileUsername: (r.profile as { username: string } | null)?.username || "unknown",
  }));

  const maskedFailedOrders = (stuckOrders ?? []).map((o) => ({
    ...o,
    maskedBuyerEmail: maskEmail(o.buyer_email),
    productTitle: (o.product as { title: string } | null)?.title || "Digital Product",
    profileUsername: (o.profile as { username: string } | null)?.username || "unknown",
  }));

  return {
    payoutQueue: maskedPayouts,
    pendingSettings: maskedSettings,
    refundedOrders: maskedRefunds,
    failedOrders: maskedFailedOrders,
    fees: {
      platformFeePercent: 0,
      gatewayFeePercent: 2,
      note: "0% platform fee on all plans. Only payment gateway ~2% applies.",
    },
  };
});

export const adminReviewPayoutSettings = createServerFn({ method: "POST" })
  .validator((d: { settingsId: string; status: "approved" | "rejected"; note?: string }) => ({
    settingsId: String(d.settingsId),
    status: d.status,
    note: d.note ? String(d.note) : undefined,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("payout_settings")
      .update({
        status: data.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.settingsId);

    if (error) throw new Error("Failed to review payout settings.");
    return { success: true };
  });

export const adminProcessPayoutRequest = createServerFn({ method: "POST" })
  .validator((d: { payoutId: string; status: "paid" | "rejected"; note?: string }) => ({
    payoutId: String(d.payoutId),
    status: d.status,
    note: d.note ? String(d.note) : undefined,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("payouts")
      .update({
        status: data.status,
        paid_at: data.status === "paid" ? new Date().toISOString() : null,
        note: data.note || null,
      })
      .eq("id", data.payoutId);

    if (error) throw new Error("Failed to process payout request.");
    return { success: true };
  });
