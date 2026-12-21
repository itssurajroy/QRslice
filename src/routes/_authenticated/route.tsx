import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPending } from "@/components/dashboard/DashboardPending";

// This gate renders before the child route, so its loading label must
// match the destination: the moderator and admin consoles are not the
// user dashboard.
function AuthenticatedPending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const label = pathname.startsWith("/moderator")
    ? "Loading moderator console"
    : pathname.startsWith("/admin")
      ? "Loading admin console"
      : "Loading your dashboard";
  return <DashboardPending label={label} />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: AuthenticatedPending,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    return { user: data.user ?? null };
  },
  component: AuthenticatedGate,
});

function AuthenticatedGate() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !user) {
      // Preserve the intended destination so sign-in returns the user to
      // the page they asked for (sign-in validates the redirect target).
      void navigate({
        to: "/sign-in",
        search: { redirect: pathname } as never,
        replace: true,
      });
    }
  }, [hydrated, user, navigate, pathname]);

  if (!hydrated || !user) {
    return <AuthenticatedPending />;
  }

  return <Outlet />;
}
