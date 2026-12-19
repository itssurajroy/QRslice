import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  QrCode,
  Sparkles,
  Zap,
  ShieldCheck,
  TrendingUp,
  Star,
  Check,
  Eye,
  EyeOff,
  ArrowRight,
  ExternalLink,
  Lock,
  Mail,
  User,
  ChevronRight,
  Smartphone,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  mode?: "split" | "centered";
  showcase?: ReactNode;
  showcaseImage?: string;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  mode = "split",
  showcase,
  showcaseImage,
}: AuthShellProps) {
  if (mode === "centered") {
    return (
      <div className="flex min-h-screen flex-col bg-pale">
        <div className="container-app py-5 flex items-center justify-between">
          <Logo />
          <Link
            to="/"
            className="text-xs font-semibold text-muted-foreground hover:text-primary transition flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/80"
          >
            Back to website <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 md:pt-16"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
            )}
            <div className="mt-6">{children}</div>
          </div>
        </main>
        {footer && <div className="pb-6 text-center text-sm text-muted-foreground">{footer}</div>}
        <div className="border-t border-border py-6 text-center text-xs text-muted-foreground space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/terms" className="hover:text-primary transition font-medium">
              Terms of Service
            </Link>
            <span>&bull;</span>
            <Link to="/privacy" className="hover:text-primary transition font-medium">
              Privacy Policy
            </Link>
            <span>&bull;</span>
            <Link to="/refund-policy" className="hover:text-primary transition font-medium">
              Refund Policy
            </Link>
            <span>&bull;</span>
            <Link to="/cookie-policy" className="hover:text-primary transition font-medium">
              Cookies
            </Link>
            <span>&bull;</span>
            <Link to="/contact" className="hover:text-primary transition font-medium">
              Contact
            </Link>
          </div>
          <p className="text-[11px] text-muted-foreground">
            &copy; {new Date().getFullYear()} QRslice. All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  // Split layout (Default for modern SaaS high-converting auth experience)
  const isSignIn =
    title.toLowerCase().includes("sign in") || title.toLowerCase().includes("welcome");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAFAFB]">
      {/* Left Visual Showcase Column (Desktop Only: Guaranteed 50/50 on desktop, never stacks) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#2E1065] text-white p-8 xl:p-12 flex-col justify-between relative overflow-y-auto select-none flex-shrink-0 min-h-screen">
        {/* Subtle background ambient glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header / Platform Badge */}
        <div className="relative z-10 flex items-center justify-between">
          <Logo size="md" inverted />
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3.5 py-1 text-xs font-semibold text-violet-200 backdrop-blur-md shadow-inner">
            <Sparkles className="h-3.5 w-3.5 text-violet-300 animate-pulse" />
            QR-First Creator Platform
          </div>
        </div>

        {/* Dynamic Showcase Content */}
        <div className="relative z-10 my-auto py-6 space-y-6 max-w-lg mx-auto w-full">
          {showcase ? (
            showcase
          ) : (
            <>
              {/* Headline & Value Proposition */}
              <div className="space-y-2">
                <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight">
                  Turn every scan into fans, tips, and repeat sales.
                </h2>
                <p className="text-sm xl:text-base text-violet-200/90 leading-relaxed">
                  One fast page for all your links, video drops, and direct UPI payments. Update
                  dynamic QR destinations anytime without re-printing stickers or merchandise.
                </p>
              </div>

              {/* Dynamic QR Live Interactive Mock Card with Gemini 3D Showcase */}
              <div className="rounded-2xl border border-violet-400/30 bg-violet-950/70 p-5 shadow-2xl backdrop-blur-md space-y-4">
                <div className="flex items-center justify-between text-xs text-violet-200 border-b border-violet-800/70 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-mono text-white font-medium">qrslice.com/ananya</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 rounded-full font-semibold">
                    <Zap className="h-3 w-3" /> Live Page
                  </div>
                </div>

                {/* Gemini 3D High-Res Visual Showcase */}
                <div className="relative overflow-hidden rounded-xl border border-violet-400/30 bg-[#160B33] shadow-md group">
                  <img
                    src={
                      showcaseImage ||
                      (isSignIn
                        ? "/images/features/auth-signin-showcase.jpg"
                        : "/images/features/auth-signup-showcase.jpg")
                    }
                    alt="QRslice Creator Experience"
                    className="w-full h-44 xl:h-48 object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2E1065] via-[#2E1065]/40 to-transparent pointer-events-none" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="font-bold text-[11px] bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/10">
                      {isSignIn ? "Creator Dashboard & Analytics" : "Claim Your Creator Identity"}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 rounded-full backdrop-blur-md">
                      0% Platform Fee
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {/* Dynamic QR Visual */}
                  <div className="sm:col-span-5 flex flex-col items-center justify-center p-3 rounded-xl bg-white text-zinc-900 shadow-md">
                    <div className="relative">
                      {/* Stylized simulated QR code */}
                      <svg
                        className="w-20 h-20"
                        viewBox="0 0 100 100"
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        {/* Corner markers */}
                        <rect x="5" y="5" width="26" height="26" rx="6" fill="#18181b" />
                        <rect x="9" y="9" width="18" height="18" rx="4" fill="#ffffff" />
                        <rect x="13" y="13" width="10" height="10" rx="2" fill="#7C3AED" />

                        <rect x="69" y="5" width="26" height="26" rx="6" fill="#18181b" />
                        <rect x="73" y="9" width="18" height="18" rx="4" fill="#ffffff" />
                        <rect x="77" y="13" width="10" height="10" rx="2" fill="#7C3AED" />

                        <rect x="5" y="69" width="26" height="26" rx="6" fill="#18181b" />
                        <rect x="9" y="73" width="18" height="18" rx="4" fill="#ffffff" />
                        <rect x="13" y="77" width="10" height="10" rx="2" fill="#7C3AED" />

                        {/* Data matrix dots */}
                        <circle cx="40" cy="18" r="3" fill="#18181b" />
                        <circle cx="50" cy="18" r="3" fill="#7C3AED" />
                        <circle cx="60" cy="18" r="3" fill="#18181b" />

                        <circle cx="18" cy="40" r="3" fill="#7C3AED" />
                        <circle cx="18" cy="50" r="3" fill="#18181b" />
                        <circle cx="18" cy="60" r="3" fill="#7C3AED" />

                        <circle cx="40" cy="40" r="3" fill="#7C3AED" />
                        <circle cx="60" cy="40" r="3" fill="#18181b" />
                        <circle cx="40" cy="60" r="3" fill="#18181b" />
                        <circle cx="60" cy="60" r="3" fill="#7C3AED" />

                        <circle cx="82" cy="40" r="3" fill="#18181b" />
                        <circle cx="82" cy="50" r="3" fill="#7C3AED" />
                        <circle cx="82" cy="60" r="3" fill="#18181b" />

                        <circle cx="40" cy="82" r="3" fill="#18181b" />
                        <circle cx="50" cy="82" r="3" fill="#7C3AED" />
                        <circle cx="60" cy="82" r="3" fill="#18181b" />

                        {/* QRslice Center Logo Badge */}
                        <circle
                          cx="50"
                          cy="50"
                          r="13"
                          fill="#ffffff"
                          stroke="#e2e8f0"
                          strokeWidth="1.5"
                        />
                        <image
                          href="/logo-icon.png"
                          x="39"
                          y="39"
                          width="22"
                          height="22"
                          preserveAspectRatio="xMidYMid meet"
                        />
                      </svg>
                    </div>
                    <span className="text-[10px] font-semibold text-zinc-600 mt-1 uppercase tracking-wider">
                      Scan to preview
                    </span>
                  </div>

                  {/* Creator Page Highlights */}
                  <div className="sm:col-span-7 space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-500 flex items-center justify-center text-[10px] font-bold text-white shadow">
                        AV
                      </div>
                      <div>
                        <div className="flex items-center gap-1">
                          <p className="font-bold text-white">Ananya Verma</p>
                          <span className="h-3 w-3 rounded-full bg-blue-500 text-white flex items-center justify-center text-[8px] font-bold">
                            ✓
                          </span>
                        </div>
                        <p className="text-[10px] text-violet-300">Musician & Visual Creator</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-black/20 p-2.5 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-violet-200">Scans this week</span>
                        <span className="font-bold text-emerald-400">1,480</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-violet-200">Direct UPI Tips</span>
                        <span className="font-bold text-violet-300">0% Platform Fee</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="rounded bg-violet-600/30 px-2.5 py-1 text-[11px] text-violet-200 border border-violet-500/20 truncate">
                        Latest Single - Echoes
                      </div>
                      <div className="rounded bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 border border-white/5 truncate">
                        Bengaluru Tour Pass
                      </div>
                    </div>
                  </div>
                </div>

                {/* Platform Core Guarantees */}
                <div className="space-y-2 pt-2 text-xs text-violet-200 border-t border-violet-800/60">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400 flex-none" />
                    <span>0% commission on every plan — retain 100% of your earnings.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400 flex-none" />
                    <span>Instant UPI deep links for direct payments in India.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400 flex-none" />
                    <span>Dynamic QR rerouting without changing printed codes.</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Bottom Trust & Legal Strip */}
        <div className="relative z-10 flex items-center justify-between text-xs text-violet-300/80 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>End-to-End Encrypted &bull; OWASP Compliant</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/terms" className="hover:text-white transition">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-white transition">
              Privacy
            </Link>
            <Link to="/contact" className="hover:text-white transition">
              Grievance
            </Link>
          </div>
        </div>
      </div>

      {/* Right Form Column: Guaranteed visible, never wrapped */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-10 xl:p-12 overflow-y-auto bg-[#FAFAFB] lg:border-l border-border flex-1 min-h-screen">
        {/* Top Form Navigation */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo size="sm" />
          </div>
          <div className="hidden lg:block" />
          <Link
            to="/"
            className="text-xs font-semibold text-muted-foreground hover:text-primary transition flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white border border-transparent hover:border-border shadow-2xs"
          >
            Back to website <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Main Form Box */}
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-[420px] mx-auto my-auto py-6 sm:py-8"
        >
          {/* Quick Tab Switcher */}
          <div className="grid grid-cols-2 p-1 bg-slate-200/60 rounded-xl mb-6 text-xs font-bold text-center border border-slate-300/50">
            <Link
              to="/sign-in"
              className={`py-2 rounded-lg transition-all ${
                isSignIn
                  ? "bg-white text-violet-ink shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/sign-up"
              className={`py-2 rounded-lg transition-all ${
                !isSignIn
                  ? "bg-white text-violet-ink shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create Account
            </Link>
          </div>

          <div className="mb-6">
            <div className="hidden lg:block mb-4">
              <Logo size="md" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
            {subtitle && (
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="bg-card rounded-2xl border border-border/80 p-6 sm:p-7 shadow-sm">
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
        </main>

        {/* Bottom Form Footer & Statutory Links */}
        <div className="border-t border-border pt-6 text-center text-xs text-muted-foreground space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/terms" className="hover:text-primary transition font-medium">
              Terms of Service
            </Link>
            <span>&bull;</span>
            <Link to="/privacy" className="hover:text-primary transition font-medium">
              Privacy Policy
            </Link>
            <span>&bull;</span>
            <Link to="/refund-policy" className="hover:text-primary transition font-medium">
              Refund Policy
            </Link>
            <span>&bull;</span>
            <Link to="/cookie-policy" className="hover:text-primary transition font-medium">
              Cookies
            </Link>
            <span>&bull;</span>
            <Link to="/contact" className="hover:text-primary transition font-medium">
              Contact
            </Link>
          </div>
          <p className="text-[11px] text-muted-foreground">
            &copy; {new Date().getFullYear()} QRslice. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  error,
  help,
  children,
  htmlFor,
}: {
  label: string;
  error?: string | null;
  help?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive animate-in fade-in flex items-center gap-1 pt-0.5">
          <span className="font-semibold">&bull;</span> {error}
        </p>
      ) : help ? (
        <div className="text-[11px] text-muted-foreground">{help}</div>
      ) : null}
    </div>
  );
}

/**
 * Reusable Password Input with Show/Hide toggle button
 */
export function PasswordInput({
  id = "password",
  value,
  onChange,
  placeholder = "••••••••",
  autoComplete = "current-password",
  required = true,
  disabled = false,
  showLockIcon = true,
}: {
  id?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  showLockIcon?: boolean;
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      {showLockIcon && (
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none transition-colors" />
      )}
      <Input
        id={id}
        type={show ? "text" : "password"}
        required={required}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        className={`${showLockIcon ? "pl-10" : "pl-3.5"} pr-10 h-11 text-sm bg-background border-input focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all`}
      />
      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer p-1 rounded-md transition-colors"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

/**
 * Real-time Password Strength Meter with 4 levels & color bar
 */
export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;

  let score = 0;
  if (password.length >= 8) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const defaultLevel = {
    label: "Too weak",
    color: "bg-destructive",
    textColor: "text-destructive",
  };
  const levels = [
    { label: "Too weak", color: "bg-destructive", textColor: "text-destructive" },
    { label: "Fair", color: "bg-amber-500", textColor: "text-amber-500" },
    { label: "Good", color: "bg-yellow-500", textColor: "text-yellow-600" },
    { label: "Strong", color: "bg-emerald-500", textColor: "text-emerald-600" },
  ] as const;

  const currentLevel = levels[Math.max(0, Math.min(score - 1, 3))] ?? defaultLevel;

  return (
    <div className="space-y-1.5 pt-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Password strength:</span>
        <span className={`font-semibold ${currentLevel.textColor}`}>{currentLevel.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              score > step ? currentLevel.color : "bg-muted"
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1 text-[10px] text-muted-foreground pt-0.5">
        <span className={password.length >= 8 ? "text-emerald-600 font-medium" : ""}>
          {password.length >= 8 ? "✓" : "•"} 8+ characters
        </span>
        <span
          className={
            /[a-z]/.test(password) && /[A-Z]/.test(password) ? "text-emerald-600 font-medium" : ""
          }
        >
          {/[a-z]/.test(password) && /[A-Z]/.test(password) ? "✓" : "•"} Upper & lower case
        </span>
        <span className={/[0-9]/.test(password) ? "text-emerald-600 font-medium" : ""}>
          {/[0-9]/.test(password) ? "✓" : "•"} Numbers included
        </span>
        <span className={/[^A-Za-z0-9]/.test(password) ? "text-emerald-600 font-medium" : ""}>
          {/[^A-Za-z0-9]/.test(password) ? "✓" : "•"} Special symbol (!@#)
        </span>
      </div>
    </div>
  );
}

/**
 * Google OAuth Button with official SVG logo
 */
export function GoogleOAuthButton({
  onClick,
  disabled = false,
  text = "Continue with Google",
}: {
  onClick: () => void;
  disabled?: boolean;
  text?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full flex items-center justify-center gap-2.5 h-11 border-border bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-bold text-slate-800 shadow-xs hover:shadow-sm transition-all active:scale-[0.99] rounded-xl cursor-pointer"
      onClick={onClick}
      disabled={disabled}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          fill="#EA4335"
        />
      </svg>
      <span>{text}</span>
    </Button>
  );
}
