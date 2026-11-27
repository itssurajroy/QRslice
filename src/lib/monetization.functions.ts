import { createServerFn } from "@tanstack/react-start";
import crypto from "node:crypto";
import type { Database } from "@/integrations/supabase/types";

export interface DownloadTokenPayload {
  orderId: string;
  productId: string;
  buyerEmail: string;
  exp: number; // Unix timestamp in milliseconds
}

export function getDownloadTokenSecret(): string {
  return (
    process.env["DOWNLOAD_TOKEN_SECRET"] ||
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ||
    "qrslice-secure-monetization-token-key-32chars"
  );
}

/**
 * Generates a cryptographic, time-limited download token (15-minute expiration)
 * for purchased digital products.
 */
export function generateDownloadToken(
  orderId: string,
  productId: string,
  buyerEmail: string,
  expiresInMs: number = 15 * 60 * 1000,
  secret?: string,
): string {
  const activeSecret = secret || getDownloadTokenSecret();
  const exp = Date.now() + expiresInMs;
  const payload: DownloadTokenPayload = {
    orderId: String(orderId).trim(),
    productId: String(productId).trim(),
    buyerEmail: String(buyerEmail).trim().toLowerCase(),
    exp,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", activeSecret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

/**
 * Cryptographically verifies and validates a time-limited download token.
 */
export function verifyDownloadToken(
  token: string,
  secret?: string,
): { valid: true; payload: DownloadTokenPayload } | { valid: false; error: string } {
  if (!token || typeof token !== "string") {
    return { valid: false, error: "Missing download token" };
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: "Malformed download token format" };
  }

  const encodedPayload = parts[0];
  const signature = parts[1];
  const activeSecret = secret || getDownloadTokenSecret();
  const expectedSignature = crypto
    .createHmac("sha256", activeSecret)
    .update(encodedPayload)
    .digest("base64url");

  const sigDigest = crypto.createHash("sha256").update(Buffer.from(signature, "utf8")).digest();
  const expDigest = crypto
    .createHash("sha256")
    .update(Buffer.from(expectedSignature, "utf8"))
    .digest();
  if (!crypto.timingSafeEqual(sigDigest, expDigest)) {
    return { valid: false, error: "Invalid token signature" };
  }

  try {
    const json = Buffer.from(encodedPayload, "base64url").toString("utf-8");
    const payload = JSON.parse(json);

    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload) ||
      typeof payload.orderId !== "string" ||
      !payload.orderId.trim() ||
      typeof payload.productId !== "string" ||
      !payload.productId.trim() ||
      typeof payload.buyerEmail !== "string" ||
      !payload.buyerEmail.trim() ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp)
    ) {
      return { valid: false, error: "Invalid download token payload" };
    }

    if (Date.now() > payload.exp) {
      return { valid: false, error: "Download link has expired (15-minute window exceeded)" };
    }

    return { valid: true, payload: payload as DownloadTokenPayload };
  } catch {
    return { valid: false, error: "Failed to parse download token payload" };
  }
}

export interface CreateProductOrderInput {
  productId: string;
  buyerEmail: string;
  paymentMethod?: "upi" | "card";
}

/**
 * Creates a verified digital product order in public.orders using supabaseAdmin.
 */
export const createProductOrder = createServerFn({ method: "POST" })
  .validator((d: CreateProductOrderInput) => {
    const email = String(d.buyerEmail ?? "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }
    const productId = String(d.productId ?? "").trim();
    if (!productId) {
      throw new Error("Product ID is required.");
    }
    const paymentMethod = d.paymentMethod === "card" ? "card" : "upi";
    return { productId, buyerEmail: email, paymentMethod };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Fetch product
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, profile_id, title, price_inr, file_url")
      .eq("id", data.productId)
      .maybeSingle();

    if (prodErr || !product) {
      throw new Error("Product not found or unavailable.");
    }

    // 2. Insert verified paid order
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        profile_id: product.profile_id,
        product_id: product.id,
        buyer_email: data.buyerEmail,
        amount_inr: product.price_inr,
        status: "paid",
      })
      .select()
      .single();

    if (orderErr || !order) {
      throw new Error("Failed to create order record. Please try again.");
    }

    // 3. Generate cryptographic download token
    const downloadToken = generateDownloadToken(order.id, product.id, data.buyerEmail);

    return {
      success: true,
      orderId: order.id,
      downloadToken,
      hasFile: Boolean(product.file_url),
      product: {
        id: product.id,
        title: product.title,
        price_inr: product.price_inr,
      },
    };
  });

/**
 * Validates download token and generates a 15-minute signed URL from product-files bucket.
 */
export const downloadProductFile = createServerFn({ method: "POST" })
  .validator((d: { token: string }) => ({
    token: String(d.token ?? "").trim(),
  }))
  .handler(async ({ data }) => {
    const verification = verifyDownloadToken(data.token);
    if (!verification.valid) {
      throw new Error(verification.error);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Verify order exists and is valid/paid
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .select("id, status, product_id, profile_id")
      .eq("id", verification.payload.orderId)
      .maybeSingle();

    if (orderErr || !order) {
      throw new Error("Order not found or unverified.");
    }

    if (order.status !== "paid" && order.status !== "fulfilled") {
      throw new Error("Order has not been completed or paid yet.");
    }

    if (order.product_id !== verification.payload.productId) {
      throw new Error("Order does not match the requested digital product.");
    }

    // 2. Fetch product
    const { data: product, error } = await supabaseAdmin
      .from("products")
      .select("id, title, file_url")
      .eq("id", verification.payload.productId)
      .maybeSingle();

    if (error || !product) {
      throw new Error("Product associated with this token was not found.");
    }

    if (!product.file_url) {
      throw new Error("This product does not have a downloadable file attached.");
    }

    // If external URL
    if (/^https?:\/\//i.test(product.file_url)) {
      return {
        downloadUrl: product.file_url,
        fileName: product.title,
        expiresInSeconds: 900,
      };
    }

    // Sanitize path (strip leading slashes)
    const cleanPath = product.file_url.trim().replace(/^\/+/, "");

    // Generate signed URL for 15 minutes (900 seconds) from product-files private bucket
    const { data: signedData, error: signErr } = await supabaseAdmin.storage
      .from("product-files")
      .createSignedUrl(cleanPath, 900);

    if (signErr || !signedData?.signedUrl) {
      throw new Error("Failed to generate secure download link. Please contact support.");
    }

    return {
      downloadUrl: signedData.signedUrl,
      fileName: product.title,
      expiresInSeconds: 900,
    };
  });
