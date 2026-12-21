import { useEffect } from "react";
import { createFileRoute, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { checkAccess } from "@/lib/admin";
import { AdminShell, AdminPending, AdminRouteError } from "@/components/admin/AdminShell";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      return { access: null };
    }
    const access = await checkAccess();
    return { access };
  },
  component: AdminGate,
  // A failing access check shows the premium admin error with Retry
  // (reset re-runs beforeLoad) instead of a blank or stuck screen.
  errorComponent: AdminErrorComponent,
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

// The router passes `error: unknown`; AdminRouteError renders an Error.
// Normalize here so the route slot is typed correctly without weakening
// AdminRouteError's own props.
function AdminErrorComponent({ error, reset }: ErrorComponentProps) {
  const normalized =
    error instanceof Error
      ? error
      : new Error(typeof error === "string" && error ? error : "Admin console failed to load.");
  return <AdminRouteError error={normalized} reset={reset} />;
}
