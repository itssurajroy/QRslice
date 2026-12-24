import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementsView } from "@/components/admin/AnnouncementsView";
import { adminQuery } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  head: () => panelHead("Admin Communications", "Compose and schedule platform announcements."),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery).catch(() => null),
  component: AnnouncementsView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
