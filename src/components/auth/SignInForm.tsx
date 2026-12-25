import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Field, PasswordInput, GoogleOAuthButton } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { checkAccess } from "@/lib/admin";
import { isValidEmail } from "@/lib/validation";
import { AlertCircle, Loader2, Mail } from "lucide-react";
import { MfaChallengeDialog } from "@/components/auth/MfaManager";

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

export function SignInForm({
  onSwitchToSignUp,
  onSuccess,
  idPrefix = "",
  compact = false,
}: {
  onSwitchToSignUp?: () => void;
  /** Called after sign-in (and MFA, when required) succeeds, before redirect. */
  onSuccess?: () => void;
  idPrefix?: string;
  /** Tighter spacing for the auth popup, matching the create-account form. */
  compact?: boolean;
}) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  // MFA Challenge State
  const [mfaModalOpen, setMfaModalOpen] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("qrslice_saved_email");
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const redirectTarget = getSafeRedirectPath(
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("redirect")
      : null,
  );

  const handleGoogleSignIn = async () => {
    try {
      setOauthBusy(true);
      setError(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}${redirectTarget}`,
        },
      });
      if (error) {
        setError(error.message || "Failed to initialize Google sign-in.");
      }
    } catch {
      setError("Unable to connect to Google sign-in service.");
    } finally {
      setOauthBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextFieldErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      nextFieldErrors.email = "Please enter your email address.";
    } else if (!isValidEmail(email.trim())) {
      nextFieldErrors.email = "Please enter a valid email address.";
    }
    if (!password) {
      nextFieldErrors.password = "Please enter your password.";
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      setError(null);
      return;
    }
    setBusy(true);
    setError(null);

    let signInError: { message: string } | null = null;
    try {
      const result = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      signInError = result.error;
    } catch {
      setBusy(false);
      setError("Unable to connect. Check your connection and try again.");
      return;
    }

    if (signInError) {
      setBusy(false);
      const msg = signInError.message.toLowerCase();
      if (msg.includes("ban") || msg.includes("suspend")) {
        setError("Your account is suspended. Please contact safety@qrslice.com.");
      } else if (msg.includes("not confirmed") || msg.includes("confirm your email")) {
        setNeedsConfirmation(true);
        setError(
          "Please confirm your email first. Check your inbox for the confirmation link, or resend it below.",
        );
      } else if (msg.includes("invalid") || msg.includes("credentials")) {
        setError("Incorrect email or password. Please verify your credentials.");
      } else {
        setError(signInError.message || "Something went wrong. Please try again.");
      }
      return;
    }

    try {
      if (rememberMe) {
        localStorage.setItem("qrslice_saved_email", email.trim());
      } else {
        localStorage.removeItem("qrslice_saved_email");
      }
    } catch {
      // ignore
    }

    let mfaOpened = false;
    try {
      // Check if user has MFA/AAL2 requirements
      const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalRes.data && aalRes.data.currentLevel === "aal1" && aalRes.data.nextLevel === "aal2") {
        // Fetch verified TOTP factors
        const factorsRes = await supabase.auth.mfa.listFactors();
        const totpFactor = factorsRes.data?.totp?.find((f) => f.status === "verified");
        if (totpFactor) {
          setMfaFactorId(totpFactor.id);
          mfaOpened = true;
          setMfaModalOpen(true);
          return;
        }
        // AAL2 is required but no verified factor could be loaded: never
        // fall through to the dashboard on an AAL1 session.
        await supabase.auth.signOut();
        setError("Two-factor verification could not be started. Please sign in again.");
        return;
      }

      const access = await checkAccess();
      if (access.suspended) {
        await supabase.auth.signOut();
        setError("Your account is suspended. Please contact safety@qrslice.com.");
        return;
      }
      onSuccess?.();
      await nav({ to: redirectTarget as "/dashboard" });
    } catch {
      setError("Couldn't open your account. Please try again.");
    } finally {
      // Keep the form disabled while the MFA dialog is open; its cancel
      // handler re-enables the form.
      if (!mfaOpened) setBusy(false);
    }
  };

  const handleMfaSuccess = async () => {
    setMfaModalOpen(false);
    try {
      // Refresh session immediately so the upgraded AAL2 JWT is persisted before navigation.
      await supabase.auth.refreshSession();
      const access = await checkAccess();
      if (access.suspended) {
        await supabase.auth.signOut();
        setError("Your account is suspended. Please contact safety@qrslice.com.");
        return;
      }
      onSuccess?.();
      await nav({ to: redirectTarget as "/dashboard" });
    } catch {
      setError("Failed to open your account after 2FA verification.");
    } finally {
      setBusy(false);
    }
  };

  const handleMfaCancel = async () => {
    setMfaModalOpen(false);
    setBusy(false);
    await supabase.auth.signOut();
    setError("Two-Factor Authentication cancelled. Please sign in again.");
  };

  return (
    <div className={compact ? "space-y-2.5" : "space-y-5"}>
      {/* Social Login Button */}
      <GoogleOAuthButton
        onClick={handleGoogleSignIn}
        disabled={busy || oauthBusy}
        compact={compact}
      />

      {/* Divider */}
      <div className="relative flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-[#DDD3FF]" />
        <span className="text-xs font-medium uppercase tracking-wider text-[#52525B]">or</span>
        <div className="h-px flex-1 bg-[#DDD3FF]" />
      </div>

      {/* Auth Error Alert */}
      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-xs text-destructive flex items-start gap-2.5 motion-safe:animate-in motion-safe:fade-in"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" aria-hidden="true" />
          <div className="flex-1 leading-relaxed font-medium">
            {error}
            {needsConfirmation && (
              <span className="mt-2 block">
                <button
                  type="button"
                  disabled={resendBusy || !isValidEmail(email.trim())}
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
                  className="font-bold text-[#5738F5] underline underline-offset-2 hover:text-[#4328D9] disabled:opacity-60"
                >
                  {resendBusy ? "Resending..." : "Resend confirmation email"}
                </button>
                {resendNotice && <span className="mt-1 block">{resendNotice}</span>}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Email & Password Form */}
      <form onSubmit={handleSubmit} className={compact ? "space-y-2.5" : "space-y-4"} noValidate>
        <Field
          label="Email address"
          htmlFor={`${idPrefix}email`}
          error={fieldErrors.email}
          errorId={`${idPrefix}email-error`}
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
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              autoComplete="email"
              disabled={busy || oauthBusy}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? `${idPrefix}email-error` : undefined}
              className={`${compact ? "h-11" : "h-12"} pl-11 pr-5 text-sm bg-[#FBFAFF] border-[#DDD3FF] text-[#17142B] placeholder:text-[#6B6780] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15 focus-visible:border-[#5738F5] focus-visible:bg-white transition-all rounded-full ${
                fieldErrors.email ? "border-destructive focus-visible:ring-destructive/25" : ""
              }`}
            />
          </div>
        </Field>

        <Field
          label="Password"
          htmlFor={`${idPrefix}password`}
          error={fieldErrors.password}
          errorId={`${idPrefix}password-error`}
          compact={compact}
        >
          <PasswordInput
            id={`${idPrefix}password`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            disabled={busy || oauthBusy}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? `${idPrefix}password-error` : undefined}
            compact={compact}
          />
        </Field>

        <div className="flex items-center justify-between text-xs pt-0.5">
          <div className="flex items-center gap-2">
            <Checkbox
              id={`${idPrefix}remember`}
              checked={rememberMe}
              disabled={busy || oauthBusy}
              onCheckedChange={(checked) => setRememberMe(!!checked)}
            />
            <label
              htmlFor={`${idPrefix}remember`}
              className="cursor-pointer select-none py-1 font-medium text-[#52525B] transition-colors hover:text-[#17142B]"
            >
              Remember email
            </label>
          </div>
          <Link
            to="/forgot-password"
            className="rounded px-1 py-1 font-semibold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          className={`w-full ${compact ? "h-11" : "h-12"} font-bold text-sm bg-[#5738F5] hover:bg-[#4328D9] text-white shadow-sm transition-colors rounded-full cursor-pointer focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2 disabled:opacity-60`}
          disabled={busy || oauthBusy}
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      {mfaFactorId && (
        <MfaChallengeDialog
          open={mfaModalOpen}
          onOpenChange={setMfaModalOpen}
          factorId={mfaFactorId}
          onSuccess={handleMfaSuccess}
          onCancel={handleMfaCancel}
        />
      )}

      {onSwitchToSignUp && (
        <p className="text-center text-sm text-[#52525B]">
          New to QRslice?{" "}
          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="rounded px-1 py-1 font-bold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Create an account
          </button>
        </p>
      )}
    </div>
  );
}
