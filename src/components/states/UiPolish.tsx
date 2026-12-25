import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

/**
 * Reusable shaped skeleton grid for dashboard/admin/tool lists to prevent CLS.
 */
export function ListSkeleton({
  count = 4,
  heightClass = "h-20",
}: {
  count?: number;
  heightClass?: string;
}) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`${heightClass} w-full animate-pulse rounded-2xl border-2 border-[#E4DEFF] bg-[#F4F1FF]`}
        />
      ))}
    </div>
  );
}

/**
 * Reusable bold empty state with icon, concise reason, and optional primary action.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="qs-card flex flex-col items-center rounded-2xl border-2 border-dashed border-[#C9BFFB] bg-[#FBFAFF] px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#17142B] bg-[#EEEAFE] text-[#5738F5] shadow-[2px_2px_0_#17142B]">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden />}
      </span>
      <h3 className="mt-4 text-lg font-black tracking-tight text-[#17142B]">{title}</h3>
      <p className="mt-1 max-w-md text-sm font-medium leading-relaxed text-[#4B4566]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
