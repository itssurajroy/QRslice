/**
 * Live REST API v1 handler for /api/v1/qrs (Bearer qrs_... API keys).
 * Uses SHA-256 hash lookup in public.api_keys, rejects revoked keys,
 * enforces scopes (qr:read / qr:write), and validates destination URLs.
 */
import {
  apiKeyRateLimitResponse,
  checkApiKeyRateLimit,
  extractBearerKey,
  hasRequiredScope,
  sha256Hex,
  type ApiKeyRecord,
} from "./api-v1-auth";
import { isSafeHttpUrl } from "./qr-bulk-csv";

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

const untyped = (c: unknown) => c as any;

export async function handleApiV1QrsRequest(request: Request): Promise<Response> {
  const token = extractBearerKey(request.headers.get("authorization"));
  if (!token) {
    return jsonResponse({ error: "Unauthorized: missing or invalid Bearer qrs_ API key." }, 401);
  }

  const keyHash = await sha256Hex(token);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = untyped(supabaseAdmin);

  const { data: keyRow, error: keyErr } = await db
    .from("api_keys")
    .select("id, user_id, scopes, rate_limit_per_min, revoked_at")
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (keyErr) return jsonResponse({ error: "Internal authentication error." }, 500);
  if (!keyRow || keyRow.revoked_at) {
    return jsonResponse({ error: "Unauthorized: API key invalid or revoked." }, 401);
  }

  const key = keyRow as ApiKeyRecord;
  const rl = checkApiKeyRateLimit(key.id, key.rate_limit_per_min);
  if (!rl.allowed) {
    return apiKeyRateLimitResponse(rl.retryAfterSeconds);
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id")
    .eq("user_id", key.user_id)
    .maybeSingle();
  if (!profile?.id) {
    return jsonResponse({ error: "No profile found for API key owner." }, 404);
  }

  const url = new URL(request.url);
  const statsMatch = /^\/api\/v1\/qrs\/([^/]+)\/stats\/?$/.exec(url.pathname);
  if (statsMatch) {
    if (request.method !== "GET") {
      return jsonResponse({ error: "Method not allowed." }, 405);
    }
    if (!hasRequiredScope(key, "qr:read")) {
      return jsonResponse({ error: "Forbidden: qr:read scope required." }, 403);
    }
    const code = decodeURIComponent(statsMatch[1] ?? "")
      .trim()
      .toUpperCase();
    const { data: qrRow, error: qrErr } = await db
      .from("qr_assignments")
      .select("code, label, status, scans_count, updated_at")
      .eq("code", code)
      .eq("owner_profile_id", profile.id)
      .maybeSingle();
    if (qrErr) return jsonResponse({ error: qrErr.message }, 500);
    if (!qrRow) return jsonResponse({ error: "QR code not found." }, 404);
    return jsonResponse({ data: qrRow }, 200);
  }

  if (request.method === "GET") {
    if (!hasRequiredScope(key, "qr:read")) {
      return jsonResponse({ error: "Forbidden: qr:read scope required." }, 403);
    }
    const { data: qrs, error } = await db
      .from("qr_assignments")
      .select("code, label, destination_url, status, scans_count, folder, tags, updated_at")
      .eq("owner_profile_id", profile.id)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ data: qrs ?? [] }, 200);
  }

  if (request.method === "PATCH") {
    if (!hasRequiredScope(key, "qr:write")) {
      return jsonResponse({ error: "Forbidden: qr:write scope required." }, 403);
    }
    let body: { code?: string; destination_url?: string; label?: string } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400);
    }
    const code = String(body.code ?? "")
      .trim()
      .toUpperCase();
    const dest = String(body.destination_url ?? "").trim();
    if (!code || !isSafeHttpUrl(dest)) {
      return jsonResponse(
        { error: "Valid code and public http/https destination_url required." },
        400,
      );
    }
    const { error } = await db
      .from("qr_assignments")
      .update({
        destination_url: dest,
        ...(body.label !== undefined ? { label: String(body.label).trim() || null } : {}),
      })
      .eq("code", code)
      .eq("owner_profile_id", profile.id);
    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ ok: true, code }, 200);
  }

  if (request.method === "POST") {
    if (!hasRequiredScope(key, "qr:write")) {
      return jsonResponse({ error: "Forbidden: qr:write scope required." }, 403);
    }
    let body: { code?: string; destination_url?: string; label?: string; folder?: string } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400);
    }
    const code = String(body.code ?? "")
      .trim()
      .toUpperCase();
    const dest = String(body.destination_url ?? "").trim();
    if (!code || !isSafeHttpUrl(dest)) {
      return jsonResponse(
        { error: "Valid code and public http/https destination_url required." },
        400,
      );
    }
    const { data: created, error } = await db
      .from("qr_assignments")
      .insert({
        code,
        owner_profile_id: profile.id,
        destination_url: dest,
        label: body.label?.trim() || null,
        folder: body.folder?.trim() || null,
        status: "active",
      })
      .select("code, label, destination_url, status, scans_count, folder, tags, created_at")
      .single();
    if (error) return jsonResponse({ error: error.message }, 400);
    return jsonResponse({ data: created }, 201);
  }

  if (request.method === "DELETE") {
    if (!hasRequiredScope(key, "qr:write")) {
      return jsonResponse({ error: "Forbidden: qr:write scope required." }, 403);
    }
    const url = new URL(request.url);
    const code = (url.searchParams.get("code") ?? "").trim().toUpperCase();
    if (!code) {
      return jsonResponse({ error: "Query parameter ?code= is required." }, 400);
    }
    const { error } = await db
      .from("qr_assignments")
      .update({ status: "paused" })
      .eq("code", code)
      .eq("owner_profile_id", profile.id);
    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ ok: true, code, status: "paused" }, 200);
  }

  return jsonResponse({ error: "Method not allowed." }, 405);
}
