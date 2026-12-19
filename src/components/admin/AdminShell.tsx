import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Suspense } from "react";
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
  LifeBuoy,
  Megaphone,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/dashboard";

const items = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/profiles", label: "Profiles", icon: Globe },
  { to: "/admin/store", label: "Store & Payouts", icon: ShoppingBag },
  { to: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
  { to: "/admin/support", label: "Support", icon: LifeBuoy },
  { to: "/admin/plans", label: "Plans", icon: CreditCard },
  { to: "/admin/announcements", label: "Communications", icon: Megaphone },
  { to: "/admin/settings", label: "System Diagnostics", icon: Settings },
] as const;

export function AdminSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-48 rounded-xl" />
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

export function AdminPending() {
  return (
    <div role="status" aria-label="Loading admin console" className="min-h-screen bg-pale/40">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-card px-4 py-6 lg:flex">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <div className="mt-8 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl" />
          ))}
        </div>
      </aside>
      <div className="min-w-0 lg:pl-60">
        <header className="border-b border-border bg-card px-4 py-4 md:px-8 flex items-center justify-between">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:p-8"
        >
          <AdminSkeleton />
        </main>
      </div>
    </div>
  );
}

export function AdminShell() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { path, isLoading } = useRouterState({
    select: (s) => ({ path: s.location.pathname, isLoading: s.isLoading }),
  });
  const profileQuery = useQuery(myProfileQuery);
  const username = profileQuery.data?.username;

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/sign-in", replace: true });
  };

  return (
    <div className="min-h-screen bg-pale">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-card p-5 lg:flex">
        <Logo />
        <p className="label-tiny mb-3 mt-10 text-muted-foreground">Admin Console</p>
        <nav className="space-y-2">
          {items.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-muted-foreground hover:bg-pale"
              activeProps={{ className: "bg-lavender text-violet-ink" }}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <Button className="mt-auto justify-start" variant="ghost" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </aside>
      <div className="min-w-0 lg:pl-60">
        <header className="border-b border-border bg-card px-4 py-4 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-bold text-foreground">QRslice Admin</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link to="/moderator" className="gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Moderator Console
                </Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/dashboard" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Creator Dashboard
                </Link>
              </Button>
              {username && (
                <Button size="sm" variant="ghost" asChild>
                  <a
                    href={`/${username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View public page
                  </a>
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                aria-label="Sign out"
                className="lg:hidden"
                onClick={signOut}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <nav className="mt-4 flex gap-1 overflow-x-auto lg:hidden">
            {items.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground"
                activeProps={{ className: "bg-lavender text-violet-ink" }}
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          key={path}
          className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:p-8"
        >
          {isLoading ? (
            <AdminSkeleton />
          ) : (
            <Suspense fallback={<AdminSkeleton />}>
              <Outlet />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}
