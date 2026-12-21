import { createFileRoute } from "@tanstack/react-router";
import { HostedPagesEditor } from "@/components/dashboard/HostedPagesEditor";
import { Skeleton } from "@/components/ui/skeleton";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard/hosted")({
  head: () => panelHead("Hosted pages", "Menu, services, pay and more on your QRslice link."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-11 w-full rounded-full" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  ),
  component: HostedPagesEditor,
});
