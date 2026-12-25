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
