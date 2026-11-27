import { Skeleton } from "@/components/ui/skeleton";

export function PanelPending() {
  return (
    <div
      role="status"
      aria-label="Loading your page"
      className="min-h-screen bg-pale/40 flex flex-col"
    >
      {/* Top Navbar Skeleton */}
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-card/80 px-4 sm:px-8 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-5 w-20 rounded-full hidden sm:block" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </header>

      {/* Main Workspace Body */}
      <main className="flex-1 p-6 sm:p-8 max-w-6xl mx-auto w-full space-y-6">
        {/* Title & Action Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
          <div className="space-y-1.5">
            <Skeleton className="h-8 w-56 rounded-xl" />
            <Skeleton className="h-4 w-72 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>

        {/* Highlight Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-2xl shadow-xs" />
          <Skeleton className="h-28 rounded-2xl shadow-xs" />
          <Skeleton className="h-28 rounded-2xl shadow-xs" />
          <Skeleton className="h-28 rounded-2xl shadow-xs" />
        </div>

        {/* Content Card Skeleton */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <Skeleton className="h-6 w-44 rounded-md" />
          <div className="space-y-3 pt-2">
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
        </div>
      </main>
    </div>
  );
}
