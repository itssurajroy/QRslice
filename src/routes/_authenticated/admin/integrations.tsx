import { createFileRoute } from "@tanstack/react-router";
import { IntegrationsAdminView } from "@/components/admin/IntegrationsAdminView";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin/integrations")({
  head: () =>
    panelHead(
      "Integrations & Site",
      "Analytics, ads, site identity, plan display, email templates, legal content and hosted-page moderation.",
    ),
  component: IntegrationsAdminView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
