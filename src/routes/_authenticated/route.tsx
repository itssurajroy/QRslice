import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPending } from "@/components/dashboard/DashboardPending";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: DashboardPending,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/sign-in" });
    return { user: data.user };
  },
  component: () => <Outlet />,
});
