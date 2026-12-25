import { describe, expect, it } from "vitest";
import { QR_FRAMED_PRESETS } from "@/lib/qr-framed-presets";

describe("QR framed presets (30 total)", () => {
  it("contains exactly 30 presets with unique ids", () => {
    expect(QR_FRAMED_PRESETS).toHaveLength(30);
    const ids = new Set(QR_FRAMED_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(30);
  });

  it("enforces pure white background and High (H) error correction on every preset", () => {
    for (const preset of QR_FRAMED_PRESETS) {
      expect(preset.bg, `${preset.id} bg`).toBe("#FFFFFF");
      expect(preset.errorCorrection, `${preset.id} EC`).toBe("H");
    }
  });

  it("includes all 12 round-3 presets", () => {
    const labels = new Set(QR_FRAMED_PRESETS.map((p) => p.label));
    for (const name of [
      "Violet Gradient",
      "Black Gold Luxury",
      "Mint Cafe",
      "Coral Salon",
      "Navy Corporate",
      "Wedding Ivory",
      "Neon Night",
      "Retro Sticker",
      "Minimal Mono",
      "Festival Diwali",
      "Christmas",
      "Gym Bold",
    ]) {
      expect(labels.has(name), `missing ${name}`).toBe(true);
    }
  });
});
