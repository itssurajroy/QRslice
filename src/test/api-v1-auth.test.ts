import { describe, expect, it } from "vitest";
import { extractBearerKey, hasRequiredScope, sha256Hex } from "@/lib/api-v1-auth";

describe("API v1 Bearer auth helpers", () => {
  it("extracts valid qrs_ bearer tokens and rejects invalid headers", () => {
    expect(extractBearerKey("Bearer qrs_1234567890abcdef")).toBe("qrs_1234567890abcdef");
    expect(extractBearerKey("Basic abcdef")).toBeNull();
    expect(extractBearerKey("Bearer sk_live_wrongprefix")).toBeNull();
    expect(extractBearerKey(null)).toBeNull();
  });

  it("enforces scopes and rejects revoked keys", () => {
    expect(
      hasRequiredScope(
        { id: "1", user_id: "u1", scopes: ["qr:read"], rate_limit_per_min: 60, revoked_at: null },
        "qr:read",
      ),
    ).toBe(true);
    expect(
      hasRequiredScope(
        { id: "1", user_id: "u1", scopes: ["qr:read"], rate_limit_per_min: 60, revoked_at: null },
        "qr:write",
      ),
    ).toBe(false);
    expect(
      hasRequiredScope(
        {
          id: "1",
          user_id: "u1",
          scopes: ["qr:read"],
          rate_limit_per_min: 60,
          revoked_at: "2026-12-25T00:00:00Z",
        },
        "qr:read",
      ),
    ).toBe(false);
  });

  it("hashes keys deterministically with SHA-256", async () => {
    const h1 = await sha256Hex("qrs_test_value_1234");
    const h2 = await sha256Hex("qrs_test_value_1234");
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
