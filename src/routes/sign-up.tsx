import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getPlatformPublicStatus } from "@/lib/admin.functions";
import {
  AuthShell,
  Field,
  PasswordInput,
  PasswordStrengthMeter,
  GoogleOAuthButton,
} from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { isValidEmail } from "@/lib/validation";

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
import {
  AlertCircle,
  Loader2,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Check,
  User,
  Mail,
} from "lucide-react";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Create Your Free Creator Page | QRslice" },
      {
        name: "description",
        content:
          "Claim your free QRslice link. Combine all your links, videos, and direct UPI payments under one dynamic QR code.",
      },
      { property: "og:title", content: "Create Your Free Creator Page | QRslice" },
      {
        property: "og:description",
        content:
          "Claim your free QRslice link. Combine all your links, videos, and direct UPI payments under one dynamic QR code.",
      },
    ],
  }),
  component: SignUp,
});

export function SignUp() {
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
  const [signupsAllowed, setSignupsAllowed] = useState(true);

  const redirectTarget = getSafeRedirectPath(
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("redirect")
      : null,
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
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 24);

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

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          receive_updates: receiveUpdates,
        },
        emailRedirectTo: `${window.location.origin}${redirectTarget}`,
      },
    });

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
        "Account created! Please check your inbox to confirm your email, then sign in to your dashboard.",
      );
      return;
    }

    await nav({ to: redirectTarget as "/dashboard" });
  };

  return (
    <AuthShell
      title="Create your creator account"
      subtitle="Free forever. Instant UPI setup. No credit card required."
      showcaseImage="/images/features/auth-signup-showcase.jpg"
      footer={
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <span>Already have an account?</span>
          <Link to="/sign-in" className="font-bold text-primary hover:underline">
            Sign in &rarr;
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {!signupsAllowed && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2"
          >
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
              New Registrations Currently Closed
            </div>
            <p className="leading-relaxed text-amber-900/90">
              Creator sign-ups are temporarily paused. If you already have an account, you can sign
              in below or reach out to our team for access updates.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/sign-in" className="font-bold text-primary hover:underline">
                Sign in to existing account &rarr;
              </Link>
              <Link to="/contact" className="font-semibold text-amber-900 hover:underline">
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
        />

        {/* Divider */}
        <div className="relative flex items-center justify-center py-1">
          <div className="w-full border-t border-border" />
          <span className="bg-card px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Or create account with email
          </span>
        </div>

        {/* Success Confirmation Notice */}
        {successNotice && (
          <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-xs text-success space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4" />
              Check your inbox
            </div>
            <p className="text-muted-foreground">{successNotice}</p>
            <div className="pt-2">
              <Link to="/sign-in" className="font-bold text-primary hover:underline">
                Proceed to Sign In &rarr;
              </Link>
            </div>
          </div>
        )}

        {/* General Form Error Alert */}
        {errors.form && (
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-xs text-destructive flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" />
            <div className="flex-1 leading-relaxed font-medium">{errors.form}</div>
          </div>
        )}

        {/* Sign Up Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field label="Your Name or Creator Brand" htmlFor="name" error={errors.name}>
            <div className="space-y-1.5">
              <div className="relative">
                <input type="hidden" id="handle-hidden" value={suggestedHandle} />
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none transition-colors" />
                <Input
                  id="name"
                  placeholder="e.g. Maya Lin"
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
                  className="h-11 pl-10 pr-3.5 text-sm bg-background border-input focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all rounded-xl"
                />
              </div>
              {/* Live Handle Preview Badge */}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                <span>Your free public link:</span>
                <span className="font-mono font-semibold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md flex items-center gap-1.5 shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  qrslice.com/{suggestedHandle || "handle"}
                </span>
              </div>
            </div>
          </Field>

          <Field label="Email Address" htmlFor="email" error={errors.email}>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none transition-colors" />
              <Input
                id="email"
                type="email"
                placeholder="maya@creator.com"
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
                className="h-11 pl-10 pr-3.5 text-sm bg-background border-input focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all rounded-xl"
              />
            </div>
          </Field>

          <Field label="Password" htmlFor="password" error={errors.password}>
            <PasswordInput
              id="password"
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
              placeholder="At least 8 characters..."
              required
              disabled={!signupsAllowed || busy || oauthBusy}
            />
            <PasswordStrengthMeter password={password} />
          </Field>

          {/* Legal Consent Checkbox (DPDP Act & Terms Compliance) */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50/80 border border-slate-200/60 hover:bg-slate-100/60 transition-colors">
              <Checkbox
                id="terms-consent"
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
                htmlFor="terms-consent"
                className="text-xs text-muted-foreground leading-relaxed select-none cursor-pointer"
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
              <p className="text-xs text-destructive flex items-center gap-1 pl-2">
                <span>&bull;</span> {errors.terms}
              </p>
            )}
          </div>

          {/* Optional Creator Updates Checkbox */}
          <div className="flex items-start gap-2.5 px-2">
            <Checkbox
              id="updates-consent"
              checked={receiveUpdates}
              onCheckedChange={(checked) => setReceiveUpdates(!!checked)}
              className="mt-0.5"
            />
            <label
              htmlFor="updates-consent"
              className="text-xs text-muted-foreground leading-relaxed select-none cursor-pointer hover:text-foreground transition-colors"
            >
              Send me creator product updates and monetization tips (optional).
            </label>
          </div>

          <Button
            type="submit"
            className="w-full h-11 font-bold text-sm bg-primary hover:bg-primary-deep text-primary-foreground shadow-xs hover:shadow-md transition-all active:scale-[0.99] rounded-xl cursor-pointer"
            disabled={!signupsAllowed || busy || oauthBusy}
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating your account...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4 text-violet-200" />
                Claim Your Free Page
              </>
            )}
          </Button>
        </form>

        {/* Security & Reassurance Footer Pills */}
        <div className="pt-2 border-t border-border/60 flex items-center justify-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Free Forever
          </span>
          <span>&bull;</span>
          <span>Instant UPI Setup</span>
          <span>&bull;</span>
          <span>No Credit Card Needed</span>
        </div>
      </div>
    </AuthShell>
  );
}
