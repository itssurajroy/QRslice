import { createFileRoute } from "@tanstack/react-router";
import { StoreAdminView } from "@/components/admin/StoreAdminView";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin/store")({
  head: () =>
    panelHead("Admin Store & Payouts", "Manage creator payouts, banking setups, and refunds."),
  component: StoreAdminView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
