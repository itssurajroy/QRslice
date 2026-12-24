import { describe, expect, it } from "vitest";
import { resolveTargetedDestination } from "@/lib/qr-targeting";

describe("Phase 4: Geo, device, and A/B targeting", () => {
  const base = "https://www.qrslice.com/default";

  it("routes by country code when safe", () => {
    expect(
      resolveTargetedDestination(
        base,
        { geoUrls: { IN: "https://www.qrslice.com/in", US: "javascript:alert(1)" } },
        { country: "in" },
      ),
    ).toBe("https://www.qrslice.com/in");
    expect(
      resolveTargetedDestination(
        base,
        { geoUrls: { US: "javascript:alert(1)" } },
        { country: "US" },
      ),
    ).toBe(base);
  });

  it("routes by mobile vs desktop", () => {
    const rules = {
      mobileUrl: "https://www.qrslice.com/m",
      desktopUrl: "https://www.qrslice.com/d",
    };
    expect(resolveTargetedDestination(base, rules, { isMobile: true })).toBe(rules.mobileUrl);
    expect(resolveTargetedDestination(base, rules, { isMobile: false })).toBe(rules.desktopUrl);
  });

  it("splits deterministically with A/B weights", () => {
    const rules = {
      abVariants: [
        { url: "https://www.qrslice.com/a", weight: 70 },
        { url: "https://www.qrslice.com/b", weight: 30 },
      ],
    };
    expect(resolveTargetedDestination(base, rules, { random: 0.2 })).toBe(
      "https://www.qrslice.com/a",
    );
    expect(resolveTargetedDestination(base, rules, { random: 0.85 })).toBe(
      "https://www.qrslice.com/b",
    );
  });
});
