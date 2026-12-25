import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  LayoutDashboard,
  Users,
  Globe,
  CreditCard,
  Settings,
  LogOut,
  ArrowLeft,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  LifeBuoy,
  Megaphone,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  QrCode,
  Plug,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/dashboard";

const items = [
  { to: "/admin", label: "Overview", desc: "Revenue, users and traffic", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", desc: "Accounts and subscriptions", icon: Users },
  { to: "/admin/profiles", label: "Profiles", desc: "Creator pages on the platform", icon: Globe },
  {
    to: "/admin/qr-inventory",
    label: "QR inventory",
    desc: "Printed standees, cards and stickers",
    icon: QrCode,
  },
  {
    to: "/admin/moderation",
    label: "Moderation",
    desc: "Reports and flagged handles",
    icon: ShieldAlert,
  },
  { to: "/admin/support", label: "Support", desc: "Tickets from users", icon: LifeBuoy },
  { to: "/admin/plans", label: "Plans", desc: "Pricing and plan rules", icon: CreditCard },
  {
    to: "/admin/announcements",
    label: "Announcements",
    desc: "Dashboard banners",
    icon: Megaphone,
  },
  {
    to: "/admin/integrations",
    label: "Integrations & Site",
    desc: "Analytics, ads, content, settings",
    icon: Plug,
  },
  { to: "/admin/settings", label: "System", desc: "Platform settings and health", icon: Settings },
  {
    to: "/admin/workspace",
    label: "Workspace & CMS",
    desc: "API keys, domains, team, blog",
    icon: ShieldCheck,
  },
] as const;

/* ------------------------------------------------------------------ */
/* Error boundary: a failing admin query must show an error with a    */
/* Retry action instead of an infinite skeleton or a blank section.   */
/* ------------------------------------------------------------------ */

export function isTwoFactorError(error: Error | null | undefined): boolean {
  if (!error?.message) return false;
  return /two[- ]?factor|aal2|mfa|authenticator/i.test(error.message);
}

function AdminTwoFactorCard({
  onVerified,
  onRetry,
  retrying = false,
}: {
  onVerified: () => void;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"checking" | "ready" | "no-factor" | "error">("checking");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (!active) return;
        if (error) {
          setStatus("error");
          setMessage(error.message || "Could not check your 2FA factors.");
          return;
        }
        const verified = data?.totp?.find((f) => f.status === "verified");
        if (verified?.id) {
          setFactorId(verified.id);
          setStatus("ready");
        } else {
          setStatus("no-factor");
          setMessage("No verified authenticator app found on this account.");
        }
      } catch (err) {
        if (!active) return;
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Network error checking 2FA status.");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setMessage("Enter the 6-digit code from your authenticator app.");
      return;
    }
    if (!factorId) {
      setMessage("No verified authenticator factor found.");
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: cleaned,
      });
      if (error) {
        setMessage(
          /invalid|expired|mismatch/i.test(error.message)
            ? "Invalid or expired code. Please try the current 6-digit code."
            : error.message || "Verification failed. Please try again.",
        );
        return;
      }
      // Refresh session so subsequent server-function requests send the upgraded AAL2 JWT.
      await supabase.auth.refreshSession();
      setCode("");
      onVerified();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Network error during verification.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="alert"
      className="qs-card mx-auto flex max-w-xl flex-col items-center rounded-2xl border-2 border-[#17142B] bg-white px-6 py-10 text-center shadow-[4px_4px_0_#5738F5]"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]">
        <ShieldCheck className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-5 text-2xl font-black tracking-tight text-[#17142B]">
        Two-factor verification required
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B4763]">
        Admin actions require a verified 2FA (AAL2) session. Enter your 6-digit authenticator code
        to continue without signing out.
      </p>

      {status === "checking" && (
        <p className="mt-5 text-sm font-semibold text-[#4B4763]">Checking authenticator status…</p>
      )}

      {status === "ready" && (
        <form onSubmit={handleVerify} className="mt-6 w-full max-w-xs space-y-3">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            aria-label="6-digit authenticator code"
            className="h-12 w-full rounded-xl border-2 border-[#17142B] bg-[#FBFAFF] text-center font-mono text-2xl font-black tracking-[0.35em] text-[#17142B] focus:outline-none focus:ring-2 focus:ring-[#5738F5]"
          />
          {message && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {message}
            </p>
          )}
          <Button
            type="submit"
            disabled={submitting || retrying || code.length !== 6}
            className="h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] text-sm font-bold text-white shadow-[3px_3px_0_#17142B] hover:bg-[#4328D9] disabled:opacity-60"
          >
            {submitting ? "Verifying…" : "Verify & unlock admin"}
          </Button>
        </form>
      )}

      {status === "no-factor" && (
        <div className="mt-5 space-y-3">
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            {message}
          </p>
          <Button
            asChild
            className="h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#17142B] hover:bg-[#4328D9]"
          >
            <Link to="/dashboard/settings">Set up 2FA in Security Settings</Link>
          </Button>
        </div>
      )}

      {status === "error" && (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          disabled={retrying}
          className="h-11 rounded-xl border-2 border-[#17142B] bg-white px-4 text-sm font-bold text-[#17142B]"
        >
          <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} aria-hidden />
          Retry
        </Button>
        <Button
          type="button"
          variant="outline"
          asChild
          className="h-11 rounded-xl border-2 border-[#DDD3FF] bg-white px-4 text-sm font-bold text-[#4B4763]"
        >
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

function AdminErrorFallback({
  error,
  onRetry,
  retrying = false,
}: {
  error: Error;
  onRetry: () => void;
  retrying?: boolean;
}) {
  if (isTwoFactorError(error)) {
    return <AdminTwoFactorCard onVerified={onRetry} onRetry={onRetry} retrying={retrying} />;
  }

  return (
    <div
      role="alert"
      className="qs-card mx-auto flex max-w-xl flex-col items-center rounded-2xl border-2 border-[#17142B] bg-white px-6 py-12 text-center shadow-[4px_4px_0_#5738F5]"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#17142B] bg-rose-600 text-white shadow-[2px_2px_0_#17142B]">
        <AlertTriangle className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-5 text-2xl font-black tracking-tight text-[#17142B]">
        This section failed to load
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B4763]">
        Retry, or go back to the overview.
      </p>
      {error.message ? (
        <p className="mt-4 max-w-md break-words rounded-xl border-2 border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-700">
          {error.message}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          onClick={onRetry}
          disabled={retrying}
          className="h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#17142B] transition hover:-translate-y-0.5 hover:bg-[#4328D9] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} aria-hidden />
          {retrying ? "Retrying…" : "Retry"}
        </Button>
        <Button
          size="default"
          variant="outline"
          asChild
          className="h-11 rounded-xl border-2 border-[#17142B] bg-white px-5 text-sm font-extrabold text-[#17142B] shadow-[3px_3px_0_#E4DEFF] transition hover:-translate-y-0.5 hover:bg-[#F7F5FF]"
        >
          <Link to="/admin">
            <LayoutDashboard className="h-4 w-4" aria-hidden />
            Overview
          </Link>
        </Button>
      </div>
    </div>
  );
}

type AdminErrorBoundaryProps = {
  children: ReactNode;
  /** Called on Retry before the boundary resets, e.g. to refetch queries. */
  onRetry?: () => void | Promise<void>;
};

type AdminErrorBoundaryState = {
  error: Error | null;
  retrying: boolean;
};

export class AdminErrorBoundary extends Component<
  AdminErrorBoundaryProps,
  AdminErrorBoundaryState
> {
  override state: AdminErrorBoundaryState = { error: null, retrying: false };

  static getDerivedStateFromError(error: Error): Partial<AdminErrorBoundaryState> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Admin] section failed to render", error, info.componentStack);
  }

  handleRetry = async () => {
    this.setState({ retrying: true });
    try {
      await this.props.onRetry?.();
    } catch {
      // Refetch failures surface again through the boundary on remount.
    } finally {
      // Resetting remounts the section, so suspense queries run again.
      this.setState({ error: null, retrying: false });
    }
  };

  override render() {
    const { error, retrying } = this.state;
    if (error) {
      return (
        <AdminErrorFallback
          error={error}
          retrying={retrying}
          onRetry={() => void this.handleRetry()}
        />
      );
    }
    return this.props.children;
  }
}

/** Route-level error UI for the admin gate (used as errorComponent). */
export function AdminRouteError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-[#F4F1FF] px-4 py-16">
      <AdminErrorFallback error={error} onRetry={reset} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loading states                                                      */
/* ------------------------------------------------------------------ */

export function AdminSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="flex items-center justify-between">
        <Skeleton className="h-11 w-48 rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

export function AdminPending() {
  return (
    <div role="status" aria-label="Loading admin console" className="min-h-screen bg-pale/40">
      <aside className="fixed inset-y-0 left-0 hidden w-[17.5rem] flex-col bg-[#17142B] px-5 py-6 lg:flex">
        <Skeleton className="h-11 w-32 rounded-lg bg-white/15" />
        <Skeleton className="mt-4 h-6 w-28 rounded-full bg-white/10" />
        <div className="mt-10 space-y-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full rounded-2xl bg-white/10" />
          ))}
        </div>
        <Skeleton className="mt-auto h-16 w-full rounded-2xl bg-white/10" />
      </aside>
      <div className="min-w-0 lg:pl-[17.5rem]">
        <header className="border-b border-violet-100 bg-white/85 px-4 py-3.5 backdrop-blur sm:px-6 lg:px-10">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-11 w-32 rounded-lg sm:w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-11 w-28 rounded-full sm:w-32" />
              <Skeleton className="hidden h-9 w-32 rounded-full sm:block" />
            </div>
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-10"
        >
          <AdminSkeleton />
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export function AdminShell() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { path, isLoading } = useRouterState({
    select: (s) => ({ path: s.location.pathname, isLoading: s.isLoading }),
  });
  const profileQuery = useQuery(myProfileQuery);
  const username = profileQuery.data?.username;
  const current =
    items.find(
      (item) => path === item.to || (item.to !== "/admin" && path.startsWith(`${item.to}/`)),
    ) ?? items[0];

  const mobileNavRef = useRef<HTMLElement | null>(null);

  // Set the tab title as soon as the section changes so it never lags
  // behind the previous section while the next one loads.
  useEffect(() => {
    document.title = `${current.label} · QRslice Admin`;
  }, [current.label]);

  // Keep the active section visible in the horizontally scrolling
  // mobile nav instead of leaving it off-screen after navigation.
  useEffect(() => {
    mobileNavRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/sign-in", replace: true });
  };

  return (
    <div className="qs-admin min-h-screen bg-[#F4F1FF]">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17.5rem] flex-col overflow-y-auto overflow-x-hidden bg-[#17142B] px-5 py-6 text-white lg:flex">
        <div className="relative">
          {/* Logo */}
          <div className="w-fit [filter:brightness(0)_invert(1)]">
            <Logo />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-200" aria-hidden />
            Admin
          </span>
        </div>

        <p className="label-tiny relative mb-3 mt-10 text-violet-200">Sections</p>
        <nav aria-label="Admin" className="relative space-y-1.5">
          {items.map(({ to, label, desc, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-violet-100 transition-all duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              activeProps={{
                className:
                  "bg-white text-violet-950 shadow-sm hover:bg-white hover:text-violet-950",
              }}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 transition group-hover:bg-white/15">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{label}</span>
                <span className="block truncate text-[11px] font-medium opacity-70">{desc}</span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 opacity-0 transition group-hover:opacity-60"
                aria-hidden
              />
            </Link>
          ))}
        </nav>

        {/* Signed-in admin card + sign out */}
        <div className="relative mt-auto rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#5738F5] text-sm font-bold text-white shadow-sm">
              {(username?.charAt(0) ?? "A").toUpperCase()}
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-sm font-bold text-white"
                title={username ? `@${username}` : "QRslice"}
              >
                {username ? `@${username}` : "QRslice"}
              </p>
              <p className="text-xs font-medium text-violet-200">Admin</p>
            </div>
          </div>
          <Button
            className="mt-4 min-h-11 w-full justify-center rounded-full border border-white/15 bg-white/10 font-semibold text-white transition hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            variant="ghost"
            onClick={signOut}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="min-w-0 lg:pl-[17.5rem]">
        {/* Header */}
        {/* Header scrolls away on phones (it is tall); only the nav rail
            below sticks, so content is never covered by a tall bar. */}
        <header className="border-b border-violet-100/80 bg-white px-4 py-3.5 sm:px-6 lg:sticky lg:top-0 lg:z-20 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="truncate text-2xl font-black tracking-[-0.03em] text-[#17142B]">
                  QRslice
                </h1>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#5738F5] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
                  <ShieldCheck className="h-3 w-3" aria-hidden />
                  Admin
                </span>
              </div>
              <p
                className="mt-0.5 truncate text-sm text-muted-foreground"
                title={username ? `${current.label} · signed in as @${username}` : current.label}
              >
                {current.label}
                {username ? ` · signed in as @${username}` : ""}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <Button
                size="sm"
                variant="outline"
                asChild
                className="min-h-11 flex-1 justify-center rounded-full border-violet-200 bg-white font-semibold shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] sm:flex-none"
              >
                <Link to="/moderator" className="gap-2">
                  <ShieldAlert className="h-4 w-4" aria-hidden />
                  Moderator
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                asChild
                className="min-h-11 flex-1 justify-center rounded-full border-violet-200 bg-white font-semibold shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] sm:flex-none"
              >
                <Link to="/dashboard" className="gap-2">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  Dashboard
                </Link>
              </Button>
              {username && (
                <Button
                  size="sm"
                  variant="ghost"
                  asChild
                  className="hidden min-h-11 rounded-full font-semibold md:inline-flex"
                >
                  <a
                    href={`/${username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-1.5 text-xs text-muted-foreground hover:text-[#4328D9]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    View public page
                  </a>
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                aria-label="Sign out"
                className="h-11 w-11 shrink-0 rounded-full lg:hidden"
                onClick={signOut}
              >
                <LogOut className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </div>
        </header>

        {/* Mobile / tablet nav: sticky rail under the scrolling header */}
        <nav
          ref={mobileNavRef}
          aria-label="Admin"
          className="sticky top-0 z-20 flex gap-1.5 overflow-x-auto overscroll-x-contain border-b border-violet-100/80 bg-[#F4F1FF]/95 px-4 py-2.5 backdrop-blur [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6 lg:hidden"
        >
          {items.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-violet-100 bg-white px-4 py-2 text-sm font-semibold text-[#17142B]/70 shadow-sm transition hover:border-violet-300 hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
              activeProps={{
                className: "border-transparent bg-[#5738F5] text-white shadow-sm hover:text-white",
              }}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <main
          id="main-content"
          tabIndex={-1}
          key={path}
          className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-10"
        >
          {isLoading ? (
            <AdminSkeleton />
          ) : (
            <AdminErrorBoundary
              key={path}
              onRetry={async () => {
                await qc.invalidateQueries();
              }}
            >
              <Suspense fallback={<AdminSkeleton />}>
                <Outlet />
              </Suspense>
            </AdminErrorBoundary>
          )}
        </main>
      </div>
    </div>
  );
}
