import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPaid } from "@/lib/plans";
import { isValidUpiId } from "@/lib/validation";
import type { Order, DiscountCode } from "@/lib/types";

// ============================================================================
// Pure-JS Web-Compatible SHA-256 / HMAC-SHA256 / Random Helpers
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

function sha256Hex(input: string): string {
  const bytes = sha256Bytes(new TextEncoder().encode(input));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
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
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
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

function randomBase64Url(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

// ============================================================================
// Security & Masking Utilities (Hard rule: Never expose full bank account / raw email in list views)
// ============================================================================

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(String(value || "").trim());
}

export function escapeHtml(str: string | null | undefined): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function storeIpKey(scope: string): Promise<string> {
  let ip = "unknown";
  try {
    // Only cf-connecting-ip is set by the edge (Cloudflare) and cannot be
    // spoofed by the client. x-forwarded-for / x-real-ip are client-supplied
    // when they reach the worker, so trusting them would let an attacker
    // rotate a fake IP per request and bypass every rate limit below.
    ip = getRequestHeader("cf-connecting-ip") || "unknown";
  } catch {
    ip = "unknown";
  }
  const day = new Date().toISOString().slice(0, 10);
  return sha256Hex(`${scope}:${ip}:${day}`).slice(0, 32);
}

// ---------------------------------------------------------------------------
// Download-token secret + store rate limiting
// ---------------------------------------------------------------------------

/**
 * Dedicated secret for download tokens, fail closed. Tokens are stored only
 * as HMAC-SHA256 hashes (prefix "dtkh_") so a database leak does not hand out
 * working download links. Never reuse the Razorpay or Supabase secrets here.
 * Throws when unset so token minting/lookup stops instead of degrading.
 */
function downloadTokenSecret(): string {
  const secret = process.env["DOWNLOAD_TOKEN_SECRET"] || "";
  if (!secret) {
    throw new Error("Download token secret is not configured on the server.");
  }
  return secret;
}

function hashDownloadToken(token: string): string {
  return `dtkh_${hmacSha256Hex(downloadTokenSecret(), token)}`;
}

/**
 * Stored values that may match a presented token: the current HMAC hash,
 * plus the legacy plaintext form for tokens minted before hashing existed
 * (they expire within 30 days; resending a receipt revokes them).
 */
function downloadTokenLookupValues(token: string): string[] {
  return [hashDownloadToken(token), token];
}

/**
 * Per-IP rate limit via the hit_rate RPC. Never fails open: when the RPC
 * errors, returns a non-boolean, or throws, a bounded in-memory limiter
 * (same pattern as public.functions checkRateLimit) decides instead, so a
 * hit_rate outage cannot disable checkout/download throttling.
 */
const MAX_STORE_RATE_LIMIT_KEYS = 2000;
const storeMemoryRateLimits = new Map<string, { count: number; resetAt: number }>();

function checkStoreMemoryRateLimit(key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const existing = storeMemoryRateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    if (storeMemoryRateLimits.size >= MAX_STORE_RATE_LIMIT_KEYS) {
      const oldestKey = storeMemoryRateLimits.keys().next().value;
      if (oldestKey !== undefined) storeMemoryRateLimits.delete(oldestKey);
    }
    storeMemoryRateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= limit) {
    return false;
  }
  existing.count += 1;
  return true;
}

async function checkStoreRateLimit(
  supabaseAdmin: any,
  key: string,
  limit: number,
): Promise<boolean> {
  try {
    const { data: allowed, error } = await supabaseAdmin.rpc("hit_rate", {
      _key: key,
      _limit: limit,
    });
    if (!error && typeof allowed === "boolean") {
      return allowed;
    }
  } catch {
    // Fall back to the bounded in-memory limiter below.
  }
  return checkStoreMemoryRateLimit(key, limit);
}

async function assertStoreIpRateLimit(
  supabaseAdmin: any,
  scope: string,
  limit: number,
  message: string,
): Promise<void> {
  const rlKey = await storeIpKey(scope);
  const allowed = await checkStoreRateLimit(supabaseAdmin, rlKey, limit);
  if (!allowed) throw new Error(message);
}

/**
 * A product-files storage_path is only ever signed when it is a plain
 * relative path inside the product owner's folder (`<ownerUserId>/...`).
 * Rejects traversal (`..` / `.` segments), empty segments (`//`), leading
 * slashes, backslashes, percent-encoding tricks, control characters, and
 * surrounding whitespace, so a poisoned product_files row cannot make the
 * service-role client sign another creator's file.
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

/**
 * Atomically reserve one discount redemption via the redeem_discount_code
 * RPC (service-role only; increments redemptions_used only while under
 * max_redemptions, or when max_redemptions is null). Fails closed: an RPC
 * error or a false result rejects the checkout instead of applying a
 * discount past its cap. Called exactly once per checkout, when the
 * discount is applied; fulfilment must not increment again.
 */
async function redeemDiscountCode(supabaseAdmin: any, discountCodeId: string): Promise<void> {
  const { data: redeemed, error } = await supabaseAdmin.rpc("redeem_discount_code", {
    p_discount_code_id: discountCodeId,
  });
  if (error || redeemed !== true) {
    throw new Error("This discount code has reached its maximum redemptions limit.");
  }
}

async function assertStoreProfileOwner(
  supabaseAdmin: any,
  profileId: string,
  userId: string,
): Promise<{ id: string; user_id: string; plan: string }> {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("id, user_id, plan")
    .eq("id", profileId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !profile) {
    throw new Error("Unauthorized or profile not found.");
  }

  const { data: roleRow } = await supabaseAdmin
    .from("user_roles")
    .select("suspended")
    .eq("user_id", userId)
    .maybeSingle();

  if (roleRow?.suspended) {
    throw new Error("Account is suspended.");
  }

  return profile;
}

async function assertStoreAdmin(context: {
  supabase: any;
  userId: string;
  aal?: string;
  claims?: { aal?: unknown } | Record<string, unknown>;
}): Promise<void> {
  const { data: allowed, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !allowed) {
    throw new Error("Forbidden");
  }
  requireAal2(context);
}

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
    params.secret || process.env["RAZORPAY_KEY_SECRET"] || process.env["RAZORPAY_SECRET"];

  if (!secret || !params.signature || typeof params.signature !== "string") {
    return false;
  }

  try {
    const payload = `${params.orderId}|${params.paymentId}`;
    const expected = hmacSha256Hex(secret, payload);
    return constantTimeEqualStrings(expected, params.signature.trim().toLowerCase());
  } catch {
    return false;
  }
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
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId).trim() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);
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
      bank_account_number: settings.bank_account_number
        ? maskBankAccount(settings.bank_account_number)
        : null,
      upi_id: settings.upi_id ? maskUpiId(settings.upi_id) : null,
      maskedBankAccount: maskBankAccount(settings.bank_account_number),
      maskedUpiId: maskUpiId(settings.upi_id),
    };
  });

export const savePayoutSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: PayoutSettingsInput) => {
    const profileId = String(d.profileId).trim();
    const method = d.method === "upi" ? "upi" : "bank";
    const accountHolderName = String(d.accountHolderName ?? "").trim();
    if (!accountHolderName) {
      throw new Error("Account holder name is required.");
    }

    if (/[•*]/.test(String(d.bankAccountNumber ?? "")) || /[•*]/.test(String(d.upiId ?? ""))) {
      throw new Error(
        "Masked payout values cannot be saved. Please enter your full payout details.",
      );
    }

    if (method === "bank") {
      const bankAccount = String(d.bankAccountNumber ?? "")
        .trim()
        .replace(/[\s-]+/g, "");
      const ifsc = String(d.ifsc ?? "")
        .trim()
        .toUpperCase();
      if (!/^\d{8,24}$/.test(bankAccount)) {
        throw new Error("Please enter a valid bank account number (8–24 digits).");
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
      const upi = String(d.upiId ?? "")
        .trim()
        .toLowerCase();
      if (!isValidUpiId(upi)) {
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
  .handler(async ({ data, context }) => {
    if (
      (data.bankAccountNumber &&
        (/[•*]/.test(data.bankAccountNumber) || !/^\d{8,24}$/.test(data.bankAccountNumber))) ||
      (data.upiId && (/[•*]/.test(data.upiId) || !isValidUpiId(data.upiId)))
    ) {
      throw new Error("Invalid or masked payout details cannot be saved.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);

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
  .middleware([requireSupabaseAuth])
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
      files: d.files !== undefined ? d.files : undefined,
    };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ownerProfile = await assertStoreProfileOwner(
      supabaseAdmin,
      data.profileId,
      context.userId,
    );

    if (!isPaid(ownerProfile.plan)) {
      throw new Error(
        "Forbidden (403): Upgrade to Pro or Business to create or manage store products.",
      );
    }

    // Validate storagePath ownership upfront before mutating product or files
    if (data.files !== undefined) {
      for (const file of data.files) {
        const rawPath = String(file.storagePath ?? "");
        if (rawPath) {
          // Same check the download path applies before signing: plain
          // relative path inside the owner's folder, nothing else.
          if (!isSafeProductFileStoragePath(rawPath, context.userId)) {
            throw new Error("Forbidden (403): Invalid file storage path ownership.");
          }
        } else if (!file.id) {
          throw new Error("File storage path is required for new product files.");
        }
      }
    }

    // Check payout settings if publishing for sale (admin accounts bypass payout review lock)
    if (data.status === "published" && data.priceInr > 0) {
      const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
        _user_id: context.userId,
        _role: "admin",
      });
      const isCreatorAdmin = Boolean(isAdmin);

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
        .eq("id", productId)
        .eq("profile_id", data.profileId);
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

    // 2. Sync product_files if files array was explicitly provided
    if (data.files !== undefined) {
      const { data: existingRows } = productId
        ? await supabaseAdmin
            .from("product_files")
            .select("id, storage_path")
            .eq("product_id", productId)
        : { data: [] };

      const existingIds = new Set((existingRows ?? []).map((r: { id: string }) => r.id));

      for (const file of data.files) {
        if (file.id && !existingIds.has(file.id)) {
          throw new Error("Forbidden (403): File does not belong to this product.");
        }
      }

      const keptIds = new Set(
        data.files
          .map((f) => f.id)
          .filter((id): id is string => Boolean(id) && existingIds.has(id!)),
      );

      const removedIds = (existingRows ?? [])
        .map((r: { id: string }) => r.id)
        .filter((id: string) => !keptIds.has(id));

      if (removedIds.length > 0 && productId) {
        await supabaseAdmin
          .from("product_files")
          .delete()
          .eq("product_id", productId)
          .in("id", removedIds);
      }

      for (let i = 0; i < data.files.length; i++) {
        const file = data.files[i]!;
        // Already validated above; store it exactly as provided.
        const cleanPath = file.storagePath || "";
        const position = file.position ?? i;

        if (file.id && existingIds.has(file.id)) {
          await supabaseAdmin
            .from("product_files")
            .update({
              file_name: file.fileName,
              position,
              ...(cleanPath ? { storage_path: cleanPath } : {}),
            })
            .eq("id", file.id)
            .eq("product_id", productId!);
        } else {
          await supabaseAdmin.from("product_files").insert({
            product_id: productId,
            file_name: file.fileName,
            storage_path: cleanPath,
            size_bytes: file.sizeBytes || 0,
            mime_type: file.mimeType || "application/octet-stream",
            position,
          });
        }
      }
    }

    return { success: true, productId, slug: data.slug };
  });

export const deleteStoreProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { productId: string; profileId: string }) => ({
    productId: String(d.productId).trim(),
    profileId: String(d.profileId).trim(),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);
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

    // 1. Get profile (exclude inactive, suspended, and unpaid profiles)
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id, username, display_name, avatar_url, bio, active, plan")
      .eq("username", data.username)
      .eq("active", true)
      .maybeSingle();

    if (profErr || !profile) {
      throw new Error("Creator profile not found.");
    }

    const { data: roleRow } = await supabaseAdmin
      .from("user_roles")
      .select("suspended")
      .eq("user_id", profile.user_id)
      .maybeSingle();

    if (roleRow?.suspended) {
      throw new Error("Creator profile not found.");
    }

    if (!isPaid(profile.plan)) {
      throw new Error("Store unavailable (403): Creator store requires a paid plan.");
    }

    const publicCreator = {
      id: profile.id,
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      bio: profile.bio,
      active: profile.active,
    };

    // 2. Get product safely (avoid PostgREST .or() injection & UUID cast errors on slugs)
    let productQuery = supabaseAdmin
      .from("products")
      .select("*")
      .eq("profile_id", profile.id)
      .eq("status", "published");

    if (isValidUuid(data.slug)) {
      productQuery = productQuery.eq("id", data.slug);
    } else {
      const safeSlug = data.slug.replace(/[^a-z0-9_-]/g, "");
      if (!safeSlug) {
        throw new Error("Product not found or unavailable.");
      }
      productQuery = productQuery.eq("slug", safeSlug);
    }

    const { data: product, error: prodErr } = await productQuery.maybeSingle();

    if (prodErr || !product) {
      throw new Error("Product not found or unavailable.");
    }

    // 3. Get file list & genuine sales count in parallel (never expose storage_path or fake counts)
    const [{ data: files }, { count: salesCount }] = await Promise.all([
      supabaseAdmin
        .from("product_files")
        .select("id, file_name, size_bytes, mime_type, position")
        .eq("product_id", product.id)
        .order("position", { ascending: true }),
      supabaseAdmin
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("product_id", product.id)
        .in("status", ["paid", "fulfilled"]),
    ]);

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
      creator: publicCreator,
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

    // Rate-limit code guessing / enumeration by IP.
    await assertStoreIpRateLimit(
      supabaseAdmin,
      "store_discount_validate",
      20,
      "Too many discount code attempts. Please wait a minute and try again.",
    );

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
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      id?: string;
      profileId: string;
      code: string;
      percentOff: number;
      maxRedemptions?: number | null;
      expiresAt?: string | null;
      active?: boolean;
    }) => {
      const code = String(d.code ?? "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      if (!code || code.length < 3) throw new Error("Discount code must be at least 3 characters.");
      const percentOff = Math.min(100, Math.max(1, Math.round(Number(d.percentOff) || 10)));
      return {
        id: d.id,
        profileId: String(d.profileId).trim(),
        code,
        percentOff,
        maxRedemptions: d.maxRedemptions ? Math.max(1, Math.round(Number(d.maxRedemptions))) : null,
        expiresAt: d.expiresAt || null,
        active: d.active !== false,
      };
    },
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);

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
  .middleware([requireSupabaseAuth])
  .validator((d: { id: string; profileId: string }) => ({
    id: String(d.id).trim(),
    profileId: String(d.profileId).trim(),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);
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

const MAX_PWYW_INR = 500000;

export const initStoreCheckout = createServerFn({ method: "POST" })
  .validator((d: CreateStoreCheckoutInput) => {
    const buyerEmail = String(d.buyerEmail ?? "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    const buyerName = String(d.buyerName ?? "").trim();
    if (!buyerName) {
      throw new Error("Please enter your full name.");
    }
    const rawAmount = d.amountInr === undefined || d.amountInr === null ? 0 : Number(d.amountInr);
    if (!Number.isFinite(rawAmount) || rawAmount < 0) {
      throw new Error("Invalid payment amount.");
    }
    const roundedAmount = Math.round(rawAmount);
    if (roundedAmount > MAX_PWYW_INR) {
      throw new Error("Amount cannot exceed ₹5,00,000.");
    }
    return {
      productId: String(d.productId),
      buyerName,
      buyerEmail,
      amountInr: roundedAmount,
      discountCode: d.discountCode ? String(d.discountCode).trim().toUpperCase() : undefined,
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Rate-limit checkout/order spam by IP (also caps free-order token minting).
    await assertStoreIpRateLimit(
      supabaseAdmin,
      "store_checkout",
      10,
      "Too many checkout attempts. Please wait a minute and try again.",
    );

    // 1. Fetch product and verify creator profile is active, paid & not suspended
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("*, profile:profiles(active, user_id, plan)")
      .eq("id", data.productId)
      .eq("status", "published")
      .maybeSingle();

    const creatorProfile = product?.profile as {
      active?: boolean;
      user_id?: string;
      plan?: string;
    } | null;
    if (prodErr || !product || creatorProfile?.active === false) {
      throw new Error("Product is not available for purchase.");
    }

    if (!creatorProfile || !isPaid(creatorProfile.plan)) {
      throw new Error("Store unavailable (403): Creator store requires a paid plan.");
    }

    if (creatorProfile?.user_id) {
      const { data: roleRow } = await supabaseAdmin
        .from("user_roles")
        .select("suspended")
        .eq("user_id", creatorProfile.user_id)
        .maybeSingle();
      if (roleRow?.suspended) {
        throw new Error("Product is not available for purchase.");
      }
    }

    // 2. Determine price strictly from DB (ignore client amount unless pay_what_you_want)
    let effectivePriceInr = product.price_inr;
    if (product.pay_what_you_want) {
      const min = product.min_price_inr || 1;
      effectivePriceInr = Math.min(MAX_PWYW_INR, Math.max(min, data.amountInr));
    }

    // 3. Validate and apply discount code server-side (expiry & redemption cap enforced)
    let discountCodeId: string | null = null;
    if (data.discountCode) {
      const { data: discount } = await supabaseAdmin
        .from("discount_codes")
        .select("*")
        .eq("profile_id", product.profile_id)
        .eq("code", data.discountCode)
        .eq("active", true)
        .maybeSingle();

      const notExpired = !discount?.expires_at || new Date(discount.expires_at) >= new Date();
      const underLimit =
        discount?.max_redemptions === null ||
        discount?.max_redemptions === undefined ||
        discount.redemptions_used < discount.max_redemptions;

      if (discount && notExpired && underLimit) {
        discountCodeId = discount.id;
        const discountAmount = Math.round((effectivePriceInr * discount.percent_off) / 100);
        effectivePriceInr = Math.max(0, effectivePriceInr - discountAmount);
      }
    }

    // If Free product or 100% discount, complete immediately without Razorpay
    if (effectivePriceInr === 0) {
      // Atomically reserve the redemption before completing; a lost race
      // against the cap fails the checkout instead of over-redeeming.
      if (discountCodeId) {
        await redeemDiscountCode(supabaseAdmin, discountCodeId);
      }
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
        receipt: `rcpt_${Date.now()}_${randomHex(4)}`,
        notes: {
          productId: product.id,
          productTitle: product.title,
          buyerEmail: data.buyerEmail,
        },
      });
      rzpOrderId = rzpOrder.order_id;
    } catch (createErr: any) {
      // Sandbox orders skip real payment, so gate them on an explicit
      // allowlist (same pattern as billing isMockBillingAllowed): opt-in
      // flag AND a non-production NODE_ENV. Production, staging/preview,
      // and an unset NODE_ENV are all denied.
      const isSandboxAllowed =
        process.env["ALLOW_MOCK_BILLING"] === "true" &&
        (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test");
      if (isSandboxAllowed) {
        rzpOrderId = `order_${randomHex(8)}`;
      } else {
        throw new Error(createErr.message || "Failed to initialize payment gateway order.");
      }
    }

    // Insert pending order into orders table
    const { error: pendingErr } = await supabaseAdmin.from("orders").insert({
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

    // Atomically reserve the redemption before handing the buyer a payable
    // checkout. No money has moved yet, so a lost race against the cap
    // deletes the pending order and fails the checkout; fulfilment later
    // must not increment again. An abandoned pending order keeps its
    // redemption reserved (no release path), which is the safe direction.
    if (discountCodeId) {
      try {
        await redeemDiscountCode(supabaseAdmin, discountCodeId);
      } catch (redeemErr) {
        await supabaseAdmin.from("orders").delete().eq("razorpay_order_id", rzpOrderId);
        throw redeemErr;
      }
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

  // Fail closed before any state transition: without the dedicated secret
  // we cannot mint a token, so leave the order pending for a later retry.
  downloadTokenSecret();

  const getExistingTokenForOrder = async (orderId: string): Promise<string> => {
    const { data: existingToken } = await supabaseAdmin
      .from("download_tokens")
      .select("token")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const stored = existingToken?.token || "";
    // Current tokens are stored only as HMAC hashes and cannot be recovered;
    // the buyer already has the plaintext link in the receipt email, and can
    // resend the receipt for a fresh one. Legacy plaintext rows still return.
    return stored.startsWith("dtkh_") ? "" : stored;
  };

  // 2. Check if already fulfilled (fast path idempotency guard)
  if (order.status === "paid" || order.status === "fulfilled") {
    return {
      orderId: order.id,
      downloadToken: await getExistingTokenForOrder(order.id),
      alreadyFulfilled: true,
    };
  }

  // 3. Atomic state transition: only transition from 'pending' -> 'paid' once
  const { data: transitioned, error: updateErr } = await supabaseAdmin
    .from("orders")
    .update({
      status: "paid",
      razorpay_payment_id: params.razorpayPaymentId,
    })
    .eq("id", order.id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updateErr) {
    // Handle concurrent unique constraint on razorpay_payment_id cleanly as idempotent if already paid
    if (updateErr.code === "23505") {
      return {
        orderId: order.id,
        downloadToken: await getExistingTokenForOrder(order.id),
        alreadyFulfilled: true,
      };
    }
    throw new Error(`Failed to update order status: ${updateErr.message}`);
  }

  // Another worker (e.g. webhook vs browser callback) won the atomic transition
  if (!transitioned) {
    const { data: latest } = await supabaseAdmin
      .from("orders")
      .select("status")
      .eq("id", order.id)
      .maybeSingle();
    if (latest?.status === "paid" || latest?.status === "fulfilled") {
      return {
        orderId: order.id,
        downloadToken: await getExistingTokenForOrder(order.id),
        alreadyFulfilled: true,
      };
    }
    throw new Error(`Order ${order.id} could not transition from status ${order.status}.`);
  }

  // 4. Discount redemption was already reserved atomically at checkout
  // (redeem_discount_code RPC in initStoreCheckout); do not increment here,
  // or a webhook/browser-callback race would double-count it.

  // 5. Generate unguessable 30-day download token, max 5 downloads
  const downloadToken = `dtk_${randomBase64Url(24)}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin.from("download_tokens").insert({
    order_id: order.id,
    token: hashDownloadToken(downloadToken),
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

    // Rate-limit payment-verification probing by IP.
    await assertStoreIpRateLimit(
      supabaseAdmin,
      "store_verify_payment",
      20,
      "Too many payment verification attempts. Please wait a minute and try again.",
    );

    // 1. Fetch order by razorpay_order_id
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("razorpay_order_id", data.razorpayOrderId)
      .maybeSingle();

    if (error || !order) {
      throw new Error("Order record not found.");
    }

    // 2. Enforce product & buyer binding before any status short-circuit
    if (order.product_id !== data.productId) {
      throw new Error("Order does not match the requested product.");
    }

    if (order.buyer_email && order.buyer_email.toLowerCase() !== data.buyerEmail) {
      throw new Error("Order does not match the buyer email.");
    }

    // 3. Cryptographic payment signature verification BEFORE status short-circuit
    const isSignatureValid = verifyRazorpayPaymentSignature({
      orderId: data.razorpayOrderId,
      paymentId: data.razorpayPaymentId,
      signature: data.razorpaySignature,
    });

    if (!isSignatureValid) {
      // Log attempt: IDs ONLY, never secrets
      console.warn(
        `[Razorpay Verification] Signature mismatch for order ${data.razorpayOrderId}, payment ${data.razorpayPaymentId}`,
      );
      // Leave order pending, create no fulfilment
      throw new Error("Payment could not be verified.");
    }

    if (order.razorpay_payment_id && order.razorpay_payment_id !== data.razorpayPaymentId) {
      throw new Error("Payment ID does not match the recorded transaction for this order.");
    }

    // 4. Fulfil exactly once (idempotent if already paid)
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

  // Fail closed before recording the order: no secret, no download token.
  downloadTokenSecret();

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

  // 2. Discount redemption was already reserved atomically at checkout
  // (redeem_discount_code RPC in initStoreCheckout); do not increment here.

  // 3. Generate random, unguessable download token valid for 30 days, max 5 downloads
  const token = `dtk_${randomBase64Url(24)}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin.from("download_tokens").insert({
    order_id: order.id,
    token: hashDownloadToken(token),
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

  // Fetch product and creator details in one join
  const { data: product } = await supabaseAdmin
    .from("products")
    .select("title, profile_id, profile:profiles(display_name, username)")
    .eq("id", params.productId)
    .maybeSingle();

  const prof = product?.profile as { display_name?: string | null; username?: string } | null;
  const sellerName =
    prof?.display_name || (prof?.username ? `@${prof.username}` : "QRslice Creator");
  const productTitle = product?.title || "Digital Product";
  const safeTitle = escapeHtml(productTitle);
  const safeSeller = escapeHtml(sellerName);
  const safeOrderId = escapeHtml(params.orderId);
  const downloadLink = `https://qrslice.com/d/${encodeURIComponent(params.token)}`;

  const resendKey = process.env["RESEND_API_KEY"];
  if (resendKey) {
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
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
              <h2 style="color: #2E1065; font-size: 22px; font-weight: 800; margin-bottom: 8px;">Your purchase: ${safeTitle}</h2>
              <p style="color: #6B7280; font-size: 14px; margin-top: 0;">Thank you for your order with ${safeSeller} on QRslice.</p>
              
              <div style="background: #F6F3FF; border: 1px solid #EDE9FE; border-radius: 12px; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0; font-size: 13px;"><strong>Product:</strong> ${safeTitle}</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Price Paid:</strong> ₹${params.amountInr} (Includes 18% GST)</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Seller:</strong> ${safeSeller}</p>
                <p style="margin: 4px 0; font-size: 13px;"><strong>Order ID:</strong> ${safeOrderId}</p>
              </div>

              <div style="text-align: center; margin: 28px 0;">
                <a href="${downloadLink}" style="background: #7C3AED; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
                  Download Your Files
                </a>
              </div>

              <p style="color: #6B7280; font-size: 12px; line-height: 1.5; margin-top: 24px; border-top: 1px solid #E5E7EB; padding-top: 16px;">
                Download links are valid for 30 days (up to 5 downloads). If expired, you can enter your email to refresh access anytime.
              </p>
            </div>
          `,
        }),
      });
      return true;
    } catch {
      // ignore timeout/network error cleanly
    }
  }

  return false;
}

export const getStoreDownloadDetails = createServerFn({ method: "POST" })
  .validator((d: { token: string }) => ({ token: String(d.token ?? "").trim() }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 0. Rate limit token probing by IP (in-memory fallback, never fail-open)
    {
      const rlKey = await storeIpKey("store_dl_info");
      const allowed = await checkStoreRateLimit(supabaseAdmin, rlKey, 60);
      if (!allowed) {
        return {
          expired: true as const,
          message: "Too many download requests. Please wait a minute and try again.",
        };
      }
    }

    // 1. Fetch token without mutating downloads_used (stored as HMAC hash;
    // legacy plaintext rows accepted until they expire).
    const { data: tokenRow, error: tokErr } = await supabaseAdmin
      .from("download_tokens")
      .select("*, order:orders(*)")
      .in("token", downloadTokenLookupValues(data.token))
      .maybeSingle();

    if (tokErr || !tokenRow) {
      return {
        expired: true as const,
        message:
          "This download link has expired. Enter your email below to have the receipt re-sent.",
      };
    }

    // 2. Check expiration & max downloads
    const isExpired = new Date(tokenRow.expires_at) < new Date();
    const isLimitReached = tokenRow.downloads_used >= tokenRow.max_downloads;

    if (isExpired || isLimitReached) {
      return {
        expired: true as const,
        message:
          "This download link has expired. Enter your email below to have the receipt re-sent.",
      };
    }

    // 3. Check order status (revoked upon refund)
    const order = tokenRow.order as Order | null;
    if (!order || (order.status !== "paid" && order.status !== "fulfilled") || !order.product_id) {
      return {
        expired: true as const,
        message: "This order has been refunded or cancelled. Download access is no longer active.",
      };
    }

    // 4. Fetch product title & file metadata (no signed URLs and no downloads_used increment)
    const [{ data: product }, { data: files }] = await Promise.all([
      supabaseAdmin.from("products").select("title").eq("id", order.product_id).maybeSingle(),
      supabaseAdmin
        .from("product_files")
        .select("id, file_name, size_bytes")
        .eq("product_id", order.product_id)
        .order("position", { ascending: true }),
    ]);

    return {
      expired: false as const,
      files: (files ?? []).map((f) => ({
        id: f.id,
        fileName: f.file_name,
        sizeBytes: f.size_bytes || undefined,
      })),
      remainingDownloads: Math.max(0, tokenRow.max_downloads - tokenRow.downloads_used),
      maxDownloads: tokenRow.max_downloads,
      downloadsUsed: tokenRow.downloads_used,
      expiresAt: tokenRow.expires_at,
      productTitle: product?.title || undefined,
      orderId: order.id,
    };
  });

export const serveStoreDownload = createServerFn({ method: "POST" })
  .validator((d: { token: string }) => ({ token: String(d.token).trim() }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 0. Rate limit token probing by IP (in-memory fallback, never fail-open)
    {
      const rlKey = await storeIpKey("store_dl");
      const allowed = await checkStoreRateLimit(supabaseAdmin, rlKey, 30);
      if (!allowed) {
        return {
          expired: true,
          message: "Too many download requests. Please wait a minute and try again.",
        };
      }
    }

    // 1. Fetch token (stored as HMAC hash; legacy plaintext rows accepted
    // until they expire).
    const { data: tokenRow, error: tokErr } = await supabaseAdmin
      .from("download_tokens")
      .select("*, order:orders(*)")
      .in("token", downloadTokenLookupValues(data.token))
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
    if (!order || (order.status !== "paid" && order.status !== "fulfilled") || !order.product_id) {
      return {
        expired: true,
        message: "This order has been refunded or cancelled. Download access is no longer active.",
      };
    }

    // 4. Atomic increment download count (RPC with optimistic CAS retry fallback)
    let consumedTok: { downloads_used: number; max_downloads: number } | null = null;
    try {
      const rpcFn = supabaseAdmin.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
      const { data: rpcData, error: rpcErr } = await rpcFn("consume_download_token", {
        _token_id: tokenRow.id,
      });
      if (!rpcErr) {
        if (Array.isArray(rpcData) && rpcData[0]) {
          consumedTok = rpcData[0] as { downloads_used: number; max_downloads: number };
        } else if (rpcData && !Array.isArray(rpcData) && typeof rpcData === "object") {
          consumedTok = rpcData as { downloads_used: number; max_downloads: number };
        }
      }
    } catch {
      // Fallback to optimistic CAS loop below
    }

    if (!consumedTok) {
      let currentUsed = tokenRow.downloads_used;
      let currentMax = tokenRow.max_downloads;
      const MAX_CAS_ATTEMPTS = 16;

      for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt++) {
        if (currentUsed >= currentMax) {
          break;
        }
        const { data: casRow, error: casErr } = await supabaseAdmin
          .from("download_tokens")
          .update({ downloads_used: currentUsed + 1 })
          .eq("id", tokenRow.id)
          .eq("downloads_used", currentUsed)
          .lt("downloads_used", currentMax)
          .select("downloads_used, max_downloads")
          .maybeSingle();

        if (!casErr && casRow) {
          consumedTok = {
            downloads_used: casRow.downloads_used,
            max_downloads: casRow.max_downloads ?? currentMax,
          };
          break;
        }

        const { data: freshTok, error: freshErr } = await supabaseAdmin
          .from("download_tokens")
          .select("downloads_used, max_downloads")
          .eq("id", tokenRow.id)
          .maybeSingle();

        if (freshErr || !freshTok) {
          break;
        }
        currentUsed = freshTok.downloads_used;
        currentMax = freshTok.max_downloads;
      }
    }

    if (!consumedTok) {
      return {
        expired: true,
        message:
          "This download link has reached its download limit. Enter your email below to have the receipt re-sent.",
      };
    }

    // 5. Fetch product owner & files (enforce owner-folder prefix before service-role signing)
    const { data: productRow } = await supabaseAdmin
      .from("products")
      .select("profile:profiles(user_id)")
      .eq("id", order.product_id)
      .maybeSingle();
    const ownerUserId = (productRow?.profile as { user_id?: string } | null)?.user_id ?? "";

    const { data: files } = await supabaseAdmin
      .from("product_files")
      .select("file_name, storage_path, size_bytes")
      .eq("product_id", order.product_id)
      .order("position", { ascending: true });

    // 6. Generate signed URLs in parallel for private product-files bucket (valid 15 minutes = 900s)
    const signedEntries = await Promise.all(
      (files ?? []).map(async (f) => {
        const cleanPath = f.storage_path;
        if (!isSafeProductFileStoragePath(cleanPath, ownerUserId)) {
          return null;
        }
        const { data: signed } = await supabaseAdmin.storage
          .from("product-files")
          .createSignedUrl(cleanPath, 900);
        if (!signed?.signedUrl) return null;
        return {
          fileName: f.file_name,
          signedUrl: signed.signedUrl,
          sizeBytes: f.size_bytes || undefined,
        };
      }),
    );
    const fileDownloads = signedEntries.filter(
      (entry): entry is { fileName: string; signedUrl: string; sizeBytes: number | undefined } =>
        entry !== null,
    );

    return {
      expired: false,
      files: fileDownloads,
      remainingDownloads: Math.max(0, consumedTok.max_downloads - consumedTok.downloads_used),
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

    // Rate-limit resend requests per IP to prevent email bombing & order
    // enumeration (in-memory fallback, never fail-open).
    {
      const rlKey = await storeIpKey("store_resend");
      const allowed = await checkStoreRateLimit(supabaseAdmin, rlKey, 5);
      if (!allowed) {
        throw new Error("Too many receipt requests. Please wait a minute and try again.");
      }
    }

    // Per-email cap as well, so rotating IPs cannot bomb one inbox or keep
    // revoking a buyer's live download link.
    {
      const day = new Date().toISOString().slice(0, 10);
      const emailKey = sha256Hex(`store_resend_email:${data.email}:${day}`).slice(0, 32);
      const allowed = await checkStoreRateLimit(supabaseAdmin, emailKey, 3);
      if (!allowed) {
        throw new Error("Too many receipt requests. Please wait a minute and try again.");
      }
    }

    // Lookup paid order matching email (and tokenOrOrderId when provided)
    let orderQuery = supabaseAdmin
      .from("orders")
      .select("*")
      .eq("buyer_email", data.email)
      .in("status", ["paid", "fulfilled"]);

    if (data.tokenOrOrderId) {
      if (isValidUuid(data.tokenOrOrderId)) {
        orderQuery = orderQuery.eq("id", data.tokenOrOrderId);
      } else {
        const { data: tokenRow } = await supabaseAdmin
          .from("download_tokens")
          .select("order_id")
          .in("token", downloadTokenLookupValues(data.tokenOrOrderId))
          .maybeSingle();

        if (!tokenRow?.order_id) {
          throw new Error("No completed order found for this email address.");
        }
        orderQuery = orderQuery.eq("id", tokenRow.order_id);
      }
    }

    const { data: order, error } = await orderQuery
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !order || !order.product_id) {
      throw new Error("No completed order found for this email address.");
    }

    // Fail closed before revoking anything: no secret, no fresh token.
    downloadTokenSecret();

    // Revoke every prior token for this order (including legacy plaintext
    // rows) so only the newly emailed link works.
    await supabaseAdmin.from("download_tokens").delete().eq("order_id", order.id);

    // Generate fresh 30-day token, stored only as an HMAC hash.
    const freshToken = `dtk_${randomBase64Url(24)}`;
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await supabaseAdmin.from("download_tokens").insert({
      order_id: order.id,
      token: hashDownloadToken(freshToken),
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

// Shared balance computation helper (avoids nested serverFn invocation)
async function computeStoreBalanceCore(supabaseAdmin: any, profileId: string) {
  const [{ data: orders }, { data: payouts }] = await Promise.all([
    supabaseAdmin
      .from("orders")
      .select("*, product:products(title)")
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("payouts")
      .select("*")
      .eq("profile_id", profileId)
      .order("requested_at", { ascending: false }),
  ]);

  const allOrders = (orders ?? []) as any[];
  const allPayouts = (payouts ?? []) as any[];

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
    buyer_email: maskEmail(o.buyer_email),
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
}

export const getStoreOrdersAndBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId).trim() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);
    return await computeStoreBalanceCore(supabaseAdmin, data.profileId);
  });

const activePayoutLocks = new Map<string, Promise<unknown>>();

async function withPayoutLock<T>(profileId: string, fn: () => Promise<T>): Promise<T> {
  const prev = activePayoutLocks.get(profileId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(
    () => current,
    () => current,
  );
  activePayoutLocks.set(profileId, chained);

  try {
    await prev.catch(() => undefined);
    return await fn();
  } finally {
    release();
    if (activePayoutLocks.get(profileId) === chained) {
      activePayoutLocks.delete(profileId);
    }
  }
}

export const requestStorePayout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId).trim() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);

    return await withPayoutLock(data.profileId, async () => {
      // 1. Check approved payout settings & prevent duplicate active payout requests in parallel
      const [{ data: settings }, { data: activePayout }] = await Promise.all([
        supabaseAdmin
          .from("payout_settings")
          .select("*")
          .eq("profile_id", data.profileId)
          .maybeSingle(),
        supabaseAdmin
          .from("payouts")
          .select("id, status")
          .eq("profile_id", data.profileId)
          .in("status", ["requested", "processing"])
          .limit(1)
          .maybeSingle(),
      ]);

      if (!settings || settings.status !== "approved") {
        throw new Error(
          "You must have approved payout settings before you can request a payout. Please submit your bank/UPI details.",
        );
      }

      if (activePayout) {
        throw new Error(
          "You already have a payout request in progress. Please wait for it to finish before requesting another.",
        );
      }

      // 2. Check balance calculation
      const balanceRes = await computeStoreBalanceCore(supabaseAdmin, data.profileId);
      if (balanceRes.availableBalanceInr < 500) {
        throw new Error(
          "Minimum payout is ₹500. Your available balance is ₹" + balanceRes.availableBalanceInr,
        );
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

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "You already have a payout request in progress. Please wait for it to finish before requesting another.",
          );
        }
        throw new Error("Failed to submit payout request: " + (error.message || ""));
      }

      if (!payout) {
        throw new Error("Failed to submit payout request.");
      }

      // Post-insert guard for environments without partial unique index enforcement
      const { data: activeRows } = await supabaseAdmin
        .from("payouts")
        .select("id")
        .eq("profile_id", data.profileId)
        .in("status", ["requested", "processing"]);

      if ((activeRows?.length ?? 0) > 1) {
        await supabaseAdmin.from("payouts").delete().eq("id", payout.id);
        throw new Error(
          "You already have a payout request in progress. Please wait for it to finish before requesting another.",
        );
      }

      return { success: true, payoutId: payout.id, amountInr: balanceRes.availableBalanceInr };
    });
  });

export const refundStoreOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { orderId: string; profileId: string; reason?: string }) => ({
    orderId: String(d.orderId).trim(),
    profileId: String(d.profileId).trim(),
    reason: d.reason ? String(d.reason).trim() : "Requested by creator",
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertStoreProfileOwner(supabaseAdmin, data.profileId, context.userId);

    // 1. Load the order first so the gateway refund uses the recorded
    // payment and amount, never client-supplied values.
    const { data: orderToRefund, error: loadErr } = await supabaseAdmin
      .from("orders")
      .select("id, status, amount_inr, razorpay_payment_id")
      .eq("id", data.orderId)
      .eq("profile_id", data.profileId)
      .maybeSingle();
    if (loadErr || !orderToRefund || !["paid", "fulfilled"].includes(orderToRefund.status)) {
      throw new Error("Order not found or is not eligible for refund.");
    }
    if (Number(orderToRefund.amount_inr) > 0) {
      if (!orderToRefund.razorpay_payment_id) {
        throw new Error("This order has no verified gateway payment to refund.");
      }
      // 2. Refund through Razorpay BEFORE marking the order refunded;
      // a local status change alone never returns money to the buyer.
      const { createRazorpayRefund } = await import("./razorpay.server");
      await createRazorpayRefund({
        paymentId: String(orderToRefund.razorpay_payment_id),
        amountPaise: Math.round(Number(orderToRefund.amount_inr) * 100),
      });
    }

    // 3. Atomic conditional refund: only paid/fulfilled orders can be refunded
    const { data: updatedOrder, error: ordErr } = await supabaseAdmin
      .from("orders")
      .update({ status: "refunded" })
      .eq("id", data.orderId)
      .eq("profile_id", data.profileId)
      .in("status", ["paid", "fulfilled"])
      .select("id")
      .maybeSingle();

    if (ordErr) throw new Error("Failed to process refund: " + ordErr.message);
    if (!updatedOrder) {
      throw new Error("Order not found or is not eligible for refund.");
    }

    // 4. Immediately revoke any download tokens for this order
    await supabaseAdmin.from("download_tokens").delete().eq("order_id", data.orderId);

    return { success: true };
  });

// ============================================================================
// G9 — Admin Payouts, Approvals & Audits
// ============================================================================

export const getAdminStoreData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertStoreAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    // Execute independent admin audit queries in parallel for sub-100ms dashboard load
    const [
      { data: payoutQueue },
      { data: pendingSettings },
      { data: refundedOrders },
      { data: stuckOrders },
    ] = await Promise.all([
      supabaseAdmin
        .from("payouts")
        .select("*, profile:profiles(username, display_name)")
        .order("requested_at", { ascending: false }),
      supabaseAdmin
        .from("payout_settings")
        .select("*, profile:profiles(username, display_name)")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("orders")
        .select("*, product:products(title), profile:profiles(username)")
        .eq("status", "refunded")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("orders")
        .select("*, product:products(title), profile:profiles(username)")
        .eq("status", "pending")
        .lt("created_at", oneHourAgo)
        .order("created_at", { ascending: false }),
    ]);

    // Fetch payout settings for all profiles in the payoutQueue
    const profileIds = Array.from(new Set((payoutQueue ?? []).map((p) => p.profile_id)));
    const { data: creatorSettings } = profileIds.length
      ? await supabaseAdmin.from("payout_settings").select("*").in("profile_id", profileIds)
      : { data: [] };

    const settingsMap = new Map((creatorSettings ?? []).map((s) => [s.profile_id, s]));

    const maskedPayouts = (payoutQueue ?? []).map((p) => {
      const s = settingsMap.get(p.profile_id);
      const maskedDestination =
        s?.method === "upi"
          ? maskUpiId(s.upi_id)
          : s?.bank_account_number
            ? `${maskBankAccount(s.bank_account_number)} (IFSC: ${s.ifsc || "—"})`
            : "—";

      return {
        ...p,
        amountRupees: Math.round(p.amount_inr / 100),
        profileUsername: (p.profile as { username: string } | null)?.username || "unknown",
        payoutMethod: s?.method || "unknown",
        payoutAccountHolder: s?.account_holder_name || "—",
        payoutDestination: maskedDestination,
        payoutIfsc: s?.ifsc || "",
      } as typeof p & {
        amountRupees: number;
        profileUsername: string;
        payoutMethod: string;
        payoutAccountHolder: string;
        payoutDestination: string;
        payoutIfsc: string;
      };
    });

    const maskedSettings = (pendingSettings ?? []).map((s) => ({
      ...s,
      bank_account_number: s.bank_account_number ? maskBankAccount(s.bank_account_number) : null,
      upi_id: s.upi_id ? maskUpiId(s.upi_id) : null,
      maskedBankAccount: maskBankAccount(s.bank_account_number),
      maskedUpiId: maskUpiId(s.upi_id),
      profileUsername: (s.profile as { username: string } | null)?.username || "unknown",
    }));

    const maskedRefunds = (refundedOrders ?? []).map((r) => ({
      ...r,
      buyer_email: maskEmail(r.buyer_email),
      maskedBuyerEmail: maskEmail(r.buyer_email),
      productTitle: (r.product as { title: string } | null)?.title || "Digital Product",
      profileUsername: (r.profile as { username: string } | null)?.username || "unknown",
    }));

    const maskedFailedOrders = (stuckOrders ?? []).map((o) => ({
      ...o,
      buyer_email: maskEmail(o.buyer_email),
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
  .middleware([requireSupabaseAuth])
  .validator((d: { settingsId: string; status: "approved" | "rejected"; note?: string }) => ({
    settingsId: String(d.settingsId).trim(),
    status: d.status === "approved" ? ("approved" as const) : ("rejected" as const),
    note: d.note ? String(d.note).trim() : undefined,
  }))
  .handler(async ({ data, context }) => {
    await assertStoreAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("payout_settings")
      .update({
        status: data.status,
        reviewed_by: context.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.settingsId);

    if (error) throw new Error("Failed to review payout settings.");
    await supabaseAdmin.from("admin_audit_logs").insert({
      id: `log_${Date.now()}_${randomHex(4)}`,
      action: `payout_settings.${data.status}`,
      actor: context.userId,
      target: data.settingsId,
      details: data.note ? `note: ${data.note}` : "",
      created_at: new Date().toISOString(),
    });
    return { success: true };
  });

export const adminProcessPayoutRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { payoutId: string; status: "paid" | "rejected"; note?: string }) => ({
    payoutId: String(d.payoutId).trim(),
    status: d.status === "paid" ? ("paid" as const) : ("rejected" as const),
    note: d.note ? String(d.note).trim() : undefined,
  }))
  .handler(async ({ data, context }) => {
    await assertStoreAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Atomic state guard: only requested or processing payouts can transition to paid/rejected
    const { data: updated, error } = await supabaseAdmin
      .from("payouts")
      .update({
        status: data.status,
        paid_at: data.status === "paid" ? new Date().toISOString() : null,
        note: data.note || null,
      })
      .eq("id", data.payoutId)
      .in("status", ["requested", "processing"])
      .select("id")
      .maybeSingle();

    if (error) throw new Error("Failed to process payout request.");
    if (!updated) throw new Error("Payout request not found or already finalized.");
    await supabaseAdmin.from("admin_audit_logs").insert({
      id: `log_${Date.now()}_${randomHex(4)}`,
      action: `payout.${data.status}`,
      actor: context.userId,
      target: data.payoutId,
      details: data.note ? `note: ${data.note}` : "",
      created_at: new Date().toISOString(),
    });
    return { success: true };
  });
