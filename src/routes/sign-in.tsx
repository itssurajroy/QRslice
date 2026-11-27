import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field, PasswordInput, GoogleOAuthButton } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { checkAccess } from "@/lib/admin";
import { isValidEmail } from "@/lib/validation";
import { AlertCircle, Loader2, Mail, Lock, ShieldCheck, Sparkles } from "lucide-react";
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

  const handleGoogleSignIn = async () => {
    try {
      setOauthBusy(true);
      setError(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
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

  const handleQuickFillTest = () => {
    setEmail("surajrai1204@gmail.com");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (!isValidEmail(email.trim())) {
      setError("Please enter a valid email address.");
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
      await nav({ to: "/dashboard" });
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
      await nav({ to: "/dashboard" });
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
      subtitle="Sign in to customize your page, QR assets, and view scan telemetry."
      showcaseImage="/images/features/auth-signin-showcase.jpg"
      footer={
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <span>Don't have a QRslice page yet?</span>
          <Link to="/sign-up" className="font-bold text-primary hover:underline">
            Create account free &rarr;
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Social Login Button */}
        <GoogleOAuthButton onClick={handleGoogleSignIn} disabled={busy || oauthBusy} />

        {/* Divider */}
        <div className="relative flex items-center justify-center py-1">
          <div className="w-full border-t border-border" />
          <span className="bg-card px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Or continue with email
          </span>
        </div>

        {/* Error Notification Alert */}
        {error && (
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-xs text-destructive flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" />
            <div className="flex-1 leading-relaxed font-medium">{error}</div>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field label="Email address" htmlFor="email">
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none transition-colors" />
              <Input
                id="email"
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="email"
                disabled={busy || oauthBusy}
                className="h-11 pl-10 pr-3.5 text-sm bg-background border-input focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all rounded-xl"
              />
            </div>
          </Field>

          <Field label="Password" htmlFor="password">
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              autoComplete="current-password"
              placeholder="••••••••"
              required
              disabled={busy || oauthBusy}
            />
          </Field>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <div className="flex items-center gap-2">
              <Checkbox
                id="remember"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(!!checked)}
              />
              <label
                htmlFor="remember"
                className="text-muted-foreground select-none cursor-pointer font-medium hover:text-foreground transition-colors"
              >
                Remember me
              </label>
            </div>
            <Link
              to="/forgot-password"
              className="font-semibold text-primary hover:underline text-xs"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            className="w-full h-11 font-bold text-sm bg-primary hover:bg-primary-deep text-primary-foreground shadow-xs hover:shadow-md transition-all active:scale-[0.99] rounded-xl cursor-pointer"
            disabled={busy || oauthBusy}
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in to Dashboard"
            )}
          </Button>

          {/* Quick Fill Test Account Helper (Discrete, developer friendly) */}
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleQuickFillTest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-primary bg-primary/10 hover:bg-primary/15 border border-primary/20 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="h-3 w-3 text-primary" />
              <span>Quick test? Click to fill test email (surajrai1204@gmail.com)</span>
            </button>
          </div>
        </form>

        {/* Security Trust Badges */}
        <div className="pt-2 border-t border-border/60 flex items-center justify-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            256-bit SSL
          </span>
          <span>&bull;</span>
          <span>DPDP Act 2023 Compliant</span>
          <span>&bull;</span>
          <span>0% Platform Commission</span>
        </div>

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
