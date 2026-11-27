import { Skeleton } from "@/components/ui/skeleton";

export function PublicProfilePending() {
  return (
    <div
      role="status"
      aria-label="Loading creator page"
      className="min-h-screen bg-pale/40 flex flex-col items-center justify-between py-12 px-4"
    >
      <div className="w-full max-w-md mx-auto space-y-6 text-center">
        {/* Profile Avatar */}
        <div className="flex justify-center pt-2">
          <Skeleton className="h-24 w-24 rounded-full ring-4 ring-white shadow-sm" />
        </div>

        {/* Name and Handle */}
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 rounded-lg mx-auto" />
          <Skeleton className="h-4 w-28 rounded-md mx-auto" />
        </div>

        {/* Bio lines */}
        <div className="space-y-1.5 max-w-xs mx-auto">
          <Skeleton className="h-3.5 w-full rounded-md mx-auto" />
          <Skeleton className="h-3.5 w-4/5 rounded-md mx-auto" />
        </div>

        {/* Social Icons Strip */}
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>

        {/* Link Blocks Stack */}
        <div className="space-y-3 pt-3">
          <Skeleton className="h-14 w-full rounded-2xl shadow-xs" />
          <Skeleton className="h-14 w-full rounded-2xl shadow-xs" />
          <Skeleton className="h-14 w-full rounded-2xl shadow-xs" />
          <Skeleton className="h-14 w-full rounded-2xl shadow-xs" />
        </div>
      </div>

      {/* Footer Branding Badge */}
      <div className="pt-8">
        <Skeleton className="h-6 w-28 rounded-full mx-auto" />
      </div>
    </div>
  );
}
