import { createFileRoute } from "@tanstack/react-router";
import { ModerationView } from "@/components/admin/ModerationView";
import { TestimonialsModerationCard } from "@/components/admin/TestimonialsModerationCard";
import { adminQuery } from "@/lib/admin";
import { panelHead } from "@/lib/metadata";
import { FriendlyError } from "@/components/NotFoundPage";
import { Skeleton } from "@/components/ui/skeleton";

function ModerationPage() {
  return (
    <div>
      <ModerationView />
      <TestimonialsModerationCard />
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/admin/moderation")({
  head: () => panelHead("Admin Moderation", "Review flagged accounts, handles and content."),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery).catch(() => null),
  component: ModerationPage,
  errorComponent: FriendlyError,
  notFoundComponent: () => <p>Page not found.</p>,
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-64" />
    </div>
  ),
});
