import { describe, expect, it, vi } from "vitest";
import { checkMfaChallengeRequired } from "@/lib/mfa-gate";

describe("Shared MFA gate (checkMfaChallengeRequired)", () => {
  it("(a) requires TOTP challenge when AAL1 and verified factor exists even if nextLevel is stale/null", async () => {
    const res = await checkMfaChallengeRequired({
      getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
        data: { currentLevel: "aal1", nextLevel: "aal1" },
        error: null,
      }),
      listFactors: vi.fn().mockResolvedValue({
        data: { totp: [{ id: "totp-1", status: "verified" }] },
        error: null,
      }),
    });
    expect(res).toEqual({ status: "required", factorId: "totp-1" });
  });

  it("(b) requires TOTP challenge for Google/OAuth AAL1 + nextLevel=aal2 + verified factor", async () => {
    const res = await checkMfaChallengeRequired({
      getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
        data: { currentLevel: "aal1", nextLevel: "aal2" },
        error: null,
      }),
      listFactors: vi.fn().mockResolvedValue({
        data: { totp: [{ id: "totp-2", status: "verified" }] },
        error: null,
      }),
    });
    expect(res).toEqual({ status: "required", factorId: "totp-2" });
  });

  it("(c) allows normal login when no verified factor exists", async () => {
    const res = await checkMfaChallengeRequired({
      getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
        data: { currentLevel: "aal1", nextLevel: "aal1" },
        error: null,
      }),
      listFactors: vi.fn().mockResolvedValue({
        data: { totp: [{ id: "totp-unverified", status: "unverified" }] },
        error: null,
      }),
    });
    expect(res).toEqual({ status: "ok" });
  });

  it("(d) fails closed if nextLevel=aal2 but no verified factor could be loaded", async () => {
    const res = await checkMfaChallengeRequired({
      getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
        data: { currentLevel: "aal1", nextLevel: "aal2" },
        error: null,
      }),
      listFactors: vi.fn().mockResolvedValue({
        data: { totp: [] },
        error: null,
      }),
    });
    expect(res.status).toBe("error");
  });

  it("(e) allows immediately when session is already AAL2", async () => {
    const res = await checkMfaChallengeRequired({
      getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
        data: { currentLevel: "aal2", nextLevel: "aal2" },
        error: null,
      }),
      listFactors: vi.fn().mockResolvedValue({
        data: { totp: [{ id: "totp-1", status: "verified" }] },
        error: null,
      }),
    });
    expect(res).toEqual({ status: "ok" });
  });
});
