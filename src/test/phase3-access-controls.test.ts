import { describe, expect, it } from "vitest";
import { evaluateQrAccess } from "@/lib/qr-access-controls";

describe("Phase 3: QR access controls", () => {
  it("allows active QR with no restrictions", () => {
    expect(evaluateQrAccess({ isActive: true, scanCount: 0 })).toEqual({ allowed: true });
  });

  it("blocks expired QR codes", () => {
    expect(
      evaluateQrAccess(
        { isActive: true, scanCount: 0, expiresAt: "2020-01-01T00:00:00Z" },
        { now: new Date("2026-12-24T00:00:00Z") },
      ),
    ).toEqual({ allowed: false, reason: "expired" });
  });

  it("blocks one-time QR after first scan", () => {
    expect(evaluateQrAccess({ isActive: true, oneTime: true, scanCount: 1 })).toEqual({
      allowed: false,
      reason: "one_time_used",
    });
  });

  it("blocks when maxScans is reached", () => {
    expect(evaluateQrAccess({ isActive: true, maxScans: 10, scanCount: 10 })).toEqual({
      allowed: false,
      reason: "scan_limit",
    });
  });

  it("requires password verification when passwordHash is set", () => {
    expect(evaluateQrAccess({ isActive: true, scanCount: 0, passwordHash: "salt:hash" })).toEqual({
      allowed: false,
      reason: "password_required",
    });
    expect(
      evaluateQrAccess(
        { isActive: true, scanCount: 0, passwordHash: "salt:hash" },
        { passwordVerified: true },
      ),
    ).toEqual({ allowed: true });
  });
});
