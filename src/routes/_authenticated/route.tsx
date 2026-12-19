import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPending } from "@/components/dashboard/DashboardPending";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: DashboardPending,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    return { user: data.user ?? null };
  },
  component: AuthenticatedGate,
});

function AuthenticatedGate() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !user) {
      void navigate({ to: "/sign-in", replace: true });
    }
  }, [hydrated, user, navigate]);

  if (!hydrated || !user) {
    return <DashboardPending />;
  }

  return <Outlet />;
}
