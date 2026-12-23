import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { myProfileQuery } from "@/lib/dashboard";
import { supabase } from "@/integrations/supabase/client";
import { canUse } from "@/lib/access";
import { isPaid } from "@/lib/plans";

/**
 * Shared shell for the QR designer / scanner / UTM tools.
 * Plan comes from the same source the dashboard uses: myProfileQuery
 * (profiles.plan, with admins mapped to Business) plus canUse/isPaid.
 * Signed-out visitors and Free profiles get basic QR + watermark;
 * Pro/Business get premium designs and no watermark.
 *
 * Default deny: premium requires a server-verified auth user whose id
 * owns a profile fetched after that verification, and that profile's
 * plan is pro/business. A cached profile or a stale local session alone
 * never grants premium, so signing out (or switching accounts) cannot
 * leak the previous plan from the React Query cache while a refetch is
 * pending, stale, or errored. Signed-out, loading, and error states all
 * resolve to Free, whatever the tool input validity is: the caption and
 * watermark depend on the plan only, never on valid/invalid input.
 */
export function useToolPlan() {
  const q = useQuery({
    ...myProfileQuery,
    // Public tool pages render on the server too; only check the session in the browser.
    enabled: typeof window !== "undefined",
    retry: false,
    staleTime: 60_000,
  });
  // undefined = auth not verified yet (treat as Free); null = signed out.
  const [authUserId, setAuthUserId] = useState<string | null | undefined>(undefined);
  // Timestamp of the last server auth verification. Only a profile fetched
  // at or after this moment can grant premium, so a profile cached from an
  // earlier signed-in session can never flip a signed-out visitor to Pro
  // (for example while they are typing an invalid URL).
  const [verifiedAt, setVerifiedAt] = useState(0);
  const refetchRef = useRef(q.refetch);
  refetchRef.current = q.refetch;
  useEffect(() => {
    let alive = true;
    const verify = () => {
      // getUser validates the token with the auth server; getSession only
      // reads local storage and can report a stale, signed-out session.
      supabase.auth
        .getUser()
        .then(({ data, error }) => {
          if (!alive) return;
          setAuthUserId(error ? null : (data.user?.id ?? null));
          setVerifiedAt(Date.now());
          // Re-fetch the profile against the just-verified auth state.
          void refetchRef.current();
        })
        .catch(() => {
          if (!alive) return;
          setAuthUserId(null);
          setVerifiedAt(Date.now());
        });
    };
    verify();
    const { data } = supabase.auth.onAuthStateChange(() => {
      // Any auth change (sign-in, sign-out, account switch) re-verifies
      // from scratch; until it resolves, premium stays off via verifiedAt.
      setVerifiedAt(Date.now());
      verify();
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const profile = q.isSuccess ? q.data : null;
  const profileIsFresh = verifiedAt > 0 && q.dataUpdatedAt >= verifiedAt;
  const ownsProfile = Boolean(
    authUserId && profileIsFresh && profile && profile.user_id === authUserId,
  );
  const plan = ownsProfile && profile ? profile.plan : "free";
  const premium =
    Boolean(authUserId) && ownsProfile && canUse(plan, "remove-branding") && isPaid(plan);
  return {
    plan,
    premium,
    signedIn: Boolean(authUserId),
    planLoading: authUserId === undefined || q.isLoading,
    watermark: !premium,
  };
}

export const toolFont = "[font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";

export const inputCls =
  "h-12 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20";

export const labelCls = "block text-sm font-extrabold leading-snug text-[#17142B]";

export const cardCls = "min-w-0 rounded-2xl border border-[#E4DEFF] bg-white p-4 shadow-sm sm:p-6";

export function ToolHero({
  title,
  subtitle,
  badge,
  chips,
}: {
  title: string;
  subtitle: string;
  /** Short factual label above the title, e.g. "Free GST calculator for India". */
  badge?: ReactNode;
  /** Short factual facts under the subtitle, e.g. ["PNG + SVG", "No sign-up"]. */
  chips?: string[];
}) {
  return (
    <section className="border-b-2 border-[#DDD3FF] bg-[#FBFAFF] pb-8 pt-10 text-center md:pb-12 md:pt-14">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {badge && (
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border-2 border-[#17142B] bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4328D9] shadow-[2px_2px_0_#5738F5]">
            {badge}
          </p>
        )}
        <h1 className="mx-auto max-w-4xl text-balance text-[2rem] font-black leading-[1.06] tracking-[-0.03em] text-[#17142B] sm:text-4xl md:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4763] md:text-lg">
          {subtitle}
        </p>
        {chips && chips.length > 0 && (
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {chips.map((chip) => (
              <li
                key={chip}
                className="rounded-xl border-2 border-[#DDD3FF] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#4328D9] shadow-[2px_2px_0_#E4DEFF]"
              >
                {chip}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function ProBadge() {
  return (
    <span className="inline-flex items-center rounded-md bg-[#5738F5] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
      Pro
    </span>
  );
}

/** Honest plan note shown next to premium controls and downloads. */
export function PlanNote({ premium, signedIn }: { premium: boolean; signedIn: boolean }) {
  if (premium) {
    return (
      <p className="rounded-xl bg-[#EEEAFE] px-4 py-3 text-xs font-bold leading-relaxed text-[#4328D9]">
        Your plan includes every QR design preset, full customisation and watermark-free downloads.
      </p>
    );
  }
  return (
    <div className="rounded-xl bg-[#EEEAFE] px-4 py-3 text-xs font-medium leading-relaxed text-[#4B4566]">
      <p>
        <span className="font-extrabold text-[#17142B]">Free:</span> four finished design presets
        and a small “Made with QRslice” caption below the QR on downloads.{" "}
        <span className="font-extrabold text-[#17142B]">Pro:</span> every preset, custom colours,
        gradient, shapes, centre logo, transparent background, high-resolution export and no
        caption.
      </p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-extrabold">
        <Link
          to="/pricing"
          className="rounded-sm text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
        >
          See Pro pricing
        </Link>
        {!signedIn && (
          <Link
            to="/sign-in"
            className="rounded-sm text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
          >
            Already on Pro? Sign in
          </Link>
        )}
      </p>
    </div>
  );
}

/** Wraps a premium control group: visible but locked for Free, with a clear reason. */
export function PremiumGate({
  premium,
  title,
  children,
}: {
  premium: boolean;
  title: string;
  children: ReactNode;
}) {
  if (premium) return <>{children}</>;
  return (
    <div className="relative">
      <div aria-hidden inert className="pointer-events-none select-none opacity-45 saturate-50">
        {children}
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/70 p-4 text-center">
        <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[#5738F5] px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-sm">
          <Lock className="h-3.5 w-3.5 text-[#EEEAFE]" /> {title} is a Pro design feature
        </span>
        <Link
          to="/pricing"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#5738F5] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm outline-none transition hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
        >
          Upgrade to Pro
        </Link>
      </div>
    </div>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-2 text-pretty text-xs font-bold leading-relaxed text-red-700">
      {children}
    </p>
  );
}

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-base font-extrabold leading-snug tracking-tight text-[#17142B]">
        {title}
      </h3>
      <p className="mt-2 text-pretty text-sm font-medium leading-relaxed text-[#4B4566] [overflow-wrap:anywhere]">
        {children}
      </p>
    </div>
  );
}
