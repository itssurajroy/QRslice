import { Skeleton } from "@/components/ui/skeleton";

export function DashboardPending({ label = "Loading your dashboard" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="min-h-screen bg-pale/40 flex">
      <span className="sr-only">{label}</span>
      {/* Desktop Sidebar Skeleton */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-[#17142B] px-4 py-5 lg:flex">
        {/* Logo and Studio badge */}
        <div className="flex items-center justify-between px-2">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>

        {/* User Card Pill */}
        <div className="mt-7 px-3 flex items-center gap-3 rounded-2xl bg-pale/60 p-2.5 border border-border/60">
          <Skeleton className="h-9 w-9 rounded-xl flex-shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-24 rounded-md" />
            <Skeleton className="h-2.5 w-16 rounded-md" />
          </div>
        </div>

        {/* Nav Items List */}
        <div className="mt-6 px-3">
          <Skeleton className="h-3 w-24 rounded-md mb-3" />
          <div className="space-y-1.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2">
                <Skeleton className="h-4 w-4 rounded-md flex-shrink-0" />
                <Skeleton className="h-4 w-28 rounded-md" />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom User / Plan Skeleton */}
        <div className="mt-auto px-3 pt-4 border-t border-border/70 space-y-2">
          <Skeleton className="h-8 w-full rounded-xl" />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Navbar Skeleton */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-card/80 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-32 rounded-lg" />
            <Skeleton className="h-5 w-16 rounded-full hidden sm:block" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full hidden md:block" />
          </div>
        </header>

        {/* Body Workspace Skeleton */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1240px] flex-1 space-y-6 px-4 py-6 md:py-8 lg:px-8"
        >
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Skeleton className="h-24 rounded-2xl shadow-xs" />
            <Skeleton className="h-24 rounded-2xl shadow-xs" />
            <Skeleton className="h-24 rounded-2xl shadow-xs" />
            <Skeleton className="h-24 rounded-2xl shadow-xs" />
          </div>

          {/* Main Content & Phone Preview Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Cards / Block List Skeleton */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between pb-1">
                <Skeleton className="h-6 w-36 rounded-md" />
                <Skeleton className="h-8 w-28 rounded-lg" />
              </div>
              <Skeleton className="h-20 w-full rounded-2xl shadow-xs" />
              <Skeleton className="h-20 w-full rounded-2xl shadow-xs" />
              <Skeleton className="h-20 w-full rounded-2xl shadow-xs" />
              <Skeleton className="h-32 w-full rounded-2xl shadow-xs" />
            </div>

            {/* Mobile Phone Mockup Frame Skeleton (Desktop) */}
            <div className="hidden xl:block lg:col-span-5 xl:col-span-4">
              <div className="mx-auto flex h-[620px] w-[min(310px,100%)] flex-col items-center justify-between rounded-[3.2rem] bg-[#0F0F12] p-3 shadow-sm">
                {/* Dynamic island notch */}
                <Skeleton className="h-4 w-20 rounded-full mx-auto mt-1" />

                {/* Inner phone preview skeleton */}
                <div className="w-full space-y-4 py-4 text-center">
                  <Skeleton className="h-16 w-16 rounded-full mx-auto" />
                  <Skeleton className="h-4 w-28 rounded-md mx-auto" />
                  <Skeleton className="h-3 w-40 rounded-md mx-auto" />
                  <div className="space-y-2 pt-2 px-3">
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <Skeleton className="h-10 w-full rounded-xl" />
                  </div>
                </div>

                {/* Home bar */}
                <Skeleton className="h-1 w-24 rounded-full mx-auto mb-1" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
