import { describe, expect, it } from "vitest";
import { isTwoFactorError } from "@/components/admin/AdminShell";

describe("Admin 2FA error detection", () => {
  it("detects AAL2 / two-factor required errors", () => {
    expect(isTwoFactorError(new Error("Forbidden: two-factor verification required"))).toBe(true);
    expect(isTwoFactorError(new Error("AAL2 session required for admin"))).toBe(true);
    expect(isTwoFactorError(new Error("MFA verification needed"))).toBe(true);
  });

  it("does not misclassify unrelated errors", () => {
    expect(isTwoFactorError(new Error("Network timeout"))).toBe(false);
    expect(isTwoFactorError(new Error("Row not found"))).toBe(false);
    expect(isTwoFactorError(null)).toBe(false);
  });
});
