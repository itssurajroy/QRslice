import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field, PasswordInput, GoogleOAuthButton } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { checkAccess } from "@/lib/admin";
import { isValidEmail } from "@/lib/validation";
import { AlertCircle, Loader2, Mail } from "lucide-react";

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
import { MfaChallengeDialog } from "@/components/auth/MfaManager";

export const Route = createFileRoute("/sign-in")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Sign In to Your Creator Page | QRslice" },
      {
        name: "description",
        content:
          "Sign in to your QRslice dashboard to manage dynamic QR codes, links, media, and direct UPI payments.",
      },
      { property: "og:title", content: "Sign In to Your Creator Page | QRslice" },
      {
        property: "og:description",
        content:
          "Sign in to your QRslice dashboard to manage dynamic QR codes, links, media, and direct UPI payments.",
      },
    ],
  }),
  component: SignIn,
});

export function SignIn() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);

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

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setBusy(false);

    if (signInError) {
      const msg = signInError.message.toLowerCase();
      if (msg.includes("ban") || msg.includes("suspend")) {
        setError("Your account is suspended. Please contact safety@qrslice.com.");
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

    try {
      // Check if user has MFA/AAL2 requirements
      const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalRes.data && aalRes.data.currentLevel === "aal1" && aalRes.data.nextLevel === "aal2") {
        // Fetch verified TOTP factors
        const factorsRes = await supabase.auth.mfa.listFactors();
        const totpFactor = factorsRes.data?.totp?.find((f) => f.status === "verified");
        if (totpFactor) {
          setMfaFactorId(totpFactor.id);
          setMfaModalOpen(true);
          return;
        }
      }

      const access = await checkAccess();
      if (access.suspended) {
        await supabase.auth.signOut();
        setError("Your account is suspended. Please contact safety@qrslice.com.");
        return;
      }
      await nav({ to: redirectTarget as "/dashboard" });
    } catch {
      setError("Couldn't open your account. Please try again.");
    }
  };

  const handleMfaSuccess = async () => {
    setMfaModalOpen(false);
    try {
      const access = await checkAccess();
      if (access.suspended) {
        await supabase.auth.signOut();
        setError("Your account is suspended. Please contact safety@qrslice.com.");
        return;
      }
      await nav({ to: redirectTarget as "/dashboard" });
    } catch {
      setError("Failed to open your account after 2FA verification.");
    }
  };

  const handleMfaCancel = async () => {
    setMfaModalOpen(false);
    await supabase.auth.signOut();
    setError("Two-Factor Authentication cancelled. Please sign in again.");
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your QRslice page, links, and QR codes."
      footer={
        <div className="flex items-center justify-center gap-1.5 text-sm text-[#52525B]">
          <span>New to QRslice?</span>
          <Link to="/sign-up" className="font-bold text-[#5738F5] hover:underline">
            Create an account
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Social Login Button */}
        <GoogleOAuthButton onClick={handleGoogleSignIn} disabled={busy || oauthBusy} />

        {/* Divider */}
        <div className="relative flex items-center gap-3" aria-hidden="true">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-medium uppercase tracking-wider text-[#52525B]">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Auth Error Alert */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-xs text-destructive flex items-start gap-2.5 motion-safe:animate-in motion-safe:fade-in"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" aria-hidden="true" />
            <div className="flex-1 leading-relaxed font-medium">{error}</div>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field
            label="Email address"
            htmlFor="email"
            error={fieldErrors.email}
            errorId="email-error"
          >
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] pointer-events-none"
              />
              <Input
                id="email"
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
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className={`h-11 pl-10 pr-3.5 text-sm bg-white border-input text-[#17142B] placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-[#5738F5]/30 focus-visible:border-[#5738F5] transition-all rounded-xl ${
                  fieldErrors.email ? "border-destructive focus-visible:ring-destructive/25" : ""
                }`}
              />
            </div>
          </Field>

          <Field
            label="Password"
            htmlFor="password"
            error={fieldErrors.password}
            errorId="password-error"
          >
            <PasswordInput
              id="password"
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
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
            />
          </Field>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <div className="flex items-center gap-2">
              <Checkbox
                id="remember"
                checked={rememberMe}
                disabled={busy || oauthBusy}
                onCheckedChange={(checked) => setRememberMe(!!checked)}
              />
              <label
                htmlFor="remember"
                className="text-[#52525B] select-none cursor-pointer font-medium hover:text-[#17142B] transition-colors"
              >
                Remember email
              </label>
            </div>
            <Link
              to="/forgot-password"
              className="font-semibold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] rounded"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            className="w-full h-11 font-bold text-sm bg-[#5738F5] hover:bg-[#4328D9] text-white shadow-xs transition-all rounded-xl cursor-pointer focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 disabled:opacity-60"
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
      </div>
    </AuthShell>
  );
}
