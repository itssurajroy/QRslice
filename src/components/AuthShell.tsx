import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  AlertTriangle,
  QrCode,
  Link2,
  BarChart3,
  IndianRupee,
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

/**
 * Auth layout: solid lavender background, white card, logo top center,
 * simple heading, pill inputs and buttons, minimal footer.
 * Split mode (sign-in / sign-up) adds a plain feature panel beside the
 * card on large screens so the page does not sit in empty space;
 * centered mode (forgot / reset) stays a single column.
 */
export function AuthShell({ title, subtitle, children, footer, mode = "split" }: AuthShellProps) {
  const lower = title.toLowerCase();
  const isSignIn = lower.includes("sign in") || lower.includes("welcome");
  const showSwitchLink = mode !== "centered" && !footer;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1FF] text-[#17142B] [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif]">
      <style>{`
        .qs-auth-card input:focus{box-shadow:0 0 0 3px rgba(87,56,245,.18)!important}
      `}</style>

      <header className="flex items-center justify-between px-4 py-4 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#52525B] transition hover:bg-white/70 hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>
        <span aria-hidden="true" className="w-14" />
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col items-center px-4 pb-14 pt-4 sm:px-6 sm:pt-10 lg:px-10"
      >
        <div
          className={
            mode === "centered"
              ? "w-full max-w-[440px]"
              : "grid w-full max-w-[440px] items-start gap-10 lg:max-w-[1040px] lg:grid-cols-[minmax(0,1fr)_440px]"
          }
        >
          {mode !== "centered" && (
            <section
              aria-label="What you get with QRslice"
              className="hidden rounded-3xl bg-[#17142B] p-8 text-white lg:block"
            >
              <h2 className="text-2xl font-bold leading-tight tracking-tight">
                Your page, your QR code, one link.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                Sign in to manage the page your audience already scans and taps.
              </p>
              <ul className="mt-7 space-y-5">
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                    <Link2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">Link-in-bio page</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/75">
                      Links, videos, socials and a tip jar on one page you control.
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">Profile QR code</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/75">
                      Download and print it. It points to your page and never changes.
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                    <BarChart3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">Views, clicks and scans</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/75">
                      See what visitors actually tap, recorded in your dashboard.
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                    <IndianRupee className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">Direct UPI tips</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/75">
                      Payments go straight to your UPI ID, with 0% platform fee.
                    </span>
                  </span>
                </li>
              </ul>
              <p className="mt-8 border-t border-white/15 pt-5 text-xs leading-relaxed text-white/70">
                Free plan included. Pro is ₹149/mo and Business is ₹299/mo, only if you need them.
              </p>
            </section>
          )}
          <div className="w-full">
            <div className="mb-5 flex justify-center sm:mb-6">
              <Logo size="lg" link={false} />
            </div>

            <div className="rounded-3xl border border-[#DDD3FF] bg-white px-5 py-7 shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)] sm:px-8 sm:py-8">
              <div className="mb-6 text-center">
                <h1 className="text-balance text-[1.65rem] font-bold leading-tight tracking-tight text-[#17142B] sm:text-[1.75rem]">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mx-auto mt-2 max-w-[34ch] break-words text-[15px] leading-relaxed text-[#52525B]">
                    {subtitle}
                  </p>
                )}
              </div>

              <div className="qs-auth-card">{children}</div>
            </div>

            {showSwitchLink && (
              <p className="mt-6 text-center text-sm text-[#52525B]">
                {isSignIn ? (
                  <>
                    New to QRslice?{" "}
                    <Link
                      to="/sign-up"
                      className="rounded px-1 py-1 font-semibold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    >
                      Create account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link
                      to="/sign-in"
                      className="rounded px-1 py-1 font-semibold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            )}

            {footer && <div className="mt-6 text-center text-sm text-[#52525B]">{footer}</div>}
          </div>
        </div>
      </main>

      <footer className="pb-[max(2rem,env(safe-area-inset-bottom))] text-center text-xs font-medium text-[#52525B]">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-5">
          <Link
            to="/terms"
            className="rounded-full px-2 py-2 transition hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Terms
          </Link>
          <Link
            to="/privacy"
            className="rounded-full px-2 py-2 transition hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Privacy
          </Link>
          <Link
            to="/contact"
            className="rounded-full px-2 py-2 transition hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Contact
          </Link>
          <span className="px-2 py-2">{`© ${new Date().getFullYear()} QRslice`}</span>
        </div>
      </footer>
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
  compact = false,
  labelAside,
}: {
  label: string;
  error?: string | null;
  errorId?: string;
  help?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
  /** Tighter spacing for the auth popup, so it fits the viewport. */
  compact?: boolean;
  /** Optional element shown on the label row, e.g. a handle preview. */
  labelAside?: ReactNode;
}) {
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="block min-w-0 pl-1 text-[13px] font-bold tracking-wide text-[#17142B]"
        >
          {label}
        </label>
        {labelAside}
      </div>
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          aria-live="polite"
          className="flex items-start gap-1.5 pl-1 pt-0.5 text-xs font-medium leading-relaxed text-destructive motion-safe:animate-in motion-safe:fade-in"
        >
          <span aria-hidden="true" className="font-bold leading-none mt-0.5">
            &bull;
          </span>
          <span>{error}</span>
        </p>
      ) : help ? (
        <div className="pl-1 text-xs text-[#52525B]">{help}</div>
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
  compact = false,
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
  /** 44px input instead of 48px, for the auth popup. */
  compact?: boolean;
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
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="relative">
        {showLockIcon && (
          <Lock
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5738F5] pointer-events-none"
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
          className={`${showLockIcon ? "pl-11" : "pl-5"} pr-12 ${compact ? "h-11" : "h-12"} rounded-full text-sm bg-[#FBFAFF] border-[#DDD3FF] text-[#17142B] placeholder:text-[#6B6780] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15 focus-visible:border-[#5738F5] focus-visible:bg-white transition-all ${
            ariaInvalid ? "border-destructive focus-visible:ring-destructive/25" : ""
          }`}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          disabled={disabled}
          className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#52525B] transition-colors hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] disabled:opacity-50"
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4328D9]"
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
export function PasswordStrengthMeter({
  password,
  compact = false,
}: {
  password: string;
  /** One-row checklist, so typing a password does not push the popup CTA off-screen. */
  compact?: boolean;
}) {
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
    { label: "Fair", color: "bg-[#B9A8FF]", textColor: "text-[#5738F5]" },
    { label: "Good", color: "bg-[#5738F5]", textColor: "text-[#4328D9]" },
    { label: "Strong", color: "bg-[#4328D9]", textColor: "text-[#4328D9]" },
  ] as const;

  const currentLevel = levels[Math.max(0, Math.min(score - 1, 3))] ?? defaultLevel;

  return (
    <div className={compact ? "space-y-1 pt-1" : "space-y-1.5 pt-1.5"}>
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
      <div
        className={
          compact
            ? "grid grid-cols-4 gap-1 text-[10px] leading-tight text-[#52525B]"
            : "grid grid-cols-2 gap-1 text-[11px] text-[#52525B] pt-0.5"
        }
      >
        <span className={password.length >= 8 ? "text-[#4328D9] font-semibold" : ""}>
          {password.length >= 8 ? "✓" : "•"} {compact ? "8+ chars" : "8+ characters"}
        </span>
        <span
          className={
            /[a-z]/.test(password) && /[A-Z]/.test(password) ? "text-[#4328D9] font-semibold" : ""
          }
        >
          {/[a-z]/.test(password) && /[A-Z]/.test(password) ? "✓" : "•"}{" "}
          {compact ? "Upper/lower" : "Upper & lower case"}
        </span>
        <span className={/[0-9]/.test(password) ? "text-[#4328D9] font-semibold" : ""}>
          {/[0-9]/.test(password) ? "✓" : "•"} {compact ? "Numbers" : "Numbers included"}
        </span>
        <span className={/[^A-Za-z0-9]/.test(password) ? "text-[#4328D9] font-semibold" : ""}>
          {/[^A-Za-z0-9]/.test(password) ? "✓" : "•"} {compact ? "Symbol" : "Special symbol (!@#)"}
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
  compact = false,
}: {
  onClick: () => void;
  disabled?: boolean;
  text?: string;
  /** 44px button instead of 48px, for the auth popup. */
  compact?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      className={`flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border-[#DDD3FF] bg-white text-sm font-bold text-[#17142B] transition-all hover:border-[#5738F5]/50 hover:bg-[#F7F5FF] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20 disabled:cursor-not-allowed disabled:opacity-60 ${compact ? "h-11" : "h-12"}`}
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
