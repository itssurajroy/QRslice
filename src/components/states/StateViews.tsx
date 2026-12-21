import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CircleAlert,
  Home,
  LifeBuoy,
  QrCode,
  RotateCcw,
  Search,
  SearchX,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shared state surfaces for QRslice: 404, error, empty and pending.
 *
 * One visual language everywhere a visitor can land when something is
 * missing, broken, empty or still loading: pale violet ground, white
 * card, ink text, one primary action. The QR motif is drawn in code
 * (finder squares + modules) so no image weight ships with an error
 * page, and the popular-tools list is a small local constant on
 * purpose: importing the full tools catalog here would pull it into
 * the root bundle for every page on the site.
 */

export interface PopularTool {
  name: string;
  href: string;
  blurb: string;
  keywords: string;
}

export const POPULAR_TOOLS: PopularTool[] = [
  {
    name: "QR Code Generator",
    href: "/tools/qr-generator",
    blurb: "Turn any link into a QR code",
    keywords: "qr code generator link url create",
  },
  {
    name: "Google Review QR",
    href: "/tools/google-review-qr-generator",
    blurb: "Send customers straight to your reviews",
    keywords: "google review rating shop business",
  },
  {
    name: "Menu QR",
    href: "/tools/menu-qr-generator",
    blurb: "A scannable menu for your table",
    keywords: "menu restaurant cafe food hotel",
  },
  {
    name: "WiFi QR",
    href: "/tools/wifi-qr-generator",
    blurb: "Guests join your WiFi with one scan",
    keywords: "wifi password network guest",
  },
  {
    name: "WhatsApp QR",
    href: "/tools/whatsapp-qr-generator",
    blurb: "Start a chat without saving a number",
    keywords: "whatsapp chat message number",
  },
  {
    name: "UPI QR",
    href: "/tools/upi-qr-generator",
    blurb: "Accept UPI payments with a printed code",
    keywords: "upi payment pay gpay phonepe paytm",
  },
  {
    name: "Instagram QR",
    href: "/tools/instagram-qr-generator",
    blurb: "Grow followers from print and packaging",
    keywords: "instagram profile social followers",
  },
  {
    name: "QR Code Scanner",
    href: "/tools/qr-code-scanner",
    blurb: "Scan and check any QR code safely",
    keywords: "scanner scan check safety read",
  },
];

/**
 * Code-built QR motif. Three finder squares stay intact (a QR code
 * that cannot be read is the point here), the data modules are a
 * fixed pattern, and one corner module is violet to tie it to the
 * brand. Decorative only: always aria-hidden.
 */
export function QrMotif({ className = "h-28 w-28" }: { className?: string }) {
  const modules: Array<[number, number]> = [
    [9, 1],
    [11, 1],
    [13, 2],
    [10, 3],
    [12, 4],
    [14, 4],
    [1, 9],
    [3, 10],
    [2, 12],
    [4, 13],
    [1, 14],
    [9, 9],
    [11, 10],
    [13, 9],
    [10, 12],
    [12, 12],
    [14, 13],
    [9, 14],
    [7, 7],
    [7, 11],
    [11, 7],
  ];
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1.6" fill="#17142B" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="1.1" fill="#FFFFFF" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.8" fill="#5738F5" />
    </g>
  );
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="16" height="16" rx="2.4" fill="#FFFFFF" />
      {finder(0.6, 0.6)}
      {finder(8.4, 0.6)}
      {finder(0.6, 8.4)}
      {modules.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" rx="0.25" fill="#17142B" />
      ))}
      <rect x="13" y="13" width="2" height="2" rx="0.5" fill="#D946EF" />
    </svg>
  );
}

function StateShell({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className="flex min-h-dvh flex-col bg-[#F4F1FF] px-4 py-8 text-[#17142B] [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif] sm:py-12"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <Link
            to="/tools"
            className="inline-flex min-h-11 items-center rounded-full border border-[#DDD3FF] bg-white px-4 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
          >
            All tools
          </Link>
        </div>
        <div className="flex flex-1 items-center py-8">
          <div className="w-full rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)] sm:p-10">
            {children}
          </div>
        </div>
        <p className="text-center text-xs font-semibold text-[#6B6584]">
          QRslice — one link for everything you are.
        </p>
      </div>
    </main>
  );
}

function ToolSearch() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return POPULAR_TOOLS;
    return POPULAR_TOOLS.filter((tool) =>
      `${tool.name} ${tool.blurb} ${tool.keywords}`.toLowerCase().includes(needle),
    );
  }, [query]);

  return (
    <section aria-labelledby="state-popular-tools" className="mt-8 text-left">
      <h2 id="state-popular-tools" className="text-sm font-extrabold tracking-tight text-[#17142B]">
        Popular free tools
      </h2>
      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tools — try “menu” or “WiFi”"
          aria-label="Search popular tools"
          className="min-h-12 w-full rounded-2xl border border-[#DDD3FF] bg-[#F7F5FF] py-3 pl-11 pr-4 text-sm font-semibold text-[#17142B] outline-none transition placeholder:text-[#6B6584] focus:border-[#5738F5] focus:bg-white focus:ring-4 focus:ring-[#5738F5]/25 motion-reduce:transition-none"
        />
      </div>
      {results.length === 0 ? (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-dashed border-[#C9BFFB] bg-[#F7F5FF] px-5 py-6 text-center"
        >
          <SearchX className="mx-auto h-7 w-7 text-[#5738F5]" aria-hidden="true" />
          <p className="mt-2 text-sm font-bold text-[#17142B]">
            No popular tool matches “{query.trim()}”
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#4B4566]">
            The full directory has many more. Try a shorter word, or browse everything.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-4 min-h-11 rounded-full px-5 font-extrabold text-[#4328D9]"
          >
            <Link to="/tools">Browse all tools</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {results.map((tool) => (
            <li key={tool.href}>
              <Link
                to={tool.href}
                className="group flex min-h-11 items-center gap-3 rounded-2xl border border-[#E4DEFF] bg-white px-4 py-3 outline-none transition hover:border-[#5738F5] hover:bg-[#F7F5FF] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9] transition group-hover:bg-[#5738F5] group-hover:text-white motion-reduce:transition-none">
                  <QrCode className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold text-[#17142B]">
                    {tool.name}
                  </span>
                  <span className="block truncate text-xs font-medium text-[#4B4566]">
                    {tool.blurb}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#4328D9] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type NotFoundVariant = "route" | "profile" | "hosted";

const NOT_FOUND_COPY: Record<
  NotFoundVariant,
  { eyebrow: string; title: string; body: string; primaryLabel: string; primaryHref: string }
> = {
  route: {
    eyebrow: "404 — page not found",
    title: "This page isn't here.",
    body: "The link may be mistyped, or the page has moved. Check the address, or start from something useful below.",
    primaryLabel: "Go home",
    primaryHref: "/",
  },
  profile: {
    eyebrow: "404 — page not found",
    title: "This page doesn't exist yet.",
    body: "The link might be mistyped — or the name is still free. If it is yours, claim it before someone else does.",
    primaryLabel: "Create your own page",
    primaryHref: "/sign-up",
  },
  hosted: {
    eyebrow: "404 — page not found",
    title: "This page isn't live.",
    body: "It may have been unpublished or the link may be mistyped. The creator's main page is the best place to check.",
    primaryLabel: "Go home",
    primaryHref: "/",
  },
};

export function NotFoundView({ variant = "route" }: { variant?: NotFoundVariant }) {
  const copy = NOT_FOUND_COPY[variant];
  return (
    <StateShell labelledBy="state-not-found-title">
      <div className="text-center">
        <div className="mx-auto w-fit rounded-3xl border border-[#E4DEFF] bg-[#F7F5FF] p-3">
          <QrMotif className="h-24 w-24 sm:h-28 sm:w-28" />
        </div>
        <p className="mt-5 inline-flex rounded-full bg-[#EEEAFE] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#4328D9]">
          {copy.eyebrow}
        </p>
        <h1
          id="state-not-found-title"
          className="mt-3 text-balance text-3xl font-black tracking-tight text-[#17142B] sm:text-4xl"
        >
          {copy.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#4B4566] sm:text-base">
          {copy.body}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button asChild size="lg" className="min-h-12 rounded-full px-6 font-extrabold">
            <Link to={copy.primaryHref}>
              <Home className="h-4 w-4" aria-hidden="true" />
              {copy.primaryLabel}
            </Link>
          </Button>
          {variant !== "route" && (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="min-h-12 rounded-full px-6 font-extrabold text-[#4328D9]"
            >
              <Link to="/">Go home</Link>
            </Button>
          )}
        </div>
      </div>
      <ToolSearch />
    </StateShell>
  );
}

/**
 * Error surface for route errorComponent slots and plain render use.
 * Raw error text is never shown: it can carry internals and it never
 * helps the visitor. Retry uses the router reset when available and
 * falls back to a reload; report goes to the contact page.
 */
export function ErrorView(props: Partial<ErrorComponentProps> = {}) {
  const router = useRouter();
  const retry = () => {
    if (props.reset) {
      void router.invalidate();
      props.reset();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  };
  return (
    <StateShell labelledBy="state-error-title">
      <div className="text-center" role="alert">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#EEEAFE] text-[#5738F5] ring-8 ring-[#EEEAFE]/50">
          <CircleAlert className="h-8 w-8" aria-hidden="true" />
        </div>
        <p className="mt-5 inline-flex rounded-full bg-[#EEEAFE] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#4328D9]">
          Something went wrong
        </p>
        <h1
          id="state-error-title"
          className="mt-3 text-balance text-3xl font-black tracking-tight text-[#17142B] sm:text-4xl"
        >
          This page didn't load.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#4B4566] sm:text-base">
          That is on us, not you. Try again in a moment — if it keeps happening, tell us and we will
          look into it.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            size="lg"
            onClick={retry}
            className="min-h-12 rounded-full px-6 font-extrabold"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="min-h-12 rounded-full px-6 font-extrabold text-[#4328D9]"
          >
            <Link to="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              Go home
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="ghost"
            className="min-h-12 rounded-full px-6 font-extrabold text-[#4328D9]"
          >
            <Link to="/contact">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              Report this
            </Link>
          </Button>
        </div>
      </div>
      <ToolSearch />
    </StateShell>
  );
}

/**
 * Inline empty state for cards and lists (dashboard, hosted pages,
 * tools). Dashed violet border signals "nothing here yet" without
 * looking broken; the action is optional and always 44px tall.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`rounded-2xl border border-dashed border-[#C9BFFB] bg-[#F7F5FF] px-5 py-8 text-center ${className}`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#5738F5]">
        {icon ?? <QrCode className="h-6 w-6" aria-hidden="true" />}
      </div>
      <p className="mt-3 text-base font-extrabold tracking-tight text-[#17142B]">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#4B4566]">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Generic page pending skeleton: header strip, title, card grid. */
export function PagePending({ label = "Loading your page" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="min-h-dvh bg-[#F4F1FF]">
      <span className="sr-only">{label}</span>
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-[#E4DEFF] bg-white/85 px-4 backdrop-blur-md sm:px-8">
        <Skeleton className="h-7 w-28 rounded-lg" />
        <div className="flex items-center gap-3">
          <Skeleton className="hidden h-9 w-24 rounded-full sm:block" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-8">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64 max-w-full rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <div className="space-y-3 rounded-3xl border border-[#E4DEFF] bg-white p-5 sm:p-6">
          <Skeleton className="h-6 w-44 rounded-md" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </main>
    </div>
  );
}

/** Tools directory pending skeleton: search bar, chips, tool cards. */
export function ToolsPending() {
  return (
    <div role="status" aria-label="Loading tools" className="min-h-dvh bg-[#F4F1FF]">
      <span className="sr-only">Loading tools</span>
      <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-8">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto h-9 w-72 max-w-full rounded-xl" />
          <Skeleton className="mx-auto h-4 w-96 max-w-full rounded-md" />
        </div>
        <Skeleton className="mx-auto h-12 w-full max-w-xl rounded-full" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-28 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-52 rounded-2xl" />
          ))}
        </div>
      </main>
    </div>
  );
}

/** Printed-QR landing pending skeleton, matching the /q/$code card. */
export function QrCodePending() {
  return (
    <div
      role="status"
      aria-label="Loading this QR code"
      className="flex min-h-dvh flex-col bg-[#F4F1FF]"
    >
      <span className="sr-only">Loading this QR code</span>
      <header className="border-b border-[#E4DEFF] bg-white/85">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center p-4 sm:p-6">
        <div className="w-full max-w-xl space-y-5 rounded-3xl border border-[#E4DEFF] bg-white p-6 sm:p-10">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="mx-auto h-20 w-20 rounded-3xl" />
          <Skeleton className="mx-auto h-8 w-64 max-w-full rounded-xl" />
          <Skeleton className="mx-auto h-4 w-80 max-w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      </main>
    </div>
  );
}
