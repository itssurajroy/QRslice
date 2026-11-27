import type { ReactNode } from "react";

export type DeviceFrameVariant = "iphone" | "android" | "minimal";

export function PhoneFrame({
  children,
  variant = "iphone",
  className = "",
}: {
  children: ReactNode;
  variant?: DeviceFrameVariant;
  className?: string;
}) {
  if (variant === "minimal") {
    return (
      <div
        className={`relative mx-auto w-[300px] max-w-full rounded-[2.5rem] bg-card p-2.5 shadow-[0_25px_70px_-20px_rgba(124,58,237,0.35),0_10px_30px_-10px_rgba(0,0,0,0.15)] ring-1 ring-border/80 ${className}`}
      >
        <div className="relative h-[580px] overflow-hidden rounded-[2rem] bg-background">
          <div className="h-full overflow-y-auto overflow-x-hidden no-scrollbar pt-2 overscroll-contain">
            {children}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "android") {
    return (
      <div
        className={`relative mx-auto w-[305px] max-w-full rounded-[2.75rem] bg-[#121316] p-[9px] shadow-[0_30px_75px_-20px_rgba(124,58,237,0.35),0_12px_35px_-10px_rgba(0,0,0,0.4)] ring-1 ring-white/10 ${className}`}
      >
        {/* Hardware side button */}
        <div className="absolute -right-[3px] top-28 h-14 w-[3px] rounded-r bg-zinc-600" />
        <div className="absolute -right-[3px] top-48 h-20 w-[3px] rounded-r bg-zinc-600" />

        {/* Screen Chassis */}
        <div className="relative h-[580px] overflow-hidden rounded-[2.3rem] bg-background">
          {/* Centered Camera Punch-Hole */}
          <div className="absolute left-1/2 top-3 z-30 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-black ring-1 ring-zinc-800">
            <div className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
          </div>

          {/* Content Viewport */}
          <div className="h-full overflow-y-auto overflow-x-hidden no-scrollbar pt-6 overscroll-contain">
            {children}
          </div>

          {/* Bottom Gestural Pill */}
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 h-1 w-28 rounded-full bg-foreground/20" />
        </div>
      </div>
    );
  }

  // Default: iPhone Pro with Titanium Frame & Dynamic Island
  return (
    <div
      className={`relative mx-auto w-[305px] max-w-full rounded-[3.25rem] bg-gradient-to-b from-[#1C1C22] to-[#0A0A0D] p-[10px] shadow-[0_35px_85px_-20px_rgba(124,58,237,0.4),0_15px_40px_-10px_rgba(0,0,0,0.5)] ring-1 ring-white/15 ${className}`}
    >
      {/* Outer specular edge reflection */}
      <div className="pointer-events-none absolute inset-0 rounded-[3.25rem] ring-1 ring-inset ring-white/10" />

      {/* Side Hardware Buttons */}
      <div className="absolute -left-[3.5px] top-24 h-8 w-[3.5px] rounded-l bg-zinc-600" />
      <div className="absolute -left-[3.5px] top-36 h-12 w-[3.5px] rounded-l bg-zinc-600" />
      <div className="absolute -left-[3.5px] top-52 h-12 w-[3.5px] rounded-l bg-zinc-600" />
      <div className="absolute -right-[3.5px] top-36 h-16 w-[3.5px] rounded-r bg-zinc-600" />

      {/* Screen container */}
      <div className="relative h-[580px] overflow-hidden rounded-[2.65rem] bg-background shadow-inner">
        {/* Dynamic Island Header */}
        <div className="absolute left-1/2 top-2.5 z-30 flex h-6 w-28 -translate-x-1/2 items-center justify-between rounded-full bg-black px-3 shadow-md ring-1 ring-zinc-800">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-zinc-800" />
            <div className="h-1.5 w-1.5 rounded-full bg-primary/80 animate-pulse" />
          </div>
          <div className="h-2 w-2 rounded-full bg-zinc-900 ring-1 ring-zinc-800" />
        </div>

        {/* Content viewport with momentum scroll */}
        <div className="h-full overflow-y-auto overflow-x-hidden no-scrollbar pt-7 overscroll-contain">
          {children}
        </div>

        {/* Home Indicator bar */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 h-1 w-32 rounded-full bg-foreground/25" />
      </div>
    </div>
  );
}
