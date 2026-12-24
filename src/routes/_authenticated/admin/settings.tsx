import { createFileRoute } from "@tanstack/react-router";
import { AdminSettings } from "@/components/admin/AdminViews";
import { adminQuery } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";
export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () =>
    panelHead(
      "System Diagnostics",
      "Platform operational controls, audit logs, and administrative security posture.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery).catch(() => null),
  component: AdminSettings,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
