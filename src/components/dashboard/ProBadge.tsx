import { useState } from "react";
import { CheckoutModal } from "./CheckoutModal";

export function ProBadge({ onClick, label = "Pro" }: { onClick?: () => void; label?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (onClick) {
            onClick();
          } else {
            setOpen(true);
          }
        }}
        className="label-tiny rounded-full bg-violet-ink px-2 py-0.5 text-[10px] text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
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
      className={`rounded-2xl border border-border bg-card p-5 card-hover md:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3>{title}</h3>}
            {desc && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
