import { createFileRoute } from "@tanstack/react-router";
import { UsersView } from "@/components/admin/AdminViews";
import { adminQuery } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";
export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => panelHead("Admin users", "Manage QRslice accounts, profiles and plans."),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery).catch(() => null),
  component: UsersView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
