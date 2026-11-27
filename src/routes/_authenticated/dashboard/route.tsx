import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { myProfileQuery } from "@/lib/dashboard";
import { ClaimUsername } from "@/components/dashboard/ClaimUsername";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardPending } from "@/components/dashboard/DashboardPending";
import { FriendlyError } from "@/components/NotFoundPage";
import { checkAccess } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async () => {
    const access = await checkAccess();
    if (access.suspended) throw redirect({ to: "/sign-in" });
  },
  head: () => panelHead("Dashboard", "Manage your QRslice creator page."),
  pendingComponent: DashboardPending,
  component: DashboardLayout,
});

function DashboardLayout() {
  const { user } = Route.useRouteContext();
  const q = useQuery(myProfileQuery);
  if (q.isLoading) return <DashboardPending />;
  if (q.isError) return <FriendlyError />;
  if (!q.data)
    return <ClaimUsername defaultName={(user.user_metadata?.full_name as string) ?? ""} />;
  return (
    <DashboardShell profile={q.data}>
      <Outlet />
    </DashboardShell>
  );
}
