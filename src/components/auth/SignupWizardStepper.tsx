import { WIZARD_STEPS, getStepIndex, type WizardStepId } from "@/lib/signup-wizard";

const STEP_LABELS: Record<WizardStepId, string> = {
  account: "Account",
  username: "Username",
  goal: "Goal",
  template: "Template",
  links: "Links",
  finish: "Finish",
};

interface SignupWizardStepperProps {
  currentStep?: WizardStepId;
}

/**
 * Accessible, mobile-first progress stepper for the 6-step QRslice onboarding flow.
 * Uses the existing signup-wizard state machine without touching auth backend logic.
 */
export function SignupWizardStepper({ currentStep = "account" }: SignupWizardStepperProps) {
  const activeIndex = getStepIndex(currentStep);
  const progressPct = Math.round(((activeIndex + 1) / WIZARD_STEPS.length) * 100);

  return (
    <div className="mb-5 space-y-2" aria-label="Signup progress">
      <div className="flex items-center justify-between text-xs font-bold text-[#4B4763]">
        <span>
          Step {activeIndex + 1} of {WIZARD_STEPS.length}: {STEP_LABELS[currentStep]}
        </span>
        <span className="text-[#5738F5]">{progressPct}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-[#EEEAFE]"
      >
        <div
          className="h-full rounded-full bg-[#5738F5] transition-all duration-300 motion-reduce:transition-none"
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <ol className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-semibold">
        {WIZARD_STEPS.map((step, idx) => {
          const isCurrent = idx === activeIndex;
          const isDone = idx < activeIndex;
          return (
            <li
              key={step}
              className={`rounded-full px-2 py-0.5 ${
                isCurrent
                  ? "bg-[#5738F5] text-white"
                  : isDone
                    ? "bg-[#EEEAFE] text-[#4328D9]"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {STEP_LABELS[step]}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
