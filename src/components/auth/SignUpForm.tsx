import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getPlatformPublicStatus } from "@/lib/admin.functions";
import { sendWelcomeEmailFn } from "@/lib/social.functions";
import {
  Field,
  PasswordInput,
  PasswordStrengthMeter,
  GoogleOAuthButton,
} from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { isValidEmail } from "@/lib/validation";
import { AlertCircle, Loader2, CheckCircle2, User, Mail } from "lucide-react";

function getSafeRedirectPath(raw: unknown): string {
  if (typeof raw !== "string") return "/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/dashboard";
  }
  try {
    const parsed = new URL(trimmed, "https://qrslice.local");
    if (parsed.origin !== "https://qrslice.local") return "/dashboard";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/dashboard";
  }
}

export function SignUpForm({
  onSwitchToSignIn,
  onSuccess,
  idPrefix = "",
  compact = false,
}: {
  onSwitchToSignIn?: () => void;
  /** Called after sign-up creates a session, before redirect. */
  onSuccess?: () => void;
  idPrefix?: string;
  /** Tighter spacing for the auth popup, so the whole form fits the viewport. */
  compact?: boolean;
}) {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [receiveUpdates, setReceiveUpdates] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [signupsAllowed, setSignupsAllowed] = useState(true);
  const [preferredUsername, setPreferredUsername] = useState("");

  // Carry the homepage claim username into the popup (and this route):
  // the claim form stores it in sessionStorage before opening auth.
  useEffect(() => {
    try {
      const claimed = (sessionStorage.getItem("preferred_username") ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");
      if (claimed.length >= 3 && claimed.length <= 30) {
        setPreferredUsername(claimed);
      }
    } catch {
      // ignore storage access errors
    }
  }, []);

  const searchParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  // Checkout sends signed-out buyers here with ?plan=&cycle=. Keep that
  // intent: after sign-up they land on pricing to finish checkout instead
  // of silently dropping to the dashboard on the Free plan.
  const selectedPlanParam = searchParams?.get("plan");
  const selectedPlan =
    selectedPlanParam === "pro" || selectedPlanParam === "business" ? selectedPlanParam : null;
  const redirectTarget = getSafeRedirectPath(
    searchParams?.get("redirect") ?? (selectedPlan ? "/pricing" : null),
  );

  useEffect(() => {
    let active = true;
    getPlatformPublicStatus()
      .then((status) => {
        if (active && status && typeof status.signupsAllowed === "boolean") {
          setSignupsAllowed(status.signupsAllowed);
        }
      })
      .catch(() => {
        if (active) setSignupsAllowed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const suggestedHandle = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 30);

  // Claimed username wins until the creator types a name/brand.
  const previewHandle = suggestedHandle || preferredUsername;

  const handleGoogleSignUp = async () => {
    if (!signupsAllowed) {
      setErrors({ form: "New registrations are currently closed. Please try again later." });
      return;
    }
    try {
      setOauthBusy(true);
      setErrors({});
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}${redirectTarget}`,
        },
      });
      if (error) {
        setErrors({ form: error.message || "Failed to initialize Google sign-up." });
      }
    } catch {
      setErrors({ form: "Unable to connect to Google sign-up service." });
    } finally {
      setOauthBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupsAllowed) {
      setErrors({ form: "New registrations are currently closed. Please try again later." });
      return;
    }
    const er: Record<string, string> = {};

    if (!name.trim()) er.name = "Please enter your full name or creator handle.";
    if (!isValidEmail(email)) er.email = "Please enter a valid email address.";
    if (password.length < 8) er.password = "Password must be at least 8 characters.";
    if (!agreedToTerms) {
      er.terms = "You must agree to the Terms of Service and Privacy Policy to continue.";
    }

    setErrors(er);
    if (Object.keys(er).length > 0) return;

    setBusy(true);
    setSuccessNotice(null);

    let data: Awaited<ReturnType<typeof supabase.auth.signUp>>["data"];
    let error: Awaited<ReturnType<typeof supabase.auth.signUp>>["error"];
    try {
      ({ data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            receive_updates: receiveUpdates,
            ...(previewHandle ? { preferred_username: previewHandle } : {}),
          },
          emailRedirectTo: `${window.location.origin}${redirectTarget}`,
        },
      }));
    } catch {
      setBusy(false);
      setErrors({ form: "Unable to connect. Check your connection and try again." });
      return;
    }

    setBusy(false);

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("registered") || msg.includes("exists") || msg.includes("already in use")) {
        setErrors({ email: "This email is already registered. Please sign in instead." });
      } else if (msg.includes("password") || msg.includes("weak") || msg.includes("pwned")) {
        setErrors({
          password: "This password is too common or weak. Please choose a stronger password.",
        });
      } else {
        setErrors({ form: error.message || "Something went wrong, please try again." });
      }
      return;
    }

    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setErrors({ email: "This email is already registered. Please sign in instead." });
      return;
    }

    if (!data.session) {
      setSuccessNotice(
        selectedPlan
          ? `Account created! Please check your inbox to confirm your email, then sign in and finish your ${selectedPlan === "pro" ? "Pro" : "Business"} checkout from Pricing.`
          : "Account created! Please check your inbox to confirm your email, then sign in to your dashboard.",
      );
      return;
    }

    // Fire welcome email once, fail-soft (never blocks signup redirect).
    try {
      const sentKey = `qrslice_welcome_sent_${data.user?.id ?? "pending"}`;
      if (!sessionStorage.getItem(sentKey)) {
        sessionStorage.setItem(sentKey, "1");
        void sendWelcomeEmailFn().catch(() => undefined);
      }
    } catch {
      // Ignore storage or email errors during signup.
    }

    onSuccess?.();
    await nav({ to: redirectTarget as "/dashboard" });
  };

  return (
    <div className={compact ? "space-y-2.5" : "space-y-5"}>
      {!signupsAllowed && (
        <div
          role="status"
          className="rounded-2xl border border-[#DDD3FF] bg-[#EEEAFE] p-5 text-xs text-[#17142B] space-y-2"
        >
          <div className="flex items-center gap-2 font-bold text-[#17142B]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#4328D9]" />
            New Registrations Currently Closed
          </div>
          <p className="leading-relaxed text-[#4B4763]">
            Creator sign-ups are temporarily paused. If you already have an account, you can sign in
            below or reach out to our team for access updates.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/sign-in" className="font-bold text-primary hover:underline">
              Sign in to existing account &rarr;
            </Link>
            <Link to="/contact" className="font-semibold text-[#4328D9] hover:underline">
              Contact support
            </Link>
          </div>
        </div>
      )}

      {/* Social Sign Up */}
      <GoogleOAuthButton
        text="Sign up with Google"
        onClick={handleGoogleSignUp}
        disabled={!signupsAllowed || busy || oauthBusy}
        compact={compact}
      />

      {/* Divider */}
      <div className="relative flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-[#DDD3FF]" />
        <span className="text-xs font-medium uppercase tracking-wider text-[#52525B]">or</span>
        <div className="h-px flex-1 bg-[#DDD3FF]" />
      </div>

      {/* Success Confirmation Notice */}
      {successNotice && (
        <div
          role="status"
          className="space-y-2 rounded-2xl border border-success/30 bg-success/5 p-4 text-xs text-success motion-safe:animate-in motion-safe:fade-in sm:p-5"
        >
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Check your inbox
          </div>
          <p className="leading-relaxed text-muted-foreground">{successNotice}</p>
          <div className="pt-1">
            <button
              type="button"
              disabled={resendBusy}
              onClick={async () => {
                setResendBusy(true);
                setResendNotice(null);
                try {
                  const { error: resendError } = await supabase.auth.resend({
                    type: "signup",
                    email: email.trim(),
                    options: {
                      emailRedirectTo: `${window.location.origin}${redirectTarget}`,
                    },
                  });
                  setResendNotice(
                    resendError
                      ? "Could not resend right now. Wait a minute and try again."
                      : "Confirmation email resent. Check your inbox and spam folder.",
                  );
                } catch {
                  setResendNotice("Could not resend right now. Check your connection.");
                } finally {
                  setResendBusy(false);
                }
              }}
              className="rounded px-1 py-1 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] disabled:opacity-60"
            >
              {resendBusy ? "Resending..." : "Resend confirmation email"}
            </button>
            {resendNotice && (
              <span className="block px-1 pt-1 text-muted-foreground">{resendNotice}</span>
            )}
          </div>
          <div className="pt-1">
            <Link
              to="/sign-in"
              className="rounded px-1 py-1 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
            >
              Proceed to sign in &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* General Form Error Alert */}
      {errors.form && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-xs text-destructive flex items-start gap-2.5 motion-safe:animate-in motion-safe:fade-in"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" aria-hidden="true" />
          <div className="flex-1 leading-relaxed font-medium">{errors.form}</div>
        </div>
      )}

      {/* Sign Up Form */}
      <form onSubmit={handleSubmit} className={compact ? "space-y-2.5" : "space-y-4"} noValidate>
        <Field
          label="Your name or creator brand"
          htmlFor={`${idPrefix}name`}
          error={errors.name}
          errorId={`${idPrefix}name-error`}
          compact={compact}
          labelAside={
            compact ? (
              <span
                title={`qrslice.com/${previewHandle || "yourname"}`}
                className="min-w-0 max-w-[46%] truncate rounded-full border border-[#5738F5]/25 bg-[#EEEAFE] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#4328D9]"
              >
                qrslice.com/{previewHandle || "yourname"}
              </span>
            ) : undefined
          }
        >
          <div className={compact ? "space-y-1" : "space-y-1.5"}>
            <div className="relative">
              <input type="hidden" id={`${idPrefix}handle-hidden`} value={previewHandle} />
              <User
                aria-hidden="true"
                className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5738F5] pointer-events-none"
              />
              <Input
                id={`${idPrefix}name`}
                placeholder="Your name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.name;
                      return copy;
                    });
                  }
                }}
                autoComplete="name"
                disabled={!signupsAllowed || busy || oauthBusy}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${idPrefix}name-error` : undefined}
                className={`${compact ? "h-11" : "h-12"} pl-11 pr-5 text-sm bg-[#FBFAFF] border-[#DDD3FF] text-[#17142B] placeholder:text-[#6B6780] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15 focus-visible:border-[#5738F5] focus-visible:bg-white transition-all rounded-full ${
                  errors.name ? "border-destructive focus-visible:ring-destructive/25" : ""
                }`}
              />
            </div>
            {/* Live Handle Preview Badge (in compact mode it sits on the label row) */}
            {!compact && (
              <div className="flex min-w-0 items-center justify-between gap-3 px-1 text-xs text-[#52525B]">
                <span className="shrink-0">Your free public link:</span>
                <span
                  title={`qrslice.com/${previewHandle || "yourname"}`}
                  className="min-w-0 truncate rounded-full border border-[#5738F5]/25 bg-[#EEEAFE] px-3 py-1 font-mono font-bold text-[#4328D9]"
                >
                  qrslice.com/{previewHandle || "yourname"}
                </span>
              </div>
            )}
          </div>
        </Field>

        <Field
          label="Email address"
          htmlFor={`${idPrefix}email`}
          error={errors.email}
          errorId={`${idPrefix}signup-email-error`}
          compact={compact}
        >
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5738F5] pointer-events-none"
            />
            <Input
              id={`${idPrefix}email`}
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) {
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.email;
                    return copy;
                  });
                }
              }}
              autoComplete="email"
              disabled={!signupsAllowed || busy || oauthBusy}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${idPrefix}signup-email-error` : undefined}
              className={`${compact ? "h-11" : "h-12"} pl-11 pr-5 text-sm bg-[#FBFAFF] border-[#DDD3FF] text-[#17142B] placeholder:text-[#6B6780] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15 focus-visible:border-[#5738F5] focus-visible:bg-white transition-all rounded-full ${
                errors.email ? "border-destructive focus-visible:ring-destructive/25" : ""
              }`}
            />
          </div>
        </Field>

        <Field
          label="Password"
          htmlFor={`${idPrefix}password`}
          error={errors.password}
          errorId={`${idPrefix}signup-password-error`}
          compact={compact}
        >
          <PasswordInput
            id={`${idPrefix}password`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.password;
                  return copy;
                });
              }
            }}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
            disabled={!signupsAllowed || busy || oauthBusy}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${idPrefix}signup-password-error` : undefined}
            compact={compact}
          />
          <PasswordStrengthMeter password={password} compact={compact} />
        </Field>

        {/* Legal Consent Checkbox (DPDP Act & Terms Compliance) */}
        <div className={compact ? "space-y-1" : "space-y-1.5 pt-1"}>
          <div
            className={`flex items-start gap-2.5 ${compact ? "p-3" : "p-3.5"} rounded-2xl bg-[#F7F5FF] border border-[#EEEAFE] hover:border-[#DDD3FF] transition-colors`}
          >
            <Checkbox
              id={`${idPrefix}terms-consent`}
              checked={agreedToTerms}
              onCheckedChange={(checked) => {
                setAgreedToTerms(!!checked);
                if (checked && errors.terms) {
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.terms;
                    return copy;
                  });
                }
              }}
              className="mt-0.5"
            />
            <label
              htmlFor={`${idPrefix}terms-consent`}
              className={`text-xs text-muted-foreground ${compact ? "leading-snug" : "leading-relaxed"} select-none cursor-pointer`}
            >
              I agree to the{" "}
              <Link
                to="/terms"
                target="_blank"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-primary underline underline-offset-2 hover:text-primary/90"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                to="/privacy"
                target="_blank"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-primary underline underline-offset-2 hover:text-primary/90"
              >
                Privacy Policy
              </Link>
              , including DPDP Act 2023 data processing disclosures.
            </label>
          </div>
          {errors.terms && (
            <p
              role="alert"
              className="text-xs font-medium text-destructive flex items-center gap-1 pl-2"
            >
              <span aria-hidden="true">&bull;</span> {errors.terms}
            </p>
          )}
        </div>

        {/* Optional Creator Updates Checkbox */}
        <div className="flex items-start gap-2.5 px-2">
          <Checkbox
            id={`${idPrefix}updates-consent`}
            checked={receiveUpdates}
            onCheckedChange={(checked) => setReceiveUpdates(!!checked)}
            className="mt-0.5"
          />
          <label
            htmlFor={`${idPrefix}updates-consent`}
            className={`text-xs text-muted-foreground ${compact ? "leading-snug" : "leading-relaxed"} select-none cursor-pointer hover:text-foreground transition-colors`}
          >
            Send me creator product updates and monetization tips (optional).
          </label>
        </div>

        <Button
          type="submit"
          className={`w-full ${compact ? "h-11" : "h-12"} font-bold text-sm bg-[#5738F5] hover:bg-[#4328D9] text-white shadow-sm transition-colors rounded-full cursor-pointer focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2 disabled:opacity-60`}
          disabled={!signupsAllowed || busy || oauthBusy}
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Creating your account...
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      {onSwitchToSignIn && (
        <p className="text-center text-sm text-[#52525B]">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignIn}
            className="rounded px-1 py-1 font-bold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Sign in
          </button>
        </p>
      )}
    </div>
  );
}
