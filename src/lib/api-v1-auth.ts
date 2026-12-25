/**
 * Reusable Bearer qrs_... API key authentication helper for /api/v1/* endpoints.
 * Verifies SHA-256 key_hash against public.api_keys, rejects revoked keys,
 * and checks required scopes without ever logging plaintext tokens.
 */
export interface ApiKeyRecord {
  id: string;
  user_id: string;
  scopes: string[];
  rate_limit_per_min: number;
  revoked_at: string | null;
}

export function extractBearerKey(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith("bearer ")) return null;
  const token = trimmed.slice(7).trim();
  if (!token.startsWith("qrs_") || token.length < 16) return null;
  return token;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function hasRequiredScope(key: ApiKeyRecord, requiredScope: string): boolean {
  if (key.revoked_at) return false;
  return key.scopes.includes(requiredScope);
}

const RATE_WINDOW_MS = 60_000;
const MAX_RATE_KEYS = 2000;
const apiKeyCounters = new Map<string, { count: number; resetAt: number }>();

/**
 * Per-key fixed-window rate limiter (per minute).
 * Returns allowed=false with retryAfterSeconds when the key exceeds limitPerMin.
 */
export function checkApiKeyRateLimit(
  keyId: string,
  limitPerMin: number,
  nowMs = Date.now(),
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const limit = Math.max(1, Math.floor(limitPerMin || 60));
  const entry = apiKeyCounters.get(keyId);
  if (!entry || nowMs >= entry.resetAt) {
    if (apiKeyCounters.size >= MAX_RATE_KEYS) {
      const oldest = apiKeyCounters.keys().next().value;
      if (oldest !== undefined) apiKeyCounters.delete(oldest);
    }
    apiKeyCounters.set(keyId, { count: 1, resetAt: nowMs + RATE_WINDOW_MS });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  if (entry.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - nowMs) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count, retryAfterSeconds: 0 };
}

export function apiKeyRateLimitResponse(retryAfterSeconds: number): Response {
  return new Response(
    JSON.stringify({ error: "Rate limit exceeded", retry_after: retryAfterSeconds }),
    {
      status: 429,
      headers: {
        "content-type": "application/json",
        "retry-after": String(retryAfterSeconds),
        "cache-control": "no-store",
      },
    },
  );
}
