import { describe, expect, it } from "vitest";
import { evaluateAndResolveQr, verifySaltedSha256Password } from "@/lib/qr-runtime-resolver";

describe("QR runtime resolver (/r/$code Phases 3-5)", () => {
  const base = "https://www.qrslice.com/menu";

  it("blocks expired, one-time used, scan-limited, and password-protected QRs", () => {
    expect(
      evaluateAndResolveQr(
        {
          isActive: true,
          scanCount: 0,
          defaultDestination: base,
          expiresAt: "2020-01-01T00:00:00Z",
        },
        { now: new Date("2026-12-25T00:00:00Z") },
      ),
    ).toEqual({ allowed: false, reason: "expired" });

    expect(
      evaluateAndResolveQr({
        isActive: true,
        scanCount: 1,
        oneTime: true,
        defaultDestination: base,
      }),
    ).toEqual({ allowed: false, reason: "one_time_used" });

    expect(
      evaluateAndResolveQr({
        isActive: true,
        scanCount: 5,
        maxScans: 5,
        defaultDestination: base,
      }),
    ).toEqual({ allowed: false, reason: "scan_limit" });

    expect(
      evaluateAndResolveQr({
        isActive: true,
        scanCount: 0,
        passwordHash: "abc:def",
        defaultDestination: base,
      }),
    ).toEqual({ allowed: false, reason: "password_required" });
  });

  it("applies targeting rules, appends UTM params, and blocks unsafe URLs", () => {
    const res = evaluateAndResolveQr(
      {
        isActive: true,
        scanCount: 0,
        defaultDestination: base,
        redirectRules: {
          mobileUrl: "https://www.qrslice.com/mobile",
          desktopUrl: "https://www.qrslice.com/desktop",
        },
        utm: { source: "qr", medium: "print", campaign: "diwali" },
      },
      { isMobile: true },
    );
    expect(res).toEqual({
      allowed: true,
      destinationUrl:
        "https://www.qrslice.com/mobile?utm_source=qr&utm_medium=print&utm_campaign=diwali",
    });

    expect(
      evaluateAndResolveQr({
        isActive: true,
        scanCount: 0,
        defaultDestination: "javascript:alert(1)",
      }),
    ).toEqual({ allowed: false, reason: "unsafe_url" });
  });

  it("verifies salted SHA-256 passwords accurately", async () => {
    const salt = "test-salt";
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`${salt}:secret123`),
    );
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const stored = `${salt}:${hex}`;
    expect(await verifySaltedSha256Password("secret123", stored)).toBe(true);
    expect(await verifySaltedSha256Password("wrong", stored)).toBe(false);
    expect(await verifySaltedSha256Password("secret123", "malformed")).toBe(false);
  });
});
