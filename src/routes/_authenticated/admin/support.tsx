import { createFileRoute } from "@tanstack/react-router";
import { SupportView } from "@/components/admin/SupportView";
import { adminQuery } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin/support")({
  head: () => panelHead("Admin Support Inbox", "Manage and reply to creator support tickets."),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery).catch(() => null),
  component: SupportView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
