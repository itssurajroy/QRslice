import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { SignInForm } from "@/components/auth/SignInForm";
import { SignUpForm } from "@/components/auth/SignUpForm";

export type AuthTab = "sign-in" | "sign-up";

const OPEN_AUTH_EVENT = "qrslice:open-auth";
const CLOSE_AUTH_EVENT = "qrslice:close-auth";

/** Close the auth popup from anywhere (e.g. after a successful sign-in). */
export function closeAuthModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CLOSE_AUTH_EVENT));
}

/** Open the auth popup from anywhere without navigating to a separate page. */
export function openAuthModal(tab: AuthTab = "sign-in") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<AuthTab>(OPEN_AUTH_EVENT, { detail: tab }));
}

/**
 * Centered auth popup: dim backdrop, white card, logo, and only the one
 * form that was asked for (Sign in OR Create account, never both, no tab
 * bar). A small footer link inside each form switches the popup content.
 * Reuses the exact same forms as the /sign-in and /sign-up routes (which
 * stay working for direct links). Closes on X, Esc, or backdrop click.
 * On mobile it becomes a full-screen sheet. Spacing is compact (smaller
 * logo/heading/padding, 44px controls via the forms' compact mode) so the
 * taller create-account form fits a desktop viewport without scrolling;
 * overflow scrolling remains only as a fallback for very short screens,
 * validation errors, or the mobile sheet.
 */
export function AuthModal() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<AuthTab>("sign-in");
  const closeRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<Element | null>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // The popup lives in the root layout, so navigation (successful login
  // redirect, forgot-password link, etc.) does not unmount it. Close it
  // whenever the route changes so it never stays over the next page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onOpen = (event: Event) => {
      openerRef.current = document.activeElement;
      const detail = (event as CustomEvent<AuthTab>).detail;
      setTab(detail === "sign-up" ? "sign-up" : "sign-in");
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    window.addEventListener(OPEN_AUTH_EVENT, onOpen);
    window.addEventListener(CLOSE_AUTH_EVENT, onClose);
    return () => {
      window.removeEventListener(OPEN_AUTH_EVENT, onOpen);
      window.removeEventListener(CLOSE_AUTH_EVENT, onClose);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "Tab" && cardRef.current) {
        // Keep keyboard focus inside the modal while it is open.
        const focusable = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    };
  }, [open]);

  if (!open) return null;

  // Switching forms unmounts the footer button that was clicked, which
  // would drop keyboard focus to the page behind the popup. Move focus
  // back to the close button so the focus trap keeps working.
  const switchTab = (next: AuthTab) => {
    setTab(next);
    window.setTimeout(() => closeRef.current?.focus(), 0);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#17142B]/55 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={tab === "sign-in" ? "Sign in to QRslice" : "Create your QRslice account"}
        className="qs-auth-card relative max-h-[100dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t-2 border-[#17142B] bg-white px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 shadow-[0_-8px_24px_-12px_rgba(23,20,43,0.2)] motion-safe:animate-in motion-safe:fade-in sm:max-h-[calc(100dvh-2rem)] sm:max-w-[480px] sm:rounded-2xl sm:border-2 sm:border-[#17142B] sm:px-7 sm:py-5 sm:shadow-[6px_6px_0_#5738F5]"
      >
        <style>{`
          .qs-auth-card input:focus{box-shadow:0 0 0 3px rgba(87,56,245,.18)!important}
        `}</style>

        <button
          ref={closeRef}
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-transparent text-[#4B4763] transition-colors hover:border-[#17142B] hover:bg-[#EEEAFE] hover:text-[#17142B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/60 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="mb-2 flex justify-center">
          <Logo size="md" link={false} />
        </div>

        <div className="mb-3 text-center">
          <h2 className="text-[1.5rem] font-extrabold leading-tight tracking-tight text-[#17142B]">
            {tab === "sign-in" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mx-auto mt-1 max-w-[36ch] text-balance text-sm leading-normal text-[#52525B]">
            {tab === "sign-in"
              ? "Sign in to manage your QRslice page, links, and QR codes."
              : "Create your QRslice page, links, and QR codes."}
          </p>
        </div>

        {tab === "sign-in" ? (
          <SignInForm
            idPrefix="modal-"
            compact
            onSwitchToSignUp={() => switchTab("sign-up")}
            onSuccess={() => setOpen(false)}
          />
        ) : (
          <SignUpForm
            idPrefix="modal-"
            compact
            onSwitchToSignIn={() => switchTab("sign-in")}
            onSuccess={() => setOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
