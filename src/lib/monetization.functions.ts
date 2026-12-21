import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isPaid } from "@/lib/plans";

// ============================================================================
// Pure-JS Web-Compatible SHA-256 / HMAC-SHA256 / Base64Url Helpers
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

function hmacSha256Bytes(secret: string, message: string): Uint8Array {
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
  return sha256Bytes(outer);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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

function sha256Hex(input: string): string {
  const bytes = sha256Bytes(new TextEncoder().encode(input));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Legacy guest store flow: createProductOrder / downloadProductFile are
 * unauthenticated by design (free products; the signed download token is
 * the credential), so they are IP rate-limited instead of session-gated.
 * Paid products must go through store.functions initStoreCheckout.
 * Only cf-connecting-ip is trusted (edge-set, not client-spoofable), and
 * the hit_rate RPC never fails open: on RPC error a bounded in-memory
 * limiter decides, same pattern as public.functions checkRateLimit.
 */
const MAX_MONETIZATION_RATE_LIMIT_KEYS = 2000;
const monetizationMemoryRateLimits = new Map<string, { count: number; resetAt: number }>();

function checkMonetizationMemoryRateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const existing = monetizationMemoryRateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    if (monetizationMemoryRateLimits.size >= MAX_MONETIZATION_RATE_LIMIT_KEYS) {
      const oldestKey = monetizationMemoryRateLimits.keys().next().value;
      if (oldestKey !== undefined) monetizationMemoryRateLimits.delete(oldestKey);
    }
    monetizationMemoryRateLimits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

async function assertMonetizationIpRateLimit(
  supabaseAdmin: any,
  scope: string,
  limit: number,
): Promise<void> {
  let ip = "unknown";
  try {
    ip = getRequestHeader("cf-connecting-ip") || "unknown";
  } catch {
    ip = "unknown";
  }
  const day = new Date().toISOString().slice(0, 10);
  const key = sha256Hex(`${scope}:${ip}:${day}`).slice(0, 32);
  let allowed: boolean | null = null;
  try {
    const { data, error } = await supabaseAdmin.rpc("hit_rate", { _key: key, _limit: limit });
    if (!error && typeof data === "boolean") allowed = data;
  } catch {
    allowed = null;
  }
  if (allowed === null) allowed = checkMonetizationMemoryRateLimit(key, limit);
  if (!allowed) {
    throw new Error("Too many requests. Please wait a minute and try again.");
  }
}

/**
 * A product file path is only signed when it is a plain relative path
 * inside the product owner's folder (`<ownerUserId>/...`). Rejects
 * traversal, empty/dot segments, leading slashes, backslashes,
 * percent-encoding tricks, control characters, and external URLs, so a
 * poisoned products.file_url cannot make the service-role client sign
 * another creator's file or hand out an arbitrary link.
 */
function isSafeProductFileStoragePath(path: unknown, ownerUserId: string): path is string {
  if (typeof path !== "string" || !ownerUserId) return false;
  if (!path || path !== path.trim() || path.startsWith("/")) return false;
  if (path.includes("\\") || path.includes("%")) return false;
  for (let i = 0; i < path.length; i++) {
    const code = path.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return false;
  }
  if (!path.startsWith(`${ownerUserId}/`)) return false;
  const segments = path.split("/");
  if (segments.length < 2) return false;
  return segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

export interface DownloadTokenPayload {
  orderId: string;
  productId: string;
  buyerEmail: string;
  exp: number; // Unix timestamp in milliseconds
}

export function getDownloadTokenSecret(): string {
  // Dedicated secret only, fail closed. Never fall back to the Razorpay or
  // Supabase service-role secrets: reusing them would let a download-token
  // leak (or a token forged with a leaked gateway secret) cross trust
  // boundaries, and rotating one secret would silently break the other.
  return process.env["DOWNLOAD_TOKEN_SECRET"] || "";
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
  if (!activeSecret) {
    throw new Error("Download token secret is not configured on the server.");
  }
  const exp = Date.now() + expiresInMs;
  const payload: DownloadTokenPayload = {
    orderId: String(orderId).trim(),
    productId: String(productId).trim(),
    buyerEmail: String(buyerEmail).trim().toLowerCase(),
    exp,
  };
  const encodedPayload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = bytesToBase64Url(hmacSha256Bytes(activeSecret, encodedPayload));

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
  if (!activeSecret) {
    return { valid: false, error: "Download token secret is not configured" };
  }

  const expectedSignature = bytesToBase64Url(hmacSha256Bytes(activeSecret, encodedPayload));
  if (!constantTimeEqualStrings(signature, expectedSignature)) {
    return { valid: false, error: "Invalid token signature" };
  }

  try {
    const json = new TextDecoder().decode(base64UrlToBytes(encodedPayload));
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
 * Creates a verified free digital product order in public.orders using supabaseAdmin.
 * Paid products must use verified Razorpay checkout via initStoreCheckout.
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

    // Guest endpoint: cap order/token minting per IP.
    await assertMonetizationIpRateLimit(supabaseAdmin, "monetization_create_order", 10);

    // 1. Fetch published product
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, profile_id, title, price_inr, file_url, status")
      .eq("id", data.productId)
      .eq("status", "published")
      .maybeSingle();

    if (prodErr || !product || (product.status !== undefined && product.status !== "published")) {
      throw new Error("Product not found or unavailable.");
    }

    // Verify creator profile is active, paid, and not suspended
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id, active, plan")
      .eq("id", product.profile_id)
      .eq("active", true)
      .maybeSingle();

    if (profErr || !profile || profile.active === false) {
      throw new Error("Product not found or unavailable.");
    }

    if (!isPaid(profile.plan)) {
      throw new Error("Store unavailable (403): Creator store requires a paid plan.");
    }

    if (profile.user_id) {
      const { data: roleRow } = await supabaseAdmin
        .from("user_roles")
        .select("suspended")
        .eq("user_id", profile.user_id)
        .maybeSingle();

      if (roleRow?.suspended) {
        throw new Error("Product not found or unavailable.");
      }
    }

    // Never allow unverified payment completion for paid products
    if (product.price_inr > 0) {
      throw new Error("Paid products require verified Razorpay checkout via initStoreCheckout.");
    }

    // 2. Insert free-tier order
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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Token is the credential here; cap token probing per IP first.
    await assertMonetizationIpRateLimit(supabaseAdmin, "monetization_download", 30);

    const verification = verifyDownloadToken(data.token);
    if (!verification.valid) {
      throw new Error(verification.error);
    }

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
      .select("id, profile_id, title, file_url")
      .eq("id", verification.payload.productId)
      .maybeSingle();

    if (product && order.profile_id && product.profile_id !== order.profile_id) {
      throw new Error("Order does not match the requested digital product.");
    }

    if (error || !product) {
      throw new Error("Product associated with this token was not found.");
    }

    if (!product.file_url) {
      throw new Error("This product does not have a downloadable file attached.");
    }

    // Resolve the product owner (profile_id -> user_id) and only sign a
    // plain relative path inside that owner's folder. External URLs in
    // file_url are rejected, never handed out as download links.
    const { data: ownerProfile } = await supabaseAdmin
      .from("profiles")
      .select("user_id")
      .eq("id", product.profile_id)
      .maybeSingle();
    const ownerUserId = ownerProfile?.user_id ?? "";
    const cleanPath = product.file_url;
    if (!isSafeProductFileStoragePath(cleanPath, ownerUserId)) {
      throw new Error("Invalid product file path.");
    }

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
