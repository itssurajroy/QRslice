// Server functions for assignable printed QR inventory
// (qrslice.com/q/{code}). Security model, in one place:
//
// * Admin functions require requireSupabaseAuth plus an admin role
//   (user_roles / has_role, suspended accounts rejected, AAL2 two-factor
//   verification required; no email bootstrap, same rule as
//   admin.functions.ts). The client never decides who is admin.
// * The public resolver and claim page read through the service role
//   only; anon has no table access (migration 0017), so buyer phone,
//   sale price, notes and the claim PIN hash can never be read
//   directly. The resolver returns only a state plus, when active, the
//   destination the admin/owner set. There is no user-supplied redirect
//   parameter anywhere: open-redirect is impossible by construction.
// * Destinations are validated on write AND re-validated on every
//   resolve (public https or UPI only, no localhost/private hosts).
//   Resolve also re-checks that the owner profile (claimed codes,
//   including external/UPI destinations) and the destination profile
//   (hosted/profile destinations) are active and not suspended, and
//   that a hosted page is still published, so unpublishing a menu
//   pauses its standee instead of dead-ending. Resolve fails closed:
//   paused, suspended, unverifiable, or a database error while
//   checking never returns a destination.
// * Claim is possible only while status = 'sold', needs the one-time
//   PIN (HMAC-SHA-256 hash with the CLAIM_PIN_PEPPER server secret
//   stored, cleared on claim), is rate-limited per code + IP and per
//   account, audited on success and failure, and lands as one
//   conditional UPDATE so an assigned/active code cannot be hijacked
//   and two claimants cannot both win. Ten failed PIN attempts in
//   total (not per minute) invalidate the PIN: the code then needs an
//   admin PIN rotation before anyone can claim it. New claim windows
//   last 14 days. Claimants/owners may point a code at a hosted or
//   profile destination only if that profile is their own.
// * Owners (buyers who claimed) can edit only their own codes'
//   destination and pause/resume them, within plan limits. Sale and
//   inventory fields stay admin-only.
//
// Until migration 0017 is applied, reads report "setup-required" and
// writes return an honest message instead of crashing.

import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hostedPath, isHostedType, type HostedType, type JsonValue } from "./hosted";
import { PUBLIC_HOST } from "./validation";
import {
  QR_ASSIGNMENTS_SETUP_MESSAGE,
  dynamicQrLimit,
  generateClaimPin,
  generateQrCode,
  hostedDestinationLabel,
  isMissingQrAssignmentsTable,
  isQrAssignmentStatus,
  isQrDestinationKind,
  isQrPrintFormat,
  isQrProductType,
  isSafeQrAssignmentDestination,
  normalizeQrCode,
  resolveStandaloneDestination,
  type QrAssignmentEventRow,
  type QrAssignmentRow,
  type QrAssignmentStatus,
  type QrDestinationInput,
  type QrDestinationKind,
  type QrPrintFormat,
  type QrProductType,
  type ResolvedQrDestination,
} from "./qr-assignments";

// qr_assignments tables are not in the generated Database type until
// migration 0017 is applied and types are regenerated, so queries use
// an untyped client handle (same approach as hosted.functions.ts).

type AnyClient = any;

async function adminClient(): Promise<AnyClient> {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  if (!hasSupabaseAdminConfig()) {
    throw new Error("Server database access is not configured.");
  }
  return supabaseAdmin as AnyClient;
}

interface CallerContext {
  supabase: any;
  userId: string;
  aal?: string;

  claims?: Record<string, any>;
}

/**
 * Admin check mirroring admin.functions.ts resolveCallerAccess, plus
 * AAL2: every QR-assignment admin action (list, generate, update,
 * bulk action, assign destination, events) goes through here.
 */
async function requireAdmin(context: CallerContext): Promise<void> {
  const admin = await adminClient();
  let role: string | null = null;
  let suspended = false;
  try {
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (roleRow) {
      role = roleRow.role ?? "user";
      suspended = Boolean(roleRow.suspended);
    }
  } catch {
    // Fall through to the RPC check below.
  }
  if (role === null) {
    try {
      const { data: isAdminRpc } = await context.supabase.rpc("has_role", {
        _user_id: context.userId,
        _role: "admin",
      });
      if (isAdminRpc) role = "admin";
    } catch {
      // Ignore; the role check below fails closed.
    }
  }
  // No email-based bootstrap: user_roles is the single source of the admin
  // role (same rule as admin.functions.ts). Restore a missing owner row
  // via SQL/service role, never via an env-var email match.
  if (suspended || role !== "admin") throw new Error("Forbidden");
  requireAal2(context);
}

async function ipHash(scope: string): Promise<string> {
  let ip = "unknown";
  try {
    // Edge-set header only; forwarded headers are client-spoofable.
    ip = getRequestHeader("cf-connecting-ip") || "unknown";
  } catch {
    ip = "unknown";
  }
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${scope}:${ip}:${day}`),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

const memoryRateLimits = new Map<string, { count: number; resetAt: number }>();
function checkMemoryRateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const existing = memoryRateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    if (memoryRateLimits.size >= 2000) {
      const oldest = memoryRateLimits.keys().next().value;
      if (oldest !== undefined) memoryRateLimits.delete(oldest);
    }
    memoryRateLimits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

/** Per-minute limiter: hit_rate RPC first, bounded in-memory fallback. */
async function checkRateLimit(admin: AnyClient, key: string, limit: number): Promise<boolean> {
  try {
    const { data: allowed, error } = await admin.rpc("hit_rate", {
      _key: key.slice(0, 64),
      _limit: limit,
    });
    if (!error && typeof allowed === "boolean") return allowed;
  } catch {
    // Fall through to the in-memory limiter.
  }
  return checkMemoryRateLimit(key, limit);
}

/** Total failed PIN attempts per code before the PIN is invalidated. */
const CLAIM_PIN_MAX_FAILED_ATTEMPTS = 10;
/** Claim window for newly sold / rotated codes, in days. */
const CLAIM_WINDOW_DAYS = 14;

/**
 * Claim PINs are 6 digits, so a plain hash of the PIN is trivially
 * brute-forced offline if the table ever leaks. Store an HMAC keyed
 * with a dedicated server secret instead: without CLAIM_PIN_PEPPER
 * the stored hashes cannot be reversed by enumerating 000000-999999.
 * Fail closed in production when the pepper is missing or short;
 * outside production a fixed dev-only pepper keeps local work moving
 * (dev hashes are worthless in production, which is the point).
 * Rotating the pepper invalidates every outstanding PIN, so set it
 * once, keep it out of git, and admin-rotate PINs if it ever changes.
 */
function claimPinPepper(): string {
  const pepper = process.env["CLAIM_PIN_PEPPER"]?.trim() ?? "";
  if (pepper.length >= 32) return pepper;
  if (process.env["NODE_ENV"] === "production") {
    throw new Error(
      "Claim PINs are not configured on the server (CLAIM_PIN_PEPPER). Contact support.",
    );
  }
  return "qrslice-dev-only-claim-pin-pepper-do-not-use-in-production";
}

async function hashClaimPin(code: string, pin: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(claimPinPepper()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const buf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`qr-claim:${code}:${pin.trim()}`),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Best-effort reset of the failed-attempt counter (migration 0021
 * column). Ignores errors so PIN minting/rotation still works before
 * 0021 is applied; the audit trail is the fallback counter then.
 */
async function resetClaimFailures(admin: AnyClient, assignmentId: string): Promise<void> {
  try {
    await admin
      .from("qr_assignments")
      .update({ claim_failed_attempts: 0, claim_pin_invalidated_at: null })
      .eq("id", assignmentId);
  } catch {
    // Column not there yet (pre-0021): audit counting covers us.
  }
}

/**
 * Failed PIN attempts against the current PIN. Prefers the 0021
 * counter column; before that migration, counts claim_failed audit
 * rows since the last event that minted a fresh PIN.
 */
async function claimFailedAttempts(admin: AnyClient, assignmentId: string): Promise<number> {
  try {
    const { data, error } = await admin
      .from("qr_assignments")
      .select("claim_failed_attempts")
      .eq("id", assignmentId)
      .maybeSingle();
    if (!error && data && typeof data.claim_failed_attempts === "number") {
      return data.claim_failed_attempts;
    }
  } catch {
    // Fall through to the audit count.
  }
  try {
    const { data: resets } = await admin
      .from("qr_assignment_events")
      .select("created_at")
      .eq("assignment_id", assignmentId)
      .in("action", ["generated", "pin_rotated", "unassigned", "claimed", "mark-sold"])
      .order("created_at", { ascending: false })
      .limit(1);
    let query = admin
      .from("qr_assignment_events")
      .select("id", { count: "exact", head: true })
      .eq("assignment_id", assignmentId)
      .eq("action", "claim_failed")
      .eq("detail->>pin_mismatch", "true");
    const since = resets?.[0]?.created_at;
    if (since) query = query.gt("created_at", since);
    const { count } = await query;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Record one wrong-PIN attempt and invalidate the PIN once the total
 * reaches the cap. The 0021 RPC increments atomically (parallel
 * guesses cannot slip past the cap); before 0021, the audit count
 * plus a conditional hash-clear does the same job. Invalidation only
 * ever touches a still-sold, unowned code, so a race loser after a
 * successful claim cannot harm the winner. Returns the new total.
 */
async function recordClaimPinFailure(admin: AnyClient, assignmentId: string): Promise<number> {
  try {
    const { data, error } = await admin.rpc("qr_assignment_record_claim_failure", {
      _assignment_id: assignmentId,
      _max_attempts: CLAIM_PIN_MAX_FAILED_ATTEMPTS,
    });
    if (!error && typeof data === "number") return data;
  } catch {
    // RPC not there yet (pre-0021): audit-count path below.
  }
  const total = (await claimFailedAttempts(admin, assignmentId)) + 1;
  if (total >= CLAIM_PIN_MAX_FAILED_ATTEMPTS) {
    try {
      await admin
        .from("qr_assignments")
        .update({ claim_pin_hash: null, claim_expires_at: null })
        .eq("id", assignmentId)
        .eq("status", "sold")
        .is("owner_profile_id", null)
        .is("destination_url", null);
    } catch {
      // The pre-claim attempt check still blocks further guessing.
    }
  }
  return total;
}

async function audit(
  admin: AnyClient,
  entry: {
    assignmentId: string | null;
    code: string;
    actorUserId: string | null;
    actorKind: "admin" | "owner" | "claim" | "system";
    action: string;
    detail?: Record<string, JsonValue>;
  },
): Promise<void> {
  try {
    await admin.from("qr_assignment_events").insert({
      assignment_id: entry.assignmentId,
      code: entry.code,
      actor_user_id: entry.actorUserId,
      actor_kind: entry.actorKind,
      action: entry.action,
      detail: entry.detail ?? {},
    });
  } catch {
    // Audit must never block the operation it describes.
  }
}

const ROW_COLS =
  "id, code, product_type, print_format, batch_label, label, status, " +
  "destination_type, destination_url, destination_profile_id, " +
  "destination_hosted_type, destination_hosted_slug, destination_label, " +
  "owner_profile_id, buyer_name, buyer_phone, sale_price_inr, sold_at, " +
  "notes, pause_reason, paused_by, claim_pin_hash, claim_expires_at, claimed_at, " +
  "scans_count, last_scanned_at, assigned_by, assigned_at, created_at, updated_at";

function toRow(raw: any, ownerUsername: string | null): QrAssignmentRow {
  return {
    id: raw.id,
    code: raw.code,
    product_type: raw.product_type,
    print_format: raw.print_format,
    batch_label: raw.batch_label ?? "",
    label: raw.label ?? "",
    status: raw.status,
    destination_type: raw.destination_type ?? null,
    destination_url: raw.destination_url ?? null,
    destination_profile_id: raw.destination_profile_id ?? null,
    destination_hosted_type: raw.destination_hosted_type ?? null,
    destination_hosted_slug: raw.destination_hosted_slug ?? "",
    destination_label: raw.destination_label ?? "",
    owner_profile_id: raw.owner_profile_id ?? null,
    owner_username: ownerUsername,
    buyer_name: raw.buyer_name ?? "",
    buyer_phone: raw.buyer_phone ?? "",
    sale_price_inr: raw.sale_price_inr == null ? null : Number(raw.sale_price_inr),
    sold_at: raw.sold_at ?? null,
    notes: raw.notes ?? "",
    pause_reason: raw.pause_reason ?? "",
    // The hash itself never leaves the server.
    has_claim_pin: Boolean(raw.claim_pin_hash),
    claim_expires_at: raw.claim_expires_at ?? null,
    claimed_at: raw.claimed_at ?? null,
    scans_count: Number(raw.scans_count ?? 0),
    last_scanned_at: raw.last_scanned_at ?? null,
    assigned_by_label: raw.assigned_by ? "Admin" : null,
    assigned_at: raw.assigned_at ?? null,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

async function withOwnerUsernames(
  admin: AnyClient,

  rows: any[],
): Promise<QrAssignmentRow[]> {
  const ids = [...new Set(rows.map((r) => r.owner_profile_id).filter(Boolean))];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data: profiles } = await admin.from("profiles").select("id, username").in("id", ids);
    for (const p of profiles ?? []) names.set(p.id, p.username);
  }
  return rows.map((r) =>
    toRow(r, r.owner_profile_id ? (names.get(r.owner_profile_id) ?? null) : null),
  );
}

function setupError(error: unknown): Error {
  return isMissingQrAssignmentsTable(error)
    ? new Error(QR_ASSIGNMENTS_SETUP_MESSAGE)
    : error instanceof Error
      ? error
      : new Error("Something went wrong. Try again.");
}

/* ------------------------------------------------------------------ */
/* Destination resolution (hosted / profile need database checks)      */
/* ------------------------------------------------------------------ */

async function resolveDestination(
  admin: AnyClient,
  input: QrDestinationInput,
  options?: { ownerUserId?: string },
): Promise<ResolvedQrDestination & { profileId: string | null }> {
  if (input.kind !== "hosted" && input.kind !== "profile") {
    return { ...resolveStandaloneDestination(input), profileId: null };
  }
  const username = (input.username ?? "").trim().toLowerCase().replace(/^@/, "");
  if (!username) throw new Error("Enter the shop's QRslice username.");
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, active, user_id")
    .eq("username", username)
    .maybeSingle();
  if (!profile) throw new Error(`No QRslice profile found for @${username}.`);
  // Claimants and owners may only point their printed code at their
  // own profile/hosted pages. Without this, anyone holding a claim
  // PIN (or owning one code) could hijack traffic onto a victim
  // shop's page or impersonate it. Admin assignment passes no
  // ownerUserId and stays unrestricted. External links are the
  // claimant's own choice and are not profile destinations.
  if (options?.ownerUserId && profile.user_id !== options.ownerUserId) {
    throw new Error("You can only point this code at your own QRslice profile or hosted pages.");
  }
  if (!profile.active) throw new Error(`@${username} is not active right now.`);
  const { data: roleRow } = await admin
    .from("user_roles")
    .select("suspended")
    .eq("user_id", profile.user_id)
    .maybeSingle();
  if (roleRow?.suspended) throw new Error(`@${username} is suspended.`);

  if (input.kind === "profile") {
    return {
      kind: "profile",
      url: `https://${PUBLIC_HOST}/${profile.username}`,
      label: `QRslice profile @${profile.username}`,
      profileUsername: profile.username,
      hostedType: null,
      hostedSlug: "",
      profileId: profile.id,
    };
  }

  const type = input.hostedType;
  if (!type || !isHostedType(type)) throw new Error("Choose a hosted page type.");
  const slug = (input.hostedSlug ?? "").trim().toLowerCase();
  const { data: page, error } = await admin
    .from("hosted_pages")
    .select("id, published, title")
    .eq("profile_id", profile.id)
    .eq("type", type)
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    throw new Error(
      "Hosted pages are not set up yet (migration 0015). Assign an external link for now.",
    );
  }
  if (!page) {
    throw new Error(
      `@${username} has no ${type} page${slug ? ` at /${slug}` : ""} yet. Ask them to create it in Dashboard > Hosted pages first.`,
    );
  }
  if (!page.published) {
    throw new Error(
      `@${username}'s ${type} page is not published yet. Publish it before pointing a printed code at it.`,
    );
  }
  return {
    kind: "hosted",
    url: `https://${PUBLIC_HOST}${hostedPath(profile.username, type as HostedType, slug)}`,
    label: hostedDestinationLabel(profile.username, type as HostedType, slug),
    profileUsername: profile.username,
    hostedType: type as HostedType,
    hostedSlug: slug,
    profileId: profile.id,
  };
}

function destinationColumns(resolved: ResolvedQrDestination & { profileId: string | null }) {
  return {
    destination_type: resolved.kind,
    destination_url: resolved.url,
    destination_profile_id: resolved.profileId,
    destination_hosted_type: resolved.hostedType,
    destination_hosted_slug: resolved.hostedSlug,
    destination_label: resolved.label,
  };
}

function cleanDestinationInput(raw: QrDestinationInput): QrDestinationInput {
  const kind = String(raw?.kind ?? "");
  if (!isQrDestinationKind(kind)) throw new Error("Choose a destination type.");
  return {
    kind: kind as QrDestinationKind,
    username: raw.username ? String(raw.username).slice(0, 60) : undefined,
    hostedType:
      raw.hostedType && isHostedType(String(raw.hostedType))
        ? (raw.hostedType as HostedType)
        : undefined,
    hostedSlug: raw.hostedSlug ? String(raw.hostedSlug).slice(0, 40) : undefined,
    url: raw.url ? capDestinationUrl(String(raw.url)) : undefined,
    upiId: raw.upiId ? String(raw.upiId).slice(0, 120) : undefined,
    payeeName: raw.payeeName ? String(raw.payeeName).slice(0, 80) : undefined,
  };
}

function capDestinationUrl(url: string): string {
  // Reject, never silently truncate: a cut-off URL redirects buyers
  // to the wrong place, and unbounded URLs are a storage/abuse hole.
  if (url.length > 2048) {
    throw new Error("That destination link is too long (2048 characters max).");
  }
  return url;
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) {
    throw new Error("Enter a valid sale price in rupees.");
  }
  return Math.round(n * 100) / 100;
}

function cleanPhone(value: unknown): string {
  const phone = cleanText(value, 24).replace(/[^+0-9 ()-]/g, "");
  if (phone && phone.replace(/\D/g, "").length < 7) {
    throw new Error("Enter a valid buyer phone number, or leave it blank.");
  }
  return phone;
}

/* ------------------------------------------------------------------ */
/* Admin: list, generate, edit, actions, assign                        */
/* ------------------------------------------------------------------ */

export type ListQrAssignmentsResult =
  | {
      status: "ok";
      rows: QrAssignmentRow[];
      batches: string[];
      counts: Record<QrAssignmentStatus, number>;
      total: number;
    }
  | { status: "setup-required" };

export const listQrAssignments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      search?: string;
      status?: string;
      productType?: string;
      batch?: string;
      limit?: number;
    }) => ({
      search: cleanText(d.search, 80),
      status: d.status && isQrAssignmentStatus(d.status) ? (d.status as QrAssignmentStatus) : "",
      productType:
        d.productType && isQrProductType(d.productType) ? (d.productType as QrProductType) : "",
      batch: cleanText(d.batch, 80),
      limit: Math.min(500, Math.max(1, Number(d.limit) || 200)),
    }),
  )
  .handler(async ({ data, context }): Promise<ListQrAssignmentsResult> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      let query = admin
        .from("qr_assignments")
        .select(ROW_COLS, { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(data.limit);
      if (data.status) query = query.eq("status", data.status);
      if (data.productType) query = query.eq("product_type", data.productType);
      if (data.batch) query = query.eq("batch_label", data.batch);
      if (data.search) {
        const term = data.search.replace(/[%_,()]/g, " ").trim();
        if (term) {
          query = query.or(
            `code.ilike.%${term}%,label.ilike.%${term}%,buyer_name.ilike.%${term}%,buyer_phone.ilike.%${term}%,batch_label.ilike.%${term}%,destination_label.ilike.%${term}%`,
          );
        }
      }
      const { data: rows, error, count } = await query;
      if (error) throw error;

      const [{ data: batchRows }, { data: statusRows }] = await Promise.all([
        admin.from("qr_assignments").select("batch_label").neq("batch_label", "").limit(1000),
        admin.from("qr_assignments").select("status").limit(5000),
      ]);
      const counts = {
        generated: 0,
        printed: 0,
        sold: 0,
        assigned: 0,
        active: 0,
        paused: 0,
      } as Record<QrAssignmentStatus, number>;
      for (const r of statusRows ?? []) {
        if (isQrAssignmentStatus(r.status)) counts[r.status as QrAssignmentStatus] += 1;
      }
      return {
        status: "ok",
        rows: await withOwnerUsernames(admin, rows ?? []),
        batches: [
          ...new Set(((batchRows ?? []) as { batch_label: string }[]).map((b) => b.batch_label)),
        ].sort(),
        counts,
        total: count ?? (rows ?? []).length,
      };
    } catch (error) {
      if (isMissingQrAssignmentsTable(error)) return { status: "setup-required" };
      throw setupError(error);
    }
  });

export interface GeneratedQrBatch {
  rows: QrAssignmentRow[];
  /** Shown once: print these on the sheet/back label, never on the front. */
  claimPins: { code: string; pin: string }[];
}

export const generateQrAssignments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      count: number;
      productType: string;
      printFormat: string;
      batchLabel?: string;
      labelPrefix?: string;
    }) => {
      const count = Math.floor(Number(d.count));
      if (!Number.isFinite(count) || count < 1 || count > 200) {
        throw new Error("Generate between 1 and 200 codes at a time.");
      }
      if (!isQrProductType(d.productType)) throw new Error("Choose a product type.");
      if (!isQrPrintFormat(d.printFormat)) throw new Error("Choose a print format.");
      return {
        count,
        productType: d.productType as QrProductType,
        printFormat: d.printFormat as QrPrintFormat,
        batchLabel: cleanText(d.batchLabel, 80),
        labelPrefix: cleanText(d.labelPrefix, 80),
      };
    },
  )
  .handler(async ({ data, context }): Promise<GeneratedQrBatch> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      const created: QrAssignmentRow[] = [];
      const claimPins: { code: string; pin: string }[] = [];
      let attempts = 0;
      while (created.length < data.count && attempts < 6) {
        attempts += 1;
        const needed = data.count - created.length;
        const candidates = new Map<string, string>(); // code -> pin
        while (candidates.size < needed) {
          candidates.set(generateQrCode(), generateClaimPin());
        }
        const codes = [...candidates.keys()];
        // Collision check against inventory and the /r/ dynamic codes.
        const [{ data: existing }, { data: dynamicExisting }] = await Promise.all([
          admin.from("qr_assignments").select("code").in("code", codes),
          admin.from("dynamic_qrs").select("code").in("code", codes),
        ]);
        const taken = new Set([
          ...(existing ?? []).map((r: { code: string }) => r.code),
          ...(dynamicExisting ?? []).map((r: { code: string }) => r.code),
        ]);
        const fresh = codes.filter((c) => !taken.has(c));
        if (fresh.length === 0) continue;
        const inserts = await Promise.all(
          fresh.map(async (code, i) => ({
            code,
            product_type: data.productType,
            print_format: data.printFormat,
            batch_label: data.batchLabel,
            label: data.labelPrefix
              ? `${data.labelPrefix} ${created.length + i + 1}`.slice(0, 120)
              : "",
            status: "generated",
            claim_pin_hash: await hashClaimPin(code, candidates.get(code)!),
            created_by: context.userId,
          })),
        );
        const { data: inserted, error } = await admin
          .from("qr_assignments")
          .insert(inserts)
          .select(ROW_COLS);
        if (error) {
          // A unique race lost to a parallel batch: retry with new codes.
          if (error.code === "23505") continue;
          throw error;
        }
        for (const row of inserted ?? []) {
          claimPins.push({ code: row.code, pin: candidates.get(row.code)! });
        }
        created.push(...(await withOwnerUsernames(admin, inserted ?? [])));
        for (const row of inserted ?? []) {
          await audit(admin, {
            assignmentId: row.id,
            code: row.code,
            actorUserId: context.userId,
            actorKind: "admin",
            action: "generated",
            detail: {
              product_type: data.productType,
              print_format: data.printFormat,
              batch_label: data.batchLabel,
            },
          });
        }
      }
      if (created.length === 0) {
        throw new Error("Could not generate unique codes. Try again.");
      }
      return { rows: created, claimPins };
    } catch (error) {
      throw setupError(error);
    }
  });

export const updateQrAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      id: string;
      label?: string;
      batchLabel?: string;
      productType?: string;
      printFormat?: string;
      buyerName?: string;
      buyerPhone?: string;
      salePriceInr?: number | null;
      notes?: string;
    }) => ({
      id: String(d.id),
      label: d.label === undefined ? undefined : cleanText(d.label, 120),
      batchLabel: d.batchLabel === undefined ? undefined : cleanText(d.batchLabel, 80),
      productType:
        d.productType && isQrProductType(d.productType)
          ? (d.productType as QrProductType)
          : undefined,
      printFormat:
        d.printFormat && isQrPrintFormat(d.printFormat)
          ? (d.printFormat as QrPrintFormat)
          : undefined,
      buyerName: d.buyerName === undefined ? undefined : cleanText(d.buyerName, 120),
      buyerPhone: d.buyerPhone === undefined ? undefined : cleanPhone(d.buyerPhone),
      salePriceInr: d.salePriceInr === undefined ? undefined : cleanPrice(d.salePriceInr),
      notes: d.notes === undefined ? undefined : cleanText(d.notes, 1000),
    }),
  )
  .handler(async ({ data, context }): Promise<QrAssignmentRow> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      const updates: Record<string, unknown> = {};
      if (data.label !== undefined) updates.label = data.label;
      if (data.batchLabel !== undefined) updates.batch_label = data.batchLabel;
      if (data.productType !== undefined) updates.product_type = data.productType;
      if (data.printFormat !== undefined) updates.print_format = data.printFormat;
      if (data.buyerName !== undefined) updates.buyer_name = data.buyerName;
      if (data.buyerPhone !== undefined) updates.buyer_phone = data.buyerPhone;
      if (data.salePriceInr !== undefined) updates.sale_price_inr = data.salePriceInr;
      if (data.notes !== undefined) updates.notes = data.notes;
      if (Object.keys(updates).length === 0) throw new Error("Nothing to update.");
      const { data: row, error } = await admin
        .from("qr_assignments")
        .update(updates)
        .eq("id", data.id)
        .select(ROW_COLS)
        .single();
      if (error) throw error;
      await audit(admin, {
        assignmentId: row.id,
        code: row.code,
        actorUserId: context.userId,
        actorKind: "admin",
        action: "inventory_updated",
        detail: { fields: Object.keys(updates) },
      });
      const [mapped] = await withOwnerUsernames(admin, [row]);
      return mapped!;
    } catch (error) {
      throw setupError(error);
    }
  });

export type QrAssignmentAction =
  "mark-printed" | "mark-sold" | "activate" | "pause" | "unassign" | "rotate-pin" | "delete";

export interface QrAssignmentActionResult {
  updated: number;
  /** Fresh PINs to hand to the buyer (mark-sold / rotate-pin / unassign). */
  claimPins: { code: string; pin: string }[];
  message: string;
}

export const qrAssignmentAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      ids: string[];
      action: QrAssignmentAction;
      buyerName?: string;
      buyerPhone?: string;
      salePriceInr?: number | null;
      pauseReason?: string;
    }) => {
      const ids = [...new Set((d.ids ?? []).map(String))].slice(0, 200);
      if (ids.length === 0) throw new Error("Select at least one code.");
      const actions: QrAssignmentAction[] = [
        "mark-printed",
        "mark-sold",
        "activate",
        "pause",
        "unassign",
        "rotate-pin",
        "delete",
      ];
      if (!actions.includes(d.action)) throw new Error("Unknown action.");
      return {
        ids,
        action: d.action,
        buyerName: d.buyerName === undefined ? undefined : cleanText(d.buyerName, 120),
        buyerPhone: d.buyerPhone === undefined ? undefined : cleanPhone(d.buyerPhone),
        salePriceInr: d.salePriceInr === undefined ? undefined : cleanPrice(d.salePriceInr),
        pauseReason: cleanText(d.pauseReason, 200),
      };
    },
  )
  .handler(async ({ data, context }): Promise<QrAssignmentActionResult> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      const { data: rows, error } = await admin
        .from("qr_assignments")
        .select(ROW_COLS)
        .in("id", data.ids);
      if (error) throw error;
      if (!rows || rows.length === 0) throw new Error("No matching codes found.");

      const claimPins: { code: string; pin: string }[] = [];
      let updated = 0;
      const now = new Date().toISOString();
      const claimExpiry = new Date(Date.now() + CLAIM_WINDOW_DAYS * 864e5).toISOString();

      for (const row of rows) {
        const updates: Record<string, unknown> = {};
        let action = data.action as string;
        switch (data.action) {
          case "mark-printed":
            if (row.status !== "generated") continue;
            updates.status = "printed";
            break;
          case "mark-sold": {
            if (!["generated", "printed", "sold"].includes(row.status)) continue;
            updates.status = "sold";
            updates.sold_at = row.sold_at ?? now;
            updates.claim_expires_at = claimExpiry;
            if (data.buyerName !== undefined) updates.buyer_name = data.buyerName;
            if (data.buyerPhone !== undefined) updates.buyer_phone = data.buyerPhone;
            if (data.salePriceInr !== undefined) {
              updates.sale_price_inr = data.salePriceInr;
            }
            // A sold code must be claimable: mint a PIN if none exists
            // and return it once so the admin can hand it to the buyer.
            if (!row.claim_pin_hash) {
              const pin = generateClaimPin();
              updates.claim_pin_hash = await hashClaimPin(row.code, pin);
              claimPins.push({ code: row.code, pin });
            }
            break;
          }
          case "activate":
            if (!["assigned", "paused"].includes(row.status)) continue;
            if (row.destination_url) {
              updates.status = "active";
            } else if (row.sold_at) {
              // Paused before claim (e.g. unpaid): resume to claimable.
              updates.status = "sold";
            } else {
              continue;
            }
            updates.pause_reason = "";
            updates.paused_by = null;
            break;
          case "pause":
            if (!["active", "assigned", "sold"].includes(row.status)) continue;
            updates.status = "paused";
            updates.pause_reason = data.pauseReason;
            // Admin pauses are sticky: the owner cannot clear them
            // (enforced in updateMyQrAssignment via paused_by).
            updates.paused_by = "admin";
            action = "paused";
            break;
          case "unassign": {
            // Back to claimable stock: destination and owner cleared, a
            // fresh PIN minted (the old buyer must not reclaim it).
            const pin = generateClaimPin();
            updates.destination_type = null;
            updates.destination_url = null;
            updates.destination_profile_id = null;
            updates.destination_hosted_type = null;
            updates.destination_hosted_slug = "";
            updates.destination_label = "";
            updates.owner_profile_id = null;
            updates.claimed_by = null;
            updates.claimed_at = null;
            updates.assigned_by = null;
            updates.assigned_at = null;
            updates.pause_reason = "";
            updates.paused_by = null;
            updates.claim_pin_hash = await hashClaimPin(row.code, pin);
            updates.status = row.sold_at ? "sold" : "printed";
            if (row.sold_at) updates.claim_expires_at = claimExpiry;
            claimPins.push({ code: row.code, pin });
            action = "unassigned";
            break;
          }
          case "rotate-pin": {
            if (row.owner_profile_id || row.destination_url) continue;
            const pin = generateClaimPin();
            updates.claim_pin_hash = await hashClaimPin(row.code, pin);
            if (row.status === "sold") updates.claim_expires_at = claimExpiry;
            claimPins.push({ code: row.code, pin });
            action = "pin_rotated";
            break;
          }
          case "delete":
            // Only unsold stock can be deleted; a sold/active printed
            // code must be paused or unassigned, never vanished.
            if (!["generated", "printed"].includes(row.status)) continue;
            break;
        }

        if (data.action === "delete") {
          const { error: deleteError } = await admin
            .from("qr_assignments")
            .delete()
            .eq("id", row.id)
            .in("status", ["generated", "printed"]);
          if (deleteError) throw deleteError;
          updated += 1;
          continue;
        }
        const { error: updateError } = await admin
          .from("qr_assignments")
          .update(updates)
          .eq("id", row.id);
        if (updateError) throw updateError;
        // A freshly minted PIN starts with a clean failure counter.
        if (updates.claim_pin_hash) await resetClaimFailures(admin, row.id);
        updated += 1;
        await audit(admin, {
          assignmentId: row.id,
          code: row.code,
          actorUserId: context.userId,
          actorKind: "admin",
          action,
          detail: {
            from_status: row.status,
            to_status: (updates.status as string) ?? row.status,
            ...(data.action === "mark-sold" && data.salePriceInr != null
              ? { sale_price_inr: data.salePriceInr }
              : {}),
            ...(data.action === "pause" && data.pauseReason
              ? { pause_reason: data.pauseReason }
              : {}),
          },
        });
      }

      if (updated === 0) {
        throw new Error("None of the selected codes can take that action in their current status.");
      }
      return {
        updated,
        claimPins,
        message: `${updated} code${updated === 1 ? "" : "s"} updated.`,
      };
    } catch (error) {
      throw setupError(error);
    }
  });

export const assignQrDestination = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      ids: string[];
      destination: QrDestinationInput;
      activate: boolean;
      ownerUsername?: string;
      buyerName?: string;
      buyerPhone?: string;
      salePriceInr?: number | null;
    }) => {
      const ids = [...new Set((d.ids ?? []).map(String))].slice(0, 200);
      if (ids.length === 0) throw new Error("Select at least one code.");
      return {
        ids,
        destination: cleanDestinationInput(d.destination),
        activate: d.activate !== false,
        ownerUsername: cleanText(d.ownerUsername, 60).toLowerCase().replace(/^@/, ""),
        buyerName: d.buyerName === undefined ? undefined : cleanText(d.buyerName, 120),
        buyerPhone: d.buyerPhone === undefined ? undefined : cleanPhone(d.buyerPhone),
        salePriceInr: d.salePriceInr === undefined ? undefined : cleanPrice(d.salePriceInr),
      };
    },
  )
  .handler(async ({ data, context }): Promise<{ updated: number; message: string }> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      const resolved = await resolveDestination(admin, data.destination);
      let ownerProfileId: string | null = null;
      if (data.ownerUsername) {
        const { data: owner } = await admin
          .from("profiles")
          .select("id")
          .eq("username", data.ownerUsername)
          .maybeSingle();
        if (!owner) throw new Error(`No QRslice profile found for @${data.ownerUsername}.`);
        ownerProfileId = owner.id;
      } else if (
        (data.destination.kind === "hosted" || data.destination.kind === "profile") &&
        resolved.profileId
      ) {
        // Pointing at a shop's own page makes that shop the owner, so
        // they can manage the code from their dashboard.
        ownerProfileId = resolved.profileId;
      }

      const now = new Date().toISOString();
      const updates: Record<string, unknown> = {
        ...destinationColumns(resolved),
        status: data.activate ? "active" : "assigned",
        pause_reason: "",
        paused_by: null,
        assigned_by: context.userId,
        assigned_at: now,
        // Manual assignment ends claimability: the PIN dies here.
        claim_pin_hash: null,
        claim_expires_at: null,
      };
      if (ownerProfileId) updates.owner_profile_id = ownerProfileId;
      if (data.buyerName !== undefined) updates.buyer_name = data.buyerName;
      if (data.buyerPhone !== undefined) updates.buyer_phone = data.buyerPhone;
      if (data.salePriceInr !== undefined) updates.sale_price_inr = data.salePriceInr;

      const { data: rows, error } = await admin
        .from("qr_assignments")
        .update(updates)
        .in("id", data.ids)
        .select("id, code, status");
      if (error) throw error;
      for (const row of rows ?? []) {
        await resetClaimFailures(admin, row.id);
        await audit(admin, {
          assignmentId: row.id,
          code: row.code,
          actorUserId: context.userId,
          actorKind: "admin",
          action: data.activate ? "assigned_active" : "assigned",
          detail: {
            destination_type: resolved.kind,
            destination_label: resolved.label,
            bulk: (rows ?? []).length > 1,
          },
        });
      }
      const updated = (rows ?? []).length;
      return {
        updated,
        message: `${updated} code${updated === 1 ? "" : "s"} now point${updated === 1 ? "s" : ""} to ${resolved.label}.`,
      };
    } catch (error) {
      throw setupError(error);
    }
  });

export const getQrAssignmentEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { id: string }) => ({ id: String(d.id) }))
  .handler(async ({ data, context }): Promise<QrAssignmentEventRow[]> => {
    await requireAdmin(context);
    const admin = await adminClient();
    try {
      const { data: rows, error } = await admin
        .from("qr_assignment_events")
        .select("id, action, actor_kind, detail, created_at")
        .eq("assignment_id", data.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (rows ?? []) as QrAssignmentEventRow[];
    } catch (error) {
      throw setupError(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Public resolver: /q/{code}                                          */
/* ------------------------------------------------------------------ */

export type QrResolveState =
  | "active"
  | "claimable"
  | "not-activated"
  | "assigned-pending"
  | "paused"
  | "not-found"
  | "setup-required";

export interface QrResolveResult {
  state: QrResolveState;
  code: string;
  productType: QrProductType | null;
  destinationUrl: string | null;
}

export const resolveQrAssignment = createServerFn({ method: "GET" })
  .validator((d: { code: string }) => ({ code: normalizeQrCode(String(d.code)) }))
  .handler(async ({ data }): Promise<QrResolveResult> => {
    const notFound: QrResolveResult = {
      state: "not-found",
      code: data.code,
      productType: null,
      destinationUrl: null,
    };
    if (!data.code || data.code.length > 12) return notFound;
    let admin: AnyClient;
    try {
      admin = await adminClient();
    } catch {
      return { ...notFound, state: "setup-required" };
    }
    try {
      // Enumeration guard: many distinct-code probes from one IP get
      // throttled long before guessing an 8-char code is feasible.
      const ip = await ipHash("qr-resolve");
      const allowed = await checkRateLimit(admin, `qr_resolve:${ip}`, 600);
      if (!allowed) return notFound;

      const { data: row, error } = await admin
        .from("qr_assignments")
        .select(
          "id, code, product_type, status, destination_type, destination_url, " +
            "destination_profile_id, destination_hosted_type, destination_hosted_slug, " +
            "owner_profile_id",
        )
        .eq("code", data.code)
        .maybeSingle();
      if (error) throw error;
      if (!row) return notFound;

      const base: QrResolveResult = {
        state: "not-found",
        code: row.code,
        productType: row.product_type,
        destinationUrl: null,
      };
      switch (row.status as QrAssignmentStatus) {
        case "generated":
        case "printed":
          return { ...base, state: "not-activated" };
        case "sold":
          return { ...base, state: "claimable" };
        case "assigned":
          return { ...base, state: "assigned-pending" };
        case "paused":
          return { ...base, state: "paused" };
        case "active":
          break;
        default:
          return notFound;
      }

      // Active: re-validate the stored destination on every scan. Only
      // admin/owner-set destinations exist, and only public https or
      // UPI targets ever redirect. Fail closed: anything that cannot
      // be verified (unknown destination kind, a hosted/profile
      // destination with no profile to check, a missing/inactive/
      // suspended owner or destination profile, an unpublished hosted
      // page, or any database error while checking) returns "paused"
      // with no destination, never a redirect.
      if (!row.destination_url || !isSafeQrAssignmentDestination(row.destination_url)) {
        return { ...base, state: "paused" };
      }
      if (!isQrDestinationKind(String(row.destination_type ?? ""))) {
        return { ...base, state: "paused" };
      }
      if (
        (row.destination_type === "hosted" || row.destination_type === "profile") &&
        !row.destination_profile_id
      ) {
        return { ...base, state: "paused" };
      }
      if (
        row.destination_type === "hosted" &&
        !isHostedType(String(row.destination_hosted_type ?? ""))
      ) {
        return { ...base, state: "paused" };
      }
      // Verify the owner (claimed codes, including external/UPI
      // destinations with no destination profile) and the destination
      // profile (hosted/profile destinations, including admin-assigned
      // codes with no owner). They are usually the same profile.
      // Admin-assigned standalone destinations have neither and stay
      // live on the checks above alone.
      const profileIds = [
        ...new Set(
          [row.owner_profile_id, row.destination_profile_id].filter(
            (id): id is string => typeof id === "string" && id.length > 0,
          ),
        ),
      ];
      let destinationProfile: { id: string } | null = null;
      for (const profileId of profileIds) {
        const { data: profile, error: profileError } = await admin
          .from("profiles")
          .select("id, active, user_id")
          .eq("id", profileId)
          .maybeSingle();
        if (profileError || !profile || !profile.active || !profile.user_id) {
          return { ...base, state: "paused" };
        }
        const { data: roleRow, error: roleError } = await admin
          .from("user_roles")
          .select("suspended")
          .eq("user_id", profile.user_id)
          .maybeSingle();
        // A missing role row means "not suspended" (same rule as the
        // write path); a failed lookup means suspension is
        // unverifiable, so it must not redirect.
        if (roleError || roleRow?.suspended) return { ...base, state: "paused" };
        if (profileId === row.destination_profile_id) destinationProfile = profile;
      }
      if (row.destination_type === "hosted") {
        if (!destinationProfile) return { ...base, state: "paused" };
        const { data: page, error: pageError } = await admin
          .from("hosted_pages")
          .select("published")
          .eq("profile_id", destinationProfile.id)
          .eq("type", row.destination_hosted_type)
          .eq("slug", row.destination_hosted_slug ?? "")
          .maybeSingle();
        if (pageError || !page || !page.published) {
          return { ...base, state: "paused" };
        }
      }

      // Scan counting, rate-limited per code + IP so refreshing cannot
      // inflate a shop's numbers. Fire-and-forget: never block redirect.
      void (async () => {
        try {
          const scanIp = await ipHash("qr-scan");
          const scanAllowed = await checkRateLimit(admin, `qr_scan:${row.code}:${scanIp}`, 30);
          if (!scanAllowed) return;
          let userAgent = "";
          let referrer = "";
          try {
            userAgent = getRequestHeader("user-agent") || "";
            referrer = getRequestHeader("referer") || "";
          } catch {
            // Headers unavailable in this context.
          }
          const deviceType = /bot|crawl|spider/i.test(userAgent)
            ? "bot"
            : /ipad|tablet/i.test(userAgent)
              ? "tablet"
              : /mobile|iphone|android|ipod/i.test(userAgent)
                ? "mobile"
                : "desktop";
          await admin.rpc("qr_assignment_record_scan", {
            _assignment_id: row.id,
            _code: row.code,
            _device_type: deviceType,
            _referrer: referrer ? referrer.slice(0, 500) : null,
            _ip_hash: scanIp,
          });
        } catch {
          // Telemetry is non-blocking by design.
        }
      })();

      return { ...base, state: "active", destinationUrl: row.destination_url.trim() };
    } catch (error) {
      if (isMissingQrAssignmentsTable(error)) {
        return { ...notFound, state: "setup-required" };
      }
      return notFound;
    }
  });

/* ------------------------------------------------------------------ */
/* Buyer claim                                                         */
/* ------------------------------------------------------------------ */

export const claimQrAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: { code: string; pin: string; profileId: string; destination: QrDestinationInput }) => {
      const code = normalizeQrCode(String(d.code));
      const pin = String(d.pin ?? "").trim();
      if (!code) throw new Error("Enter the code printed on your standee.");
      if (!/^\d{6}$/.test(pin)) {
        throw new Error("Enter the 6-digit claim PIN from the back label or your seller.");
      }
      return {
        code,
        pin,
        profileId: String(d.profileId),
        destination: cleanDestinationInput(d.destination),
      };
    },
  )
  .handler(async ({ data, context }): Promise<{ code: string; message: string }> => {
    const admin = await adminClient();
    try {
      // Brute-force guard on the 6-digit PIN: 5 attempts/minute per
      // code + IP, 20/minute per code across IPs, and 10/minute per
      // account so one signed-in attacker cannot spray PINs across
      // many codes or IPs. The total-failure cap below is the hard
      // stop; these limiters only slow guessing down.
      const ip = await ipHash("qr-claim");
      const allowed = await checkRateLimit(admin, `qr_claim:${data.code}:${ip}`, 5);
      const codeAllowed = await checkRateLimit(admin, `qr_claim_code:${data.code}`, 20);
      const accountAllowed = await checkRateLimit(admin, `qr_claim_user:${context.userId}`, 10);
      if (!allowed || !codeAllowed || !accountAllowed) {
        throw new Error("Too many claim attempts. Wait a minute and try again.");
      }

      const { data: profile } = await admin
        .from("profiles")
        .select("id, username, plan, active")
        .eq("id", data.profileId)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!profile) throw new Error("Choose your QRslice profile first.");
      if (!profile.active) throw new Error("Your profile is not active right now.");

      const { data: row, error } = await admin
        .from("qr_assignments")
        .select(
          "id, code, status, owner_profile_id, destination_url, claim_expires_at, claim_pin_hash",
        )
        .eq("code", data.code)
        .maybeSingle();
      if (error) throw error;

      const fail = async (message: string, detail?: Record<string, JsonValue>): Promise<never> => {
        await audit(admin, {
          assignmentId: row?.id ?? null,
          code: data.code,
          actorUserId: context.userId,
          actorKind: "claim",
          action: "claim_failed",
          detail: { reason: message, ...(detail ?? {}) },
        });
        throw new Error(message);
      };

      if (!row) return fail("That code was not found. Check the code and try again.");
      if (
        row.owner_profile_id ||
        row.destination_url ||
        row.status === "active" ||
        row.status === "assigned"
      ) {
        return fail("This code is already set up. It cannot be claimed again.");
      }
      if (row.status === "paused") {
        return fail("This code is paused. Please contact the seller.");
      }
      if (row.status !== "sold") {
        return fail(
          "This code has not been marked as sold yet. Ask the seller to activate your purchase, then claim it.",
        );
      }
      if (row.claim_expires_at && new Date(row.claim_expires_at) < new Date()) {
        return fail("The claim window for this code has expired. Ask the seller for a fresh PIN.");
      }
      // Total-failure cap: after 10 wrong PINs the PIN is invalidated
      // (hash cleared) and only an admin rotation makes the code
      // claimable again. Checked before the PIN compare so guessing
      // cannot continue even if invalidation raced.
      if (!row.claim_pin_hash) {
        return fail(
          "This code's claim PIN is no longer valid. Ask the seller to issue a fresh PIN.",
        );
      }
      if ((await claimFailedAttempts(admin, row.id)) >= CLAIM_PIN_MAX_FAILED_ATTEMPTS) {
        return fail(
          "Too many wrong PIN attempts for this code. Ask the seller to issue a fresh PIN.",
        );
      }

      // Plan limit: Free 1 claimed dynamic code, Pro 10, Business 50.
      const { count: ownedCount } = await admin
        .from("qr_assignments")
        .select("id", { count: "exact", head: true })
        .eq("owner_profile_id", profile.id);
      const limit = dynamicQrLimit(profile.plan);
      if ((ownedCount ?? 0) >= limit) {
        return fail(
          `Your plan includes ${limit} dynamic QR code${limit === 1 ? "" : "s"}. Upgrade to Pro to claim more printed codes.`,
        );
      }

      const resolved = await resolveDestination(admin, data.destination, {
        ownerUserId: context.userId,
      });
      const pinHash = await hashClaimPin(data.code, data.pin);
      const now = new Date().toISOString();

      // The claim itself: one conditional UPDATE. It lands only while
      // the code is still sold, unowned, undestined and the PIN hash
      // matches, so a race or a hijack attempt updates zero rows.
      const { data: claimed, error: claimError } = await admin
        .from("qr_assignments")
        .update({
          ...destinationColumns(resolved),
          status: "active",
          owner_profile_id: profile.id,
          claimed_by: context.userId,
          claimed_at: now,
          assigned_by: context.userId,
          assigned_at: now,
          claim_pin_hash: null,
          claim_expires_at: null,
          pause_reason: "",
          paused_by: null,
        })
        .eq("id", row.id)
        .eq("status", "sold")
        .is("owner_profile_id", null)
        .is("destination_url", null)
        .eq("claim_pin_hash", pinHash)
        .select("id, code");
      if (claimError) throw claimError;
      if (!claimed || claimed.length === 0) {
        // Wrong PIN (or a race just lost): count it toward the total
        // cap. Only PIN mismatches count, so plan/destination errors
        // above never burn a legitimate buyer's attempts.
        const failures = await recordClaimPinFailure(admin, row.id);
        if (failures >= CLAIM_PIN_MAX_FAILED_ATTEMPTS) {
          await audit(admin, {
            assignmentId: row.id,
            code: data.code,
            actorUserId: context.userId,
            actorKind: "system",
            action: "claim_pin_invalidated",
            detail: { failed_attempts: failures },
          });
          return fail(
            "Too many wrong PIN attempts for this code. Ask the seller to issue a fresh PIN.",
            { pin_mismatch: true, failed_attempts: failures },
          );
        }
        return fail("That PIN does not match this code. Check the back label and try again.", {
          pin_mismatch: true,
          failed_attempts: failures,
        });
      }
      await resetClaimFailures(admin, row.id);

      await audit(admin, {
        assignmentId: row.id,
        code: data.code,
        actorUserId: context.userId,
        actorKind: "claim",
        action: "claimed",
        detail: {
          destination_type: resolved.kind,
          destination_label: resolved.label,
          owner_username: profile.username,
        },
      });
      return {
        code: data.code,
        message: `Your standee is live. Scans now open ${resolved.label}.`,
      };
    } catch (error) {
      throw setupError(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Owner dashboard: my claimed codes                                   */
/* ------------------------------------------------------------------ */

export type MyQrAssignmentsResult =
  | {
      status: "ok";
      rows: QrAssignmentRow[];
      plan: string;
      limit: number;
      username: string;
    }
  | { status: "setup-required" };

async function ownedProfile(admin: AnyClient, context: CallerContext, profileId: string) {
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, plan, active")
    .eq("id", profileId)
    .eq("user_id", context.userId)
    .maybeSingle();
  if (!profile) throw new Error("Profile not found.");
  return profile;
}

export const listMyQrAssignments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({ profileId: String(d.profileId) }))
  .handler(async ({ data, context }): Promise<MyQrAssignmentsResult> => {
    const admin = await adminClient();
    try {
      const profile = await ownedProfile(admin, context, data.profileId);
      const { data: rows, error } = await admin
        .from("qr_assignments")
        .select(ROW_COLS)
        .eq("owner_profile_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      // Owners never see the admin sale record.
      const mapped = (await withOwnerUsernames(admin, rows ?? [])).map((r) => ({
        ...r,
        buyer_name: "",
        buyer_phone: "",
        sale_price_inr: null,
        notes: "",
      }));
      return {
        status: "ok",
        rows: mapped,
        plan: profile.plan,
        limit: dynamicQrLimit(profile.plan),
        username: profile.username,
      };
    } catch (error) {
      if (isMissingQrAssignmentsTable(error)) return { status: "setup-required" };
      throw setupError(error);
    }
  });

export const updateMyQrAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: {
      id: string;
      profileId: string;
      destination?: QrDestinationInput;
      paused?: boolean;
      label?: string;
    }) => ({
      id: String(d.id),
      profileId: String(d.profileId),
      destination: d.destination ? cleanDestinationInput(d.destination) : undefined,
      paused: typeof d.paused === "boolean" ? d.paused : undefined,
      label: d.label === undefined ? undefined : cleanText(d.label, 120),
    }),
  )
  .handler(async ({ data, context }): Promise<{ message: string }> => {
    const admin = await adminClient();
    try {
      const profile = await ownedProfile(admin, context, data.profileId);
      const { data: row } = await admin
        .from("qr_assignments")
        .select("id, code, status, destination_url, paused_by")
        .eq("id", data.id)
        .eq("owner_profile_id", profile.id)
        .maybeSingle();
      if (!row) throw new Error("That code is not on your account.");

      // An admin pause is sticky: the owner can neither resume it nor
      // re-pause it as their own (which would make it owner-clearable).
      // Destination/label edits stay allowed and never change status.
      const adminPaused = row.status === "paused" && row.paused_by === "admin";
      if (adminPaused && data.paused !== undefined) {
        throw new Error(
          "This code was paused by QRslice support and cannot be resumed from your dashboard. Contact support.",
        );
      }

      const updates: Record<string, unknown> = {};
      if (data.destination) {
        const resolved = await resolveDestination(admin, data.destination, {
          ownerUserId: context.userId,
        });
        Object.assign(updates, destinationColumns(resolved));
        updates.assigned_by = context.userId;
        updates.assigned_at = new Date().toISOString();
        // Editing the destination never flips status: an 'assigned'
        // code stays pending admin activation, a paused code stays
        // paused, and an active code stays active.
      }
      if (data.paused !== undefined) {
        if (data.paused) {
          // Only a live code can be owner-paused. Pausing an
          // 'assigned' code would let a later owner resume flip it
          // to 'active', bypassing admin activation.
          if (row.status !== "active" && row.status !== "paused") {
            throw new Error("This code cannot be paused in its current status.");
          }
          updates.status = "paused";
          updates.paused_by = "owner";
        } else {
          if (row.status === "assigned") {
            throw new Error(
              "This code has not been activated yet, so it cannot be resumed from your dashboard.",
            );
          }
          if (row.status !== "paused" && row.status !== "active") {
            throw new Error("This code cannot be resumed in its current status.");
          }
          if (!row.destination_url && !data.destination) {
            throw new Error("Set a destination before resuming this code.");
          }
          updates.status = "active";
          updates.pause_reason = "";
          // Only an owner (or legacy null) pause is owner-clearable;
          // admin pauses were rejected above.
          if (row.paused_by === "owner" || row.paused_by == null) {
            updates.paused_by = null;
          }
        }
      }
      if (data.label !== undefined) updates.label = data.label;
      if (Object.keys(updates).length === 0) throw new Error("Nothing to update.");

      let updateQuery = admin
        .from("qr_assignments")
        .update(updates)
        .eq("id", row.id)
        .eq("owner_profile_id", profile.id);
      if (data.paused !== undefined) {
        // Race guard: if support paused the code after the read above,
        // an owner pause/resume must not overwrite paused_by='admin'.
        updateQuery = updateQuery.or("paused_by.is.null,paused_by.eq.owner");
      }
      const { data: updatedRows, error } = await updateQuery.select("id");
      if (error) throw error;
      if (!updatedRows || updatedRows.length === 0) {
        throw new Error(
          "This code was paused by QRslice support and cannot be changed from your dashboard. Contact support.",
        );
      }
      await audit(admin, {
        assignmentId: row.id,
        code: row.code,
        actorUserId: context.userId,
        actorKind: "owner",
        action: data.destination ? "destination_updated" : data.paused ? "paused" : "resumed",
        detail: { fields: Object.keys(updates) },
      });
      return { message: "Your printed code was updated. No reprint needed." };
    } catch (error) {
      throw setupError(error);
    }
  });
