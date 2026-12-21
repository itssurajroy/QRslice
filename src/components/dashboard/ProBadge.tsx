import { useState } from "react";
import { CheckoutModal } from "./CheckoutModal";

export function ProBadge({
  onClick,
  label = "Pro",
  asSpan = false,
}: {
  onClick?: () => void;
  label?: string;
  /** Render a non-interactive badge, for use inside another button. */
  asSpan?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const badgeClass =
    "inline-flex min-h-6 items-center rounded-md bg-[#EEEAFE] px-2 py-0.5 text-[11px] font-semibold text-[#4328D9]";
  if (asSpan) return <span className={badgeClass}>{label}</span>;

  return (
    <>
      <button
        type="button"
        aria-label={`Upgrade to ${label}`}
        onClick={(e) => {
          e.stopPropagation();
          if (onClick) {
            onClick();
          } else {
            setOpen(true);
          }
        }}
        className={`${badgeClass} min-h-11 min-w-11 justify-center cursor-pointer transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35`}
      >
        {label}
      </button>
      {!onClick && (
        <CheckoutModal
          open={open}
          onOpenChange={setOpen}
          initialPlan={label.toLowerCase() === "business" ? "business" : "pro"}
        />
      )}
    </>
  );
}

export function Card({
  title,
  children,
  desc,
  action,
  className = "",
}: {
  title?: string;
  desc?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-primary/10 bg-white p-4 shadow-sm sm:p-5 md:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-bold tracking-tight text-[#17142B]">{title}</h2>
            )}
            {desc && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{desc}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
