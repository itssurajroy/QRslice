import { createFileRoute } from "@tanstack/react-router";
import { DynamicQrCodes } from "@/components/dashboard/DynamicQrCodes";
import { Skeleton } from "@/components/ui/skeleton";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard/dynamic-qr")({
  head: () =>
    panelHead(
      "Dynamic QR codes",
      "Claim printed QR standees and change where they point, no reprint needed.",
    ),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  ),
  component: DynamicQrCodes,
});
