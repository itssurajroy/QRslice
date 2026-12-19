import { useEffect } from "react";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { myProfileQuery } from "@/lib/dashboard";
import { ClaimUsername } from "@/components/dashboard/ClaimUsername";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardPending } from "@/components/dashboard/DashboardPending";
import { FriendlyError } from "@/components/NotFoundPage";
import { checkAccess } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      return { access: null };
    }
    const access = await checkAccess();
    return { access };
  },
  head: () => panelHead("Dashboard", "Manage your QRslice creator page."),
  pendingComponent: DashboardPending,
  component: DashboardLayout,
});

function DashboardLayout() {
  const { user, access } = Route.useRouteContext();
  const navigate = useNavigate();
  const isSuspended = Boolean(access?.suspended);
  const q = useQuery({
    ...myProfileQuery,
    enabled: Boolean(user) && !isSuspended,
  });

  useEffect(() => {
    if (user && isSuspended) {
      void navigate({ to: "/sign-in", replace: true });
    }
  }, [user, isSuspended, navigate]);

  if (!user || isSuspended) return <DashboardPending />;
  if (q.isLoading) return <DashboardPending />;
  if (q.isError) return <FriendlyError />;
  if (!q.data)
    return (
      <main id="main-content" tabIndex={-1}>
        <ClaimUsername defaultName={(user.user_metadata?.full_name as string) ?? ""} />
      </main>
    );
  return (
    <DashboardShell profile={q.data}>
      <Outlet />
    </DashboardShell>
  );
}
