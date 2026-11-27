import { createFileRoute, redirect } from "@tanstack/react-router";
import { checkAccess } from "@/lib/admin";
import { AdminShell, AdminPending } from "@/components/admin/AdminShell";
import { FriendlyError } from "@/components/NotFoundPage";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const access = await checkAccess();
    if (!access.admin) throw redirect({ to: "/dashboard" });
  },
  component: AdminShell,
  errorComponent: FriendlyError,
  pendingComponent: AdminPending,
});
