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
  it("offers exactly twelve Free themes and six Pro themes", () => {
    expect(THEMES.filter((t) => !t.pro).map((t) => t.id)).toEqual([
      "violet",
      "violet-ink",
      "lavender",
      "porcelain",
      "blush",
      "ocean",
      "mint",
      "sunset",
      "sand",
      "midnight",
      "mono",
      "forest",
    ]);
    expect(THEMES.filter((t) => t.pro).map((t) => t.id)).toEqual([
      "aurora",
      "nebula",
      "prism",
      "ultraviolet",
      "noir-gold",
      "retro-pop",
    ]);
  });
  it("does not render a Pro theme on Free", () => {
    expect(allowedTheme("free", "aurora")).toBe("violet");
    expect(allowedTheme("pro", "aurora")).toBe("aurora");
    // Midnight is a classic Free theme in the current registry.
    expect(allowedTheme("free", "midnight")).toBe("midnight");
  });
  it("preserves each eligible Free theme", () => {
    for (const theme of THEMES.filter((t) => !t.pro).map((t) => t.id))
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
