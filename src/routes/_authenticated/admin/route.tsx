import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { checkAccess } from "@/lib/admin";
import { AdminShell, AdminPending } from "@/components/admin/AdminShell";
import { FriendlyError } from "@/components/NotFoundPage";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      return { access: null };
    }
    const access = await checkAccess();
    return { access };
  },
  component: AdminGate,
  errorComponent: FriendlyError,
  pendingComponent: AdminPending,
});

function AdminGate() {
  const { user, access } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = Boolean(user && access?.admin && !access.suspended);

  useEffect(() => {
    if (user && !isAdmin) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [user, isAdmin, navigate]);

  if (!isAdmin) {
    return <AdminPending />;
  }

  return <AdminShell />;
}
