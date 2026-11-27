import { describe, expect, it } from "vitest";
import { validateUsername, isSafeUrl, clickThroughRate, validateRupees } from "@/lib/validation";
import { toCsv, sanitizeCsvCell } from "@/lib/csv";

describe("username rules", () => {
  it("accepts valid", () => expect(validateUsername("suraj_99").ok).toBe(true));
  it("rejects short", () => expect(validateUsername("ab").ok).toBe(false));
  it("rejects 31 chars", () => expect(validateUsername("a".repeat(31)).ok).toBe(false));
  it("rejects uppercase/hyphen", () => {
    expect(validateUsername("Suraj").ok).toBe(false);
    expect(validateUsername("a-b-c").ok).toBe(false);
  });
  it("rejects reserved", () => {
    for (const name of ["admin", "pricing", "features", "about", "tools", "dashboard", "api"]) {
      expect(validateUsername(name)).toEqual({ ok: false, message: "This username is reserved" });
    }
  });
});
describe("url allow-list", () => {
  it("allows https", () => expect(isSafeUrl("https://x.com")).toBe(true));
  it("blocks http non-local", () => expect(isSafeUrl("http://x.com")).toBe(false));
  it("allows http localhost", () => expect(isSafeUrl("http://localhost:3000")).toBe(true));
  it("blocks javascript/data/file", () => {
    for (const u of ["javascript:alert(1)", "data:text/html,x", "file:///etc"])
      expect(isSafeUrl(u)).toBe(false);
  });
  it("allows upi pay and wa.me", () => {
    expect(isSafeUrl("upi://pay?pa=a@b")).toBe(true);
    expect(isSafeUrl("https://wa.me/91999")).toBe(true);
  });
});
describe("ctr", () => {
  it("1 decimal", () => expect(clickThroughRate(1, 3)).toBe("33.3%"));
  it("zero views", () => expect(clickThroughRate(0, 0)).toBe("0.0%"));
});
describe("money", () => {
  it("min Rs.10", () => {
    expect(validateRupees(9).ok).toBe(false);
    expect(validateRupees(10).ok).toBe(true);
  });
  it("whole rupees", () => expect(validateRupees("10.5").ok).toBe(false));
});
describe("csv formula injection protection", () => {
  it("neutralizes leading formula triggers", () => {
    expect(sanitizeCsvCell("=1+1")).toBe("'=1+1");
    expect(sanitizeCsvCell("+cmd")).toBe("'+cmd");
    expect(sanitizeCsvCell("-5")).toBe("'-5");
    expect(sanitizeCsvCell("@SUM")).toBe("'@SUM");
  });
  it("leaves normal text untouched", () => {
    expect(sanitizeCsvCell("user@example.com")).toBe("user@example.com");
    expect(sanitizeCsvCell("normal_text")).toBe("normal_text");
  });
  it("properly quotes and sanitizes in toCsv", () => {
    const csv = toCsv([["=cmd|foo,bar", "safe_val"]]);
    expect(csv).toBe(`"'=cmd|foo,bar",safe_val`);
  });
});
