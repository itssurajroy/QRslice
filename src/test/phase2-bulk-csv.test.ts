import { describe, expect, it } from "vitest";
import { buildQrCsv, escapeCsvCell, isSafeHttpUrl, parseBulkQrCsv } from "@/lib/qr-bulk-csv";

describe("Phase 2: Bulk QR CSV helpers", () => {
  it("allows valid http/https URLs and blocks unsafe schemes and localhost", () => {
    expect(isSafeHttpUrl("https://www.qrslice.com/menu")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>")).toBe(false);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(false);
    expect(isSafeHttpUrl("http://127.0.0.1/admin")).toBe(false);
  });

  it("prevents CSV formula injection", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+123")).toBe("'+123");
    expect(escapeCsvCell("Cafe, Main")).toBe('"Cafe, Main"');
  });

  it("exports CSV with headers and tags", () => {
    const csv = buildQrCsv([
      {
        code: "ABC123",
        label: "Table 1",
        destinationUrl: "https://www.qrslice.com/menu",
        status: "active",
        scanCount: 42,
        folder: "Cafe",
        tags: ["indoor", "menu"],
      },
    ]);
    expect(csv).toContain("code,label,destination_url,status,scans,folder,tags");
    expect(csv).toContain("ABC123,Table 1,https://www.qrslice.com/menu,active,42,Cafe,indoor|menu");
  });

  it("parses valid CSV rows and flags unsafe URLs", () => {
    const csv = [
      "code,label,destination_url,folder,tags",
      "Q1,Main,https://www.qrslice.com,Store,front|qr",
      "Q2,Bad,javascript:alert(1),Store,",
    ].join("\n");
    const res = parseBulkQrCsv(csv);
    expect(res.valid).toHaveLength(1);
    expect(res.valid[0]?.code).toBe("Q1");
    expect(res.valid[0]?.tags).toEqual(["front", "qr"]);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0]?.row).toBe(3);
  });
});
