export type WizardStepId = "account" | "username" | "goal" | "template" | "links" | "finish";

export type WizardGoal = "creator" | "cafe" | "salon" | "freelancer" | "business" | "personal";

export interface WizardDraft {
  step: WizardStepId;
  username: string;
  goal: WizardGoal | null;
  theme: string;
  links: Array<{ title: string; url: string }>;
  completed: boolean;
}

export const WIZARD_STEPS: readonly WizardStepId[] = [
  "account",
  "username",
  "goal",
  "template",
  "links",
  "finish",
] as const;

export const WIZARD_STORAGE_KEY = "qrslice_onboarding_wizard_v1";

export const GOAL_TO_THEME: Record<WizardGoal, string> = {
  creator: "violet",
  cafe: "warm",
  salon: "rose",
  freelancer: "slate",
  business: "navy",
  personal: "minimal",
};

export function createInitialWizardDraft(): WizardDraft {
  return {
    step: "account",
    username: "",
    goal: null,
    theme: "violet",
    links: [],
    completed: false,
  };
}

export function sanitizeWizardUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
}

export function validateWizardUsername(raw: string): { valid: boolean; reason?: string } {
  const clean = sanitizeWizardUsername(raw);
  if (clean.length < 3) return { valid: false, reason: "Username must be at least 3 characters." };
  if (clean.length > 30) return { valid: false, reason: "Username must be 30 characters or less." };
  if (!/^[a-z0-9_]+$/.test(clean)) {
    return { valid: false, reason: "Use letters, numbers, and underscores only." };
  }
  return { valid: true };
}

export function getRecommendedTheme(goal: WizardGoal | null): string {
  if (!goal) return "violet";
  return GOAL_TO_THEME[goal] ?? "violet";
}

export function getStepIndex(step: WizardStepId): number {
  return WIZARD_STEPS.indexOf(step);
}

export function nextWizardStep(step: WizardStepId): WizardStepId {
  const idx = getStepIndex(step);
  return WIZARD_STEPS[Math.min(idx + 1, WIZARD_STEPS.length - 1)] ?? "finish";
}

export function prevWizardStep(step: WizardStepId): WizardStepId {
  const idx = getStepIndex(step);
  return WIZARD_STEPS[Math.max(idx - 1, 0)] ?? "account";
}

export function canSkipStep(step: WizardStepId): boolean {
  return step === "goal" || step === "template" || step === "links";
}

export function skipWizardStep(step: WizardStepId): WizardStepId {
  return canSkipStep(step) ? nextWizardStep(step) : step;
}

/**
 * Persists only non-sensitive wizard state (never passwords or tokens).
 */
export function saveWizardDraft(
  draft: WizardDraft,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return;
    const safe: WizardDraft = {
      step: draft.step,
      username: sanitizeWizardUsername(draft.username),
      goal: draft.goal,
      theme: draft.theme,
      links: draft.links.slice(0, 3).map((l) => ({
        title: String(l.title ?? "").slice(0, 80),
        url: String(l.url ?? "").slice(0, 300),
      })),
      completed: Boolean(draft.completed),
    };
    store.setItem(WIZARD_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage errors in private mode.
  }
}

export function loadWizardDraft(storage?: Pick<Storage, "getItem"> | null): WizardDraft | null {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) return null;
    const raw = store.getItem(WIZARD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WizardDraft>;
    const validStep = parsed.step && WIZARD_STEPS.includes(parsed.step) ? parsed.step : "account";
    return {
      step: validStep,
      username: typeof parsed.username === "string" ? sanitizeWizardUsername(parsed.username) : "",
      goal: parsed.goal && parsed.goal in GOAL_TO_THEME ? parsed.goal : null,
      theme: typeof parsed.theme === "string" && parsed.theme ? parsed.theme : "violet",
      links: Array.isArray(parsed.links) ? parsed.links.slice(0, 3) : [],
      completed: Boolean(parsed.completed),
    };
  } catch {
    return null;
  }
}

export function clearWizardDraft(storage?: Pick<Storage, "removeItem"> | null): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    store?.removeItem(WIZARD_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
