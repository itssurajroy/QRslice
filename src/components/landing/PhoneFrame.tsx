import type { ReactNode } from "react";

export type DeviceFrameVariant = "iphone" | "android" | "minimal";
export type PhoneFrameSize = "default" | "hero";

// Hero size is deliberately prominent: a full-width phone on mobile
// (capped at 340px / 90vw so it never overflows) growing to 400px on
// wide screens. Screen heights keep a realistic ~2:1 phone ratio, so
// more of the profile is visible instead of a squat preview.
const FRAME_WIDTH: Record<PhoneFrameSize, string> = {
  default: "w-[305px]",
  hero: "w-[min(340px,90vw)] sm:w-[364px] lg:w-[384px] xl:w-[400px]",
};
const SCREEN_HEIGHT: Record<PhoneFrameSize, string> = {
  default: "h-[580px]",
  hero: "h-[640px] sm:h-[684px] lg:h-[720px] xl:h-[750px]",
};

export function PhoneFrame({
  children,
  variant = "iphone",
  size = "default",
  className = "",
}: {
  children: ReactNode;
  variant?: DeviceFrameVariant;
  size?: PhoneFrameSize;
  className?: string;
}) {
  if (variant === "minimal") {
    return (
      <div
        className={`relative mx-auto ${FRAME_WIDTH[size]} max-w-full rounded-[2.5rem] bg-card p-2.5 shadow-[0_25px_70px_-20px_rgba(124,58,237,0.35),0_10px_30px_-10px_rgba(0,0,0,0.15)] ring-1 ring-border/80 ${className}`}
      >
        <div
          className={`relative ${SCREEN_HEIGHT[size]} overflow-hidden rounded-[2rem] bg-background`}
        >
          <div className="h-full overflow-hidden no-scrollbar pt-2 overscroll-contain">
            {children}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "android") {
    return (
      <div
        className={`relative mx-auto ${FRAME_WIDTH[size]} max-w-full rounded-[2.75rem] bg-[#121316] p-[9px] shadow-[0_30px_75px_-20px_rgba(124,58,237,0.35),0_12px_35px_-10px_rgba(0,0,0,0.4)] ring-1 ring-white/10 ${className}`}
      >
        {/* Hardware side button */}
        <div
          aria-hidden="true"
          className="absolute -right-[3px] top-28 h-14 w-[3px] rounded-r bg-zinc-600"
        />
        <div
          aria-hidden="true"
          className="absolute -right-[3px] top-48 h-20 w-[3px] rounded-r bg-zinc-600"
        />

        {/* Screen Chassis */}
        <div
          className={`relative ${SCREEN_HEIGHT[size]} overflow-hidden rounded-[2.3rem] bg-background`}
        >
          {/* Centered Camera Punch-Hole */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-3 z-30 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-black ring-1 ring-zinc-800"
          >
            <div className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
          </div>

          {/* Content Viewport */}
          <div className="h-full overflow-hidden no-scrollbar pt-6 overscroll-contain">
            {children}
          </div>

          {/* Bottom Gestural Pill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 h-1 w-28 rounded-full bg-foreground/20"
          />
        </div>
      </div>
    );
  }

  // Default: iPhone Pro style. Three physical layers, outside in:
  // brushed titanium edge, black bezel, then the screen itself.
  return (
    <div
      className={`relative mx-auto ${FRAME_WIDTH[size]} max-w-full rounded-[3.4rem] bg-[linear-gradient(145deg,#45454f_0%,#17171c_26%,#33333c_50%,#0c0c10_76%,#4a4a55_100%)] p-[5px] shadow-[0_54px_104px_-28px_rgba(23,20,43,0.5),0_26px_52px_-18px_rgba(87,56,245,0.38),0_5px_14px_rgba(23,20,43,0.2)] ring-1 ring-black/70 ${className}`}
    >
      {/* Specular highlight travelling down the titanium edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[3.4rem] ring-1 ring-inset ring-white/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-10 left-0 w-px bg-white/35"
      />

      {/* Antenna breaks in the metal band */}
      <div aria-hidden="true" className="absolute left-[72px] top-0 h-[5px] w-2 bg-zinc-500/70" />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-[72px] h-[5px] w-2 bg-zinc-500/70"
      />

      {/* Side hardware buttons: action, volume up/down, power */}
      <div
        aria-hidden="true"
        className="absolute -left-[3px] top-[104px] h-8 w-[3px] rounded-l-md bg-[linear-gradient(90deg,#55555f,#232329)] shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[3px] top-[150px] h-[52px] w-[3px] rounded-l-md bg-[linear-gradient(90deg,#55555f,#232329)] shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[3px] top-[212px] h-[52px] w-[3px] rounded-l-md bg-[linear-gradient(90deg,#55555f,#232329)] shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-[3px] top-[160px] h-[76px] w-[3px] rounded-r-md bg-[linear-gradient(270deg,#55555f,#232329)] shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
      />

      {/* Black bezel between titanium and glass */}
      <div className="relative rounded-[3.1rem] bg-black p-[6px] ring-1 ring-white/10">
        {/* Screen */}
        <div
          className={`relative ${SCREEN_HEIGHT[size]} overflow-hidden rounded-[2.75rem] bg-background shadow-inner`}
        >
          {/* Dynamic Island with camera lens */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-[11px] z-30 flex h-[28px] w-[104px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.35)] ring-1 ring-zinc-800/80"
          >
            <div className="relative h-3 w-3 rounded-full bg-[#101623] ring-1 ring-zinc-700/80">
              <div className="absolute left-[3px] top-[3px] h-1 w-1 rounded-full bg-[#3b5bdb]/80" />
            </div>
          </div>

          {/* Content viewport */}
          <div className="h-full overflow-hidden no-scrollbar pt-8 overscroll-contain">
            {children}
          </div>

          {/* Subtle screen gloss: one soft diagonal sheen, kept faint
              enough that profile text stays crisp underneath. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(118deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.05)_26%,rgba(255,255,255,0)_46%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-[2.75rem] ring-1 ring-inset ring-black/10"
          />

          {/* Home indicator bar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-1/2 z-30 h-1 w-32 -translate-x-1/2 rounded-full bg-foreground/25"
          />
        </div>
      </div>
    </div>
  );
}
