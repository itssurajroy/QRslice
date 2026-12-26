import { describe, it, expect } from "vitest";
import {
  canSkipStep,
  clearWizardDraft,
  createInitialWizardDraft,
  getRecommendedTheme,
  loadWizardDraft,
  nextWizardStep,
  prevWizardStep,
  saveWizardDraft,
  skipWizardStep,
  validateWizardUsername,
} from "@/lib/signup-wizard";

describe("signup-wizard state machine", () => {
  it("moves forward, backward, and skips only safe steps", () => {
    expect(nextWizardStep("account")).toBe("username");
    expect(nextWizardStep("finish")).toBe("finish");
    expect(prevWizardStep("account")).toBe("account");
    expect(prevWizardStep("goal")).toBe("username");

    expect(canSkipStep("account")).toBe(false);
    expect(canSkipStep("username")).toBe(false);
    expect(canSkipStep("goal")).toBe(true);
    expect(canSkipStep("template")).toBe(true);
    expect(canSkipStep("links")).toBe(true);
    expect(skipWizardStep("goal")).toBe("template");
    expect(skipWizardStep("account")).toBe("account");
  });

  it("validates usernames and maps goals to recommended themes", () => {
    expect(validateWizardUsername("ab").valid).toBe(false);
    expect(validateWizardUsername("a".repeat(31)).valid).toBe(false);
    expect(validateWizardUsername("Suraj_Roy123").valid).toBe(true);
    expect(getRecommendedTheme("cafe")).toBe("warm");
    expect(getRecommendedTheme(null)).toBe("violet");
  });

  it("persists and resumes non-sensitive draft state only", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
    };
    const draft = {
      ...createInitialWizardDraft(),
      step: "template" as const,
      username: "  My_Cafe! ",
      goal: "cafe" as const,
      theme: "warm",
      links: [{ title: "Menu", url: "https://example.com" }],
    };
    saveWizardDraft(draft, storage);
    const loaded = loadWizardDraft(storage);
    expect(loaded?.step).toBe("template");
    expect(loaded?.username).toBe("my_cafe");
    expect(loaded?.goal).toBe("cafe");
    expect(loaded?.theme).toBe("warm");
    expect(JSON.stringify(loaded)).not.toContain("password");

    clearWizardDraft(storage);
    expect(loadWizardDraft(storage)).toBeNull();
  });
});
