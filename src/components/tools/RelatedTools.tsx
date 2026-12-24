import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { getRelatedTools, type ToolItem } from "@/lib/tools-catalog";

/**
 * Kept for existing callers. Tool structured data is emitted once by
 * buildToolHead in the route head (SoftwareApplication + breadcrumb);
 * rendering it here too duplicated the same schema in the body.
 */
export function ToolJsonLd(_props: { toolId: string }) {
  return null;
}

/**
 * One tool card for the directory, popular row and related-tools grids.
 * Hover and keyboard focus get the same treatment: a small lift, violet
 * border, filled icon tile, sliding arrow and a deeper shadow. All
 * movement is disabled under prefers-reduced-motion.
 */
export function ToolCard({ tool }: { tool: ToolItem }) {
  const Icon = tool.icon;
  return (
    <Link
      to={tool.href}
      draggable={false}
      className="group flex h-full min-h-[228px] flex-col rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] outline-none select-none [touch-action:pan-y] transition-all duration-150 ease-out hover:-translate-y-1 hover:border-[#17142B] hover:shadow-[4px_4px_0_#5738F5] focus-visible:-translate-y-1 focus-visible:border-[#17142B] focus-visible:shadow-[4px_4px_0_#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#17142B]/10 bg-[#EEEAFE] text-[#4328D9] transition-all duration-150 group-hover:border-[#17142B] group-hover:bg-[#5738F5] group-hover:text-white group-focus-visible:border-[#17142B] group-focus-visible:bg-[#5738F5] group-focus-visible:text-white motion-reduce:transition-none">
          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </div>
        <span className="min-w-0 max-w-[60%] truncate text-right text-[11px] font-extrabold uppercase leading-snug tracking-wider text-[#6B6584]">
          {tool.categoryLabel}
        </span>
      </div>
      <h3 className="mt-4 line-clamp-2 text-base font-extrabold leading-snug tracking-tight text-[#17142B] transition-colors duration-200 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9] motion-reduce:transition-none">
        {tool.name}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed text-[#4B4566]">
        {tool.tagline}
      </p>
      <div className="mt-auto pt-4">
        <p className="border-t border-[#E4DEFF] pt-3 text-xs font-bold text-[#6B6584]">
          {tool.outputLabel}
        </p>
        <span className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#4328D9]">
          {tool.ctaLabel || "Open tool"}
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0"
            strokeWidth={2}
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}

export function RelatedTools({
  currentToolId,
  limit = 4,
  className = "",
}: {
  currentToolId: string;
  limit?: number;
  className?: string;
}) {
  const related = getRelatedTools(currentToolId, limit);
  if (!related || related.length === 0) return null;

  return (
    <section
      className={`qs-card mt-12 rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] sm:p-6 lg:p-8 [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B]">
          Related tools
        </h2>
        <Link
          to="/tools"
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#DDD3FF] bg-white px-4 py-2 text-sm font-extrabold text-[#4328D9] outline-none transition-colors duration-200 hover:border-[#17142B] hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
        >
          View all tools
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0"
            strokeWidth={2}
            aria-hidden="true"
          />
        </Link>
      </div>

      <div className="mt-5 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {related.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      {/* Internal links to guides, templates, and pricing */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t-2 border-[#EEEAFE] pt-5">
        <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-[#4B4763]">
          More on QRslice:
        </span>
        {[
          { label: "Read QR guides", to: "/blog" },
          { label: "Browse templates", to: "/templates" },
          { label: "Free vs Pro pricing", to: "/pricing" },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-4 text-xs font-extrabold text-[#4328D9] transition hover:border-[#17142B] hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
          >
            {item.label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
