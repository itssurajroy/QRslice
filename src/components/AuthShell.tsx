import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  IndianRupee,
  Lock,
  Percent,
  QrCode,
  AlertTriangle,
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

function BrandPanelContent({ isSignIn }: { isSignIn: boolean }) {
  return (
    <div className="relative z-10 flex h-full flex-col justify-between">
      {/* Top logo */}
      <div className="flex items-center justify-between">
        <Logo size="md" inverted link={false} />
        <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#EEEAFE]">
          {isSignIn ? "Creator Dashboard" : "Free to Start"}
        </span>
      </div>

      {/* Center honest message + tasteful QR/phone motif */}
      <div className="my-auto py-10 max-w-md mx-auto w-full space-y-8">
        <div className="space-y-3">
          <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.15]">
            Everything you are, in one dynamic link.
          </h2>
          <p className="text-sm xl:text-base text-[#EEEAFE]/85 leading-relaxed">
            Share your links, sell digital downloads, and accept direct UPI support from a single
            clean page.
          </p>
        </div>

        {/* Tasteful minimal phone + QR motif (pure CSS/SVG, zero fake proof) */}
        <div
          aria-hidden="true"
          className="relative rounded-3xl border border-white/15 bg-white/[0.07] p-6 backdrop-blur-md shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
                <QrCode className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="font-mono text-xs font-semibold text-white">
                  qrslice.com/yourname
                </div>
                <div className="text-[11px] text-[#EEEAFE]/70">Dynamic link &amp; QR code</div>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#EEEAFE]/70" />
          </div>

          <div className="grid grid-cols-12 gap-5 items-center">
            {/* Clean stylized QR motif */}
            <div className="col-span-5 flex items-center justify-center rounded-2xl bg-white p-3.5 shadow-lg">
              <svg viewBox="0 0 88 88" className="h-24 w-24" fill="none">
                <rect x="4" y="4" width="24" height="24" rx="5" fill="#17142B" />
                <rect x="9" y="9" width="14" height="14" rx="2.5" fill="#FFFFFF" />
                <rect x="13" y="13" width="6" height="6" rx="1" fill="#5738F5" />

                <rect x="60" y="4" width="24" height="24" rx="5" fill="#17142B" />
                <rect x="65" y="9" width="14" height="14" rx="2.5" fill="#FFFFFF" />
                <rect x="69" y="13" width="6" height="6" rx="1" fill="#5738F5" />

                <rect x="4" y="60" width="24" height="24" rx="5" fill="#17142B" />
                <rect x="9" y="65" width="14" height="14" rx="2.5" fill="#FFFFFF" />
                <rect x="13" y="69" width="6" height="6" rx="1" fill="#5738F5" />

                <rect x="35" y="6" width="6" height="6" rx="1.5" fill="#17142B" />
                <rect x="47" y="6" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="35" y="18" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="47" y="18" width="6" height="6" rx="1.5" fill="#17142B" />

                <rect x="6" y="35" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="18" y="35" width="6" height="6" rx="1.5" fill="#17142B" />
                <rect x="6" y="47" width="6" height="6" rx="1.5" fill="#17142B" />
                <rect x="18" y="47" width="6" height="6" rx="1.5" fill="#5738F5" />

                <rect x="35" y="35" width="18" height="18" rx="4" fill="#EEEAFE" />
                <rect x="40" y="40" width="8" height="8" rx="2" fill="#5738F5" />

                <rect x="60" y="35" width="6" height="6" rx="1.5" fill="#17142B" />
                <rect x="72" y="35" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="60" y="47" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="72" y="47" width="6" height="6" rx="1.5" fill="#17142B" />

                <rect x="35" y="60" width="6" height="6" rx="1.5" fill="#17142B" />
                <rect x="47" y="60" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="35" y="72" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="60" y="60" width="18" height="6" rx="1.5" fill="#17142B" />
                <rect x="60" y="72" width="6" height="6" rx="1.5" fill="#5738F5" />
                <rect x="72" y="72" width="6" height="6" rx="1.5" fill="#17142B" />
              </svg>
            </div>

            {/* Minimal link-block motif */}
            <div className="col-span-7 space-y-2.5">
              <div className="rounded-xl bg-white/15 border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Links &amp; Videos</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#EEEAFE]/75" />
              </div>
              <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Digital Downloads</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#EEEAFE]/75" />
              </div>
              <div className="rounded-xl bg-[#5738F5]/70 border border-white/15 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Direct UPI Support</span>
                <IndianRupee className="h-3.5 w-3.5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Two honest small trust points */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#EEEAFE]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5">
            <Percent className="h-3.5 w-3.5 text-purple-200" />
            0% platform fees
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5">
            <IndianRupee className="h-3.5 w-3.5 text-purple-200" />
            UPI &amp; INR ready
          </span>
        </div>
      </div>

      {/* Subtle bottom line */}
      <div className="text-xs text-[#EEEAFE]/70">Built for creators in India</div>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  mode = "split",
  showcase,
}: AuthShellProps) {
  if (mode === "centered") {
    return (
      <div className="flex min-h-screen flex-col bg-[#F7F5FF]">
        <header className="container-app py-5 flex items-center justify-between">
          <Logo size="md" />
          <Link
            to="/"
            className="text-xs font-semibold text-[#52525B] hover:text-[#5738F5] transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to website
          </Link>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 md:pt-14"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-white p-7 sm:p-8 shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#17142B]">{title}</h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-[#52525B] leading-relaxed">{subtitle}</p>
            )}
            <div className="mt-6">{children}</div>
          </div>
        </main>
        {footer && <div className="pb-6 text-center text-sm text-[#52525B]">{footer}</div>}
        <footer className="border-t border-border bg-white py-5 text-center text-xs text-[#52525B]">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/terms" className="hover:text-[#5738F5] transition font-medium">
              Terms
            </Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/privacy" className="hover:text-[#5738F5] transition font-medium">
              Privacy
            </Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/contact" className="hover:text-[#5738F5] transition font-medium">
              Contact
            </Link>
            <span aria-hidden="true">&bull;</span>
            <span>&copy; {new Date().getFullYear()} QRslice</span>
          </div>
        </footer>
      </div>
    );
  }

  const isSignIn =
    title.toLowerCase().includes("sign in") || title.toLowerCase().includes("welcome");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-[#17142B]">
      {/* Mobile slim brand header band */}
      <div className="lg:hidden bg-gradient-to-r from-[#17142B] via-[#2A1B69] to-[#4328D9] px-5 py-4 text-white flex items-center justify-between gap-3">
        <Logo size="sm" inverted />
        <p className="text-[11px] font-medium text-[#EEEAFE]/90 text-right max-w-[190px] leading-snug">
          Everything you are, in one dynamic link.
        </p>
      </div>

      {/* LEFT: Clean White Form Column */}
      <div className="flex w-full lg:w-1/2 flex-col justify-between bg-white px-5 py-6 sm:px-10 lg:px-12 xl:px-16 min-h-[calc(100vh-64px)] lg:min-h-screen">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="hidden lg:block">
            <Logo size="md" />
          </div>
          <Link
            to="/"
            className="text-xs font-semibold text-[#52525B] hover:text-[#5738F5] transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-[#F7F5FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to website
          </Link>
        </div>

        {/* Centered Form Card */}
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-[440px] mx-auto my-auto py-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300"
        >
          {/* Compact Sign in / Create account tab switcher */}
          <nav
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-xl bg-[#F7F5FF] p-1 border border-[#EEEAFE] mb-6 text-xs font-bold text-center"
          >
            <Link
              to="/sign-in"
              aria-current={isSignIn ? "page" : undefined}
              className={`rounded-lg py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] ${
                isSignIn
                  ? "bg-white text-[#17142B] shadow-xs"
                  : "text-[#52525B] hover:text-[#17142B]"
              }`}
            >
              Sign in
            </Link>
            <Link
              to="/sign-up"
              aria-current={!isSignIn ? "page" : undefined}
              className={`rounded-lg py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] ${
                !isSignIn
                  ? "bg-white text-[#17142B] shadow-xs"
                  : "text-[#52525B] hover:text-[#17142B]"
              }`}
            >
              Create account
            </Link>
          </nav>

          {/* Soft-shadow rounded-2xl card */}
          <div className="rounded-2xl border border-border/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_-12px_rgba(23,20,43,0.10)]">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-[#17142B]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm text-[#52525B] leading-relaxed">{subtitle}</p>
              )}
            </div>

            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-[#52525B]">{footer}</div>}
        </main>

        {/* Bottom legal footer */}
        <footer className="pt-4 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#52525B]">
          <p>&copy; {new Date().getFullYear()} QRslice. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link
              to="/terms"
              className="font-medium hover:text-[#5738F5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] rounded"
            >
              Terms
            </Link>
            <Link
              to="/privacy"
              className="font-medium hover:text-[#5738F5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] rounded"
            >
              Privacy
            </Link>
            <Link
              to="/contact"
              className="font-medium hover:text-[#5738F5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] rounded"
            >
              Contact
            </Link>
          </div>
        </footer>
      </div>

      {/* RIGHT: Deep Violet Brand Panel (Desktop) */}
      <aside
        aria-label="QRslice overview"
        className="hidden lg:flex lg:w-1/2 flex-col justify-between relative overflow-hidden bg-gradient-to-br from-[#17142B] via-[#2A1B69] to-[#4328D9] p-10 xl:p-14 text-white flex-shrink-0"
      >
        {/* Subtle decorative ambient circles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#5738F5]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#5738F5]/20 blur-3xl"
        />

        {showcase ? (
          <div className="relative z-10 h-full">{showcase}</div>
        ) : (
          <BrandPanelContent isSignIn={isSignIn} />
        )}
      </aside>
    </div>
  );
}

export function Field({
  label,
  error,
  errorId,
  help,
  children,
  htmlFor,
}: {
  label: string;
  error?: string | null;
  errorId?: string;
  help?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-[#17142B]">
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          aria-live="polite"
          className="text-xs font-medium text-destructive motion-safe:animate-in motion-safe:fade-in flex items-start gap-1.5 pt-0.5"
        >
          <span aria-hidden="true" className="font-bold leading-none mt-0.5">
            &bull;
          </span>
          <span>{error}</span>
        </p>
      ) : help ? (
        <div className="text-xs text-[#52525B]">{help}</div>
      ) : null}
    </div>
  );
}

/**
 * Reusable Password Input with Show/Hide toggle and Caps Lock hint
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
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  id?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  showLockIcon?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [show, setShow] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const handleCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="relative">
        {showLockIcon && (
          <Lock
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] pointer-events-none"
          />
        )}
        <Input
          id={id}
          type={show ? "text" : "password"}
          required={required}
          value={value}
          onChange={onChange}
          onKeyDown={handleCapsLock}
          onKeyUp={handleCapsLock}
          onBlur={() => setCapsLockOn(false)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          className={`${showLockIcon ? "pl-10" : "pl-3.5"} pr-11 h-11 rounded-xl text-sm bg-white border-input text-[#17142B] placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-[#5738F5]/30 focus-visible:border-[#5738F5] transition-all ${
            ariaInvalid ? "border-destructive focus-visible:ring-destructive/25" : ""
          }`}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          disabled={disabled}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] cursor-pointer p-1.5 rounded-lg transition-colors disabled:opacity-50"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {capsLockOn && (
        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Caps Lock is on
        </p>
      )}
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
    { label: "Fair", color: "bg-amber-500", textColor: "text-amber-700" },
    { label: "Good", color: "bg-yellow-500", textColor: "text-yellow-700" },
    { label: "Strong", color: "bg-emerald-600", textColor: "text-emerald-700" },
  ] as const;

  const currentLevel = levels[Math.max(0, Math.min(score - 1, 3))] ?? defaultLevel;

  return (
    <div className="space-y-1.5 pt-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#52525B]">Password strength:</span>
        <span className={`font-semibold ${currentLevel.textColor}`}>{currentLevel.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              score > step ? currentLevel.color : "bg-[#EEEAFE]"
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1 text-[11px] text-[#52525B] pt-0.5">
        <span className={password.length >= 8 ? "text-emerald-700 font-medium" : ""}>
          {password.length >= 8 ? "✓" : "•"} 8+ characters
        </span>
        <span
          className={
            /[a-z]/.test(password) && /[A-Z]/.test(password) ? "text-emerald-700 font-medium" : ""
          }
        >
          {/[a-z]/.test(password) && /[A-Z]/.test(password) ? "✓" : "•"} Upper &amp; lower case
        </span>
        <span className={/[0-9]/.test(password) ? "text-emerald-700 font-medium" : ""}>
          {/[0-9]/.test(password) ? "✓" : "•"} Numbers included
        </span>
        <span className={/[^A-Za-z0-9]/.test(password) ? "text-emerald-700 font-medium" : ""}>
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
      className="w-full flex items-center justify-center gap-2.5 h-11 border-border bg-white hover:bg-[#F7F5FF] hover:border-[#5738F5]/40 text-sm font-semibold text-[#17142B] shadow-2xs transition-all rounded-xl cursor-pointer focus-visible:ring-2 focus-visible:ring-[#5738F5]/40"
      onClick={onClick}
      disabled={disabled}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
