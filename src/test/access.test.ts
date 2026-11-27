import { describe, expect, it } from "vitest";
import { adminDestination, allowedTheme, canUse, pageLimit, qrSize } from "@/lib/access";
import { THEMES } from "@/lib/plans";

describe("panel access", () => {
  it("sends logged-out visitors to sign-in", () =>
    expect(adminDestination(false, false)).toBe("/sign-in"));
  it("sends normal users away from admin", () =>
    expect(adminDestination(true, false)).toBe("/dashboard"));
  it("allows admins to open admin", () => expect(adminDestination(true, true)).toBe("/admin"));
});
describe("pricing entitlements", () => {
  it("limits Free to one page", () => expect(pageLimit("free")).toBe(1));
  it("limits Pro to one page", () => expect(pageLimit("pro")).toBe(1));
  it("allows Business three pages", () => expect(pageLimit("business")).toBe(3));
  it("offers exactly three Free themes", () =>
    expect(THEMES.filter((t) => !t.pro).map((t) => t.id)).toEqual([
      "violet-ink",
      "violet",
      "lavender",
    ]));
  it("does not render a previously paid theme on Free", () => {
    expect(allowedTheme("free", "midnight")).toBe("violet");
    expect(allowedTheme("pro", "midnight")).toBe("midnight");
  });
  it("preserves each eligible Free theme", () => {
    for (const theme of ["violet-ink", "violet", "lavender"])
      expect(allowedTheme("free", theme)).toBe(theme);
  });
  it.each([
    "store",
    "media-kit",
    "lead-capture",
    "full-analytics",
    "custom-background",
    "remove-branding",
    "high-res-qr",
  ] as const)("locks %s on Free and enables it on paid plans", (feature) => {
    expect(canUse("free", feature)).toBe(false);
    expect(canUse("pro", feature)).toBe(true);
    expect(canUse("business", feature)).toBe(true);
  });
  it("restricts custom domains to Business", () => {
    expect(canUse("free", "custom-domain")).toBe(false);
    expect(canUse("pro", "custom-domain")).toBe(false);
    expect(canUse("business", "custom-domain")).toBe(true);
  });
  it("restricts priority support to Business", () => {
    expect(canUse("pro", "priority-support")).toBe(false);
    expect(canUse("business", "priority-support")).toBe(true);
  });
  it("provides standard QR on Free", () => expect(qrSize("free")).toBe(512));
  it("provides high-resolution QR on Pro", () => expect(qrSize("pro")).toBe(2048));
});
