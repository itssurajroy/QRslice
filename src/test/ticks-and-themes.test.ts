import { describe, it, expect } from "vitest";
import { getThemeAnimation, THEME_ANIMATIONS } from "@/lib/theme-animations";

describe("theme-animations mapping", () => {
  it("maps neon, cafe, wedding, festival, and corporate themes to distinct animations", () => {
    expect(getThemeAnimation("neon-violet").id).toBe("neon-glow-drift");
    expect(getThemeAnimation("cafe-menu").id).toBe("cafe-warm-flow");
    expect(getThemeAnimation("wedding-gold").id).toBe("wedding-gold-shimmer");
    expect(getThemeAnimation("diwali-festival").id).toBe("festival-sparkle");
    expect(getThemeAnimation("corporate-navy").id).toBe("corporate-grid-pan");
  });

  it("falls back to minimal-mesh for unknown or empty theme keys", () => {
    expect(getThemeAnimation("").id).toBe("minimal-mesh");
    expect(getThemeAnimation(null).id).toBe("minimal-mesh");
    expect(getThemeAnimation("unknown-theme-xyz").id).toBe("minimal-mesh");
  });

  it("exposes valid CSS class names for all 6 animation specs", () => {
    const specs = Object.values(THEME_ANIMATIONS);
    expect(specs.length).toBe(6);
    for (const spec of specs) {
      expect(spec.className.startsWith("qs-anim-")).toBe(true);
      expect(spec.label.length).toBeGreaterThan(0);
    }
  });
});
