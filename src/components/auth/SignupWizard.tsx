import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { SignupWizardStepper } from "@/components/auth/SignupWizardStepper";
import { useUsernameAvailability } from "@/components/dashboard/useUsernameAvailability";
import { buildSyncQrSvgDataUrl } from "@/components/qr/qr-utils";
import {
  canSkipStep,
  clearWizardDraft,
  createInitialWizardDraft,
  getRecommendedTheme,
  loadWizardDraft,
  nextWizardStep,
  prevWizardStep,
  sanitizeWizardUsername,
  saveWizardDraft,
  skipWizardStep,
  validateWizardUsername,
  type WizardDraft,
  type WizardGoal,
  type WizardStepId,
} from "@/lib/signup-wizard";

const GOAL_OPTIONS: ReadonlyArray<{ id: WizardGoal; label: string; desc: string }> = [
  { id: "creator", label: "Creator", desc: "Instagram bio, videos & UPI tips" },
  { id: "cafe", label: "Cafe / Restaurant", desc: "Menu QR, reviews & payments" },
  { id: "salon", label: "Salon / Studio", desc: "Services, bookings & WhatsApp" },
  { id: "freelancer", label: "Freelancer", desc: "Portfolio, rate card & UPI" },
  { id: "business", label: "Business", desc: "Storefront, contact & dynamic QR" },
  { id: "personal", label: "Personal", desc: "Simple links & contact card" },
];

const THEME_PREVIEW_STYLES: Record<
  string,
  { label: string; bg: string; card: string; text: string; accent: string }
> = {
  violet: {
    label: "Violet",
    bg: "bg-[#F4F1FF]",
    card: "bg-white border-[#DDD3FF]",
    text: "text-[#17142B]",
    accent: "bg-[#5738F5] text-white",
  },
  warm: {
    label: "Warm",
    bg: "bg-[#FFF7ED]",
    card: "bg-white border-[#FED7AA]",
    text: "text-[#431407]",
    accent: "bg-[#EA580C] text-white",
  },
  rose: {
    label: "Rose",
    bg: "bg-[#FFF1F2]",
    card: "bg-white border-[#FECDD3]",
    text: "text-[#4C0519]",
    accent: "bg-[#E11D48] text-white",
  },
  slate: {
    label: "Slate",
    bg: "bg-[#F1F5F9]",
    card: "bg-white border-[#CBD5E1]",
    text: "text-[#0F172A]",
    accent: "bg-[#1E293B] text-white",
  },
  navy: {
    label: "Navy",
    bg: "bg-[#0F172A]",
    card: "bg-[#1E293B] border-[#334155]",
    text: "text-white",
    accent: "bg-[#5738F5] text-white",
  },
  minimal: {
    label: "Minimal",
    bg: "bg-white",
    card: "bg-[#FAFAFA] border-[#E4E4E7]",
    text: "text-[#18181B]",
    accent: "bg-[#18181B] text-white",
  },
};

export function SignupWizard() {
  const [draft, setDraft] = useState<WizardDraft>(createInitialWizardDraft);
  const [hydrated, setHydrated] = useState(false);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  // Resume saved non-sensitive draft after hydration.
  useEffect(() => {
    const saved = loadWizardDraft();
    if (saved) setDraft(saved);
    setHydrated(true);
  }, []);

  // Persist non-sensitive wizard state on change.
  useEffect(() => {
    if (!hydrated) return;
    saveWizardDraft(draft);
    if (draft.username.length >= 3) {
      try {
        sessionStorage.setItem("preferred_username", draft.username);
      } catch {
        // Ignore storage errors in private mode.
      }
    }
  }, [draft, hydrated]);

  const usernameValidation = validateWizardUsername(draft.username);
  const availability = useUsernameAvailability(
    draft.step === "username" && usernameValidation.valid ? draft.username : "",
  );

  const qrPreviewUrl = useMemo(() => {
    const handle = draft.username || "yourname";
    return buildSyncQrSvgDataUrl(handle, "#5738F5");
  }, [draft.username]);

  const themeStyle = THEME_PREVIEW_STYLES[draft.theme] ?? THEME_PREVIEW_STYLES.violet!;

  const goTo = (step: WizardStepId) => setDraft((prev) => ({ ...prev, step }));

  const handleNext = () => {
    if (draft.step === "username" && draft.username && !usernameValidation.valid) return;
    const next = nextWizardStep(draft.step);
    setDraft((prev) => ({ ...prev, step: next, completed: next === "finish" }));
  };

  const handleBack = () => {
    setDraft((prev) => ({ ...prev, step: prevWizardStep(prev.step) }));
  };

  const handleSkip = () => {
    if (!canSkipStep(draft.step)) return;
    const next = skipWizardStep(draft.step);
    setDraft((prev) => ({ ...prev, step: next, completed: next === "finish" }));
  };

  const handleAddLink = () => {
    const title = linkTitle.trim();
    const url = linkUrl.trim();
    if (!title || !url) {
      setLinkError("Enter both a title and a URL.");
      return;
    }
    if (draft.links.length >= 3) {
      setLinkError("You can add up to 3 starter links here.");
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    setDraft((prev) => ({
      ...prev,
      links: [...prev.links, { title: title.slice(0, 80), url: normalizedUrl.slice(0, 300) }],
    }));
    setLinkTitle("");
    setLinkUrl("");
    setLinkError(null);
  };

  const handleRemoveLink = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index),
    }));
  };

  const handleReset = () => {
    clearWizardDraft();
    setDraft(createInitialWizardDraft());
    setLinkError(null);
  };

  return (
    <div className="space-y-4">
      <SignupWizardStepper currentStep={draft.step} />

      {draft.step === "account" && (
        <div className="space-y-4">
          <SignUpForm />
          <div className="border-t border-[#E4DEFF] pt-3 text-center">
            <button
              type="button"
              onClick={() => goTo("username")}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-[#4328D9] hover:bg-[#F4F1FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
            >
              Preview page setup steps (2–6)
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {draft.step === "username" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#17142B]">Pick your QRslice handle</h2>
            <p className="mt-1 text-xs text-[#4B4763]">
              Your QR code and page link will point to qrslice.com/
              {draft.username || "yourname"}.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="wizard-username" className="block text-xs font-bold text-[#17142B]">
              Username
            </label>
            <div className="flex items-center rounded-xl border-2 border-[#DDD3FF] bg-white px-3 focus-within:border-[#5738F5]">
              <span className="shrink-0 text-xs font-bold text-[#4B4763] select-none">
                qrslice.com/
              </span>
              <input
                id="wizard-username"
                type="text"
                value={draft.username}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    username: sanitizeWizardUsername(e.target.value),
                  }))
                }
                placeholder="yourname"
                className="min-h-11 w-full min-w-0 bg-transparent px-1.5 text-sm font-bold text-[#17142B] focus:outline-none"
              />
            </div>

            {draft.username && !usernameValidation.valid && (
              <p className="text-xs font-semibold text-rose-600">{usernameValidation.reason}</p>
            )}
            {usernameValidation.valid && availability.state === "checking" && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B4763]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Checking availability...
              </p>
            )}
            {usernameValidation.valid && availability.state === "available" && (
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Available
              </p>
            )}
            {usernameValidation.valid && availability.state === "taken" && (
              <p className="text-xs font-bold text-rose-600">Already taken — try another handle.</p>
            )}
          </div>
        </div>
      )}

      {draft.step === "goal" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#17142B]">What are you building for?</h2>
            <p className="mt-1 text-xs text-[#4B4763]">
              We will recommend a matching theme. You can change this anytime.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {GOAL_OPTIONS.map((g) => {
              const selected = draft.goal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      goal: g.id,
                      theme: getRecommendedTheme(g.id),
                    }))
                  }
                  className={`flex min-h-[74px] flex-col items-start rounded-xl border-2 p-3 text-left transition-all motion-reduce:transition-none ${
                    selected
                      ? "border-[#17142B] bg-[#EEEAFE] shadow-[3px_3px_0_#5738F5]"
                      : "border-[#E4DEFF] bg-white hover:border-[#5738F5]/60"
                  }`}
                >
                  <span className="text-xs font-extrabold text-[#17142B]">{g.label}</span>
                  <span className="mt-0.5 text-[11px] leading-snug text-[#4B4763]">{g.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {draft.step === "template" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#17142B]">Preview your starter look</h2>
            <p className="mt-1 text-xs text-[#4B4763]">
              Theme: <span className="font-bold text-[#4328D9]">{themeStyle.label}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(THEME_PREVIEW_STYLES).map(([id, style]) => (
              <button
                key={id}
                type="button"
                aria-pressed={draft.theme === id}
                onClick={() => setDraft((prev) => ({ ...prev, theme: id }))}
                className={`min-h-9 rounded-full border-2 px-3 text-xs font-bold ${
                  draft.theme === id
                    ? "border-[#17142B] bg-[#5738F5] text-white"
                    : "border-[#E4DEFF] bg-white text-[#4B4763]"
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>

          <div
            className={`mx-auto max-w-[260px] rounded-2xl border-2 border-[#17142B] p-4 shadow-[4px_4px_0_#17142B] ${themeStyle.bg}`}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#17142B] bg-[#5738F5] text-sm font-extrabold text-white">
                {(draft.username || "Q").slice(0, 1).toUpperCase()}
              </div>
              <p className={`mt-2 text-sm font-extrabold ${themeStyle.text}`}>
                @{draft.username || "yourname"}
              </p>
              <div className="mt-3 w-full space-y-2">
                {(draft.links.length > 0
                  ? draft.links
                  : [
                      { title: "My main link", url: "#" },
                      { title: "UPI Support (0% fee)", url: "#" },
                    ]
                ).map((l, idx) => (
                  <div
                    key={`${l.title}-${idx}`}
                    className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${themeStyle.card} ${themeStyle.text}`}
                  >
                    {l.title}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {draft.step === "links" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#17142B]">Add starter links</h2>
            <p className="mt-1 text-xs text-[#4B4763]">
              Optional — add up to 3 links now, or skip and edit later in your dashboard.
            </p>
          </div>
          <div className="space-y-2">
            <Input
              placeholder="Link title (e.g. Instagram or Menu)"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              className="min-h-11 rounded-xl border-2 border-[#DDD3FF] text-sm"
            />
            <Input
              placeholder="URL (e.g. https://instagram.com/yourhandle)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="min-h-11 rounded-xl border-2 border-[#DDD3FF] text-sm"
            />
            {linkError && <p className="text-xs font-semibold text-rose-600">{linkError}</p>}
            <Button
              type="button"
              variant="outline"
              onClick={handleAddLink}
              className="min-h-11 w-full rounded-xl border-2 border-[#17142B] text-xs font-bold"
            >
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add link
            </Button>
          </div>

          {draft.links.length > 0 && (
            <ul className="space-y-2">
              {draft.links.map((l, idx) => (
                <li
                  key={`${l.title}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E4DEFF] bg-[#FBFAFF] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#17142B]">{l.title}</p>
                    <p className="truncate text-[#4B4763]">{l.url}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${l.title}`}
                    onClick={() => handleRemoveLink(idx)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {draft.step === "finish" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex max-w-[160px] flex-col items-center rounded-2xl border-2 border-[#17142B] bg-white p-3 shadow-[4px_4px_0_#5738F5]">
            {qrPreviewUrl ? (
              <img
                src={qrPreviewUrl}
                alt={`Preview QR code for qrslice.com/${draft.username || "yourname"}`}
                width={128}
                height={128}
                className="h-32 w-32 rounded-lg"
              />
            ) : (
              <QrCode className="h-24 w-24 text-[#5738F5]" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#17142B]">Your setup preview is ready</h2>
            <p className="mt-1 text-xs text-[#4B4763]">
              Handle:{" "}
              <span className="font-bold text-[#17142B]">
                qrslice.com/{draft.username || "yourname"}
              </span>
              {" · "}Theme: <span className="font-bold text-[#4328D9]">{themeStyle.label}</span>
              {" · "}Links: <span className="font-bold text-[#17142B]">{draft.links.length}</span>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              onClick={() => goTo("account")}
              className="min-h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] text-sm font-extrabold text-white shadow-[3px_3px_0_#17142B] hover:bg-[#4328D9]"
            >
              Complete sign up
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-11 w-full rounded-xl border-2 border-[#E4DEFF] text-xs font-bold"
            >
              <Link to="/dashboard">Already signed in? Go to Dashboard</Link>
            </Button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 text-xs font-semibold text-[#4B4763] hover:text-[#17142B]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset draft
            </button>
          </div>
        </div>
      )}

      {/* Navigation bar for steps 2-5 */}
      {draft.step !== "account" && draft.step !== "finish" && (
        <div className="flex items-center justify-between gap-2 border-t border-[#E4DEFF] pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="min-h-11 rounded-xl border-2 border-[#E4DEFF] px-4 text-xs font-bold"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            {canSkipStep(draft.step) && (
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-11 rounded-xl px-3 text-xs font-bold text-[#4B4763] hover:bg-[#F4F1FF]"
              >
                Skip
              </button>
            )}
            <Button
              type="button"
              onClick={handleNext}
              disabled={
                draft.step === "username" && Boolean(draft.username) && !usernameValidation.valid
              }
              className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-xs font-extrabold text-white shadow-[3px_3px_0_#17142B] hover:bg-[#4328D9]"
            >
              Next
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
