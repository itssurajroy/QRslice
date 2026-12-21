import { createFileRoute } from "@tanstack/react-router";
import { QrAssignmentsView } from "@/components/admin/QrAssignmentsView";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin/qr-inventory")({
  head: () =>
    panelHead(
      "Printed QR inventory",
      "Generate, print, sell and assign printed QR standees, cards and stickers.",
    ),
  component: QrAssignmentsView,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
