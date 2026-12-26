import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareQuote } from "lucide-react";
import { listTestimonialsAdminFn } from "@/lib/social.functions";
import { TestimonialApprovalButton } from "./TestimonialApprovalButton";

/**
 * Admin AAL2 moderation panel for reviewing creator testimonials.
 * Public pages only ever display rows where approved = true.
 */
export function TestimonialsModerationCard() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: () => listTestimonialsAdminFn(),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const rows = query.data ?? [];

  return (
    <section className="mt-8 rounded-2xl border-2 border-[#DDD3FF] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DEFF] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
            <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#17142B]">Testimonials</h2>
            <p className="text-xs text-[#4B4763]">
              Only approved testimonials appear on public pages.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#EEEAFE] px-2.5 py-0.5 text-xs font-bold text-[#4328D9]">
          {rows.length} total
        </span>
      </div>

      {query.isLoading && (
        <p className="py-6 text-center text-sm text-[#4B4763]">Loading testimonials…</p>
      )}
      {query.isError && (
        <p role="alert" className="py-6 text-center text-sm font-medium text-rose-600">
          {query.error instanceof Error ? query.error.message : "Could not load testimonials."}
        </p>
      )}
      {!query.isLoading && !query.isError && rows.length === 0 && (
        <p className="py-6 text-center text-sm text-[#4B4763]">No testimonials submitted yet.</p>
      )}
      {rows.length > 0 && (
        <ul className="divide-y divide-[#E4DEFF]">
          {rows.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#17142B]">{item.author_name}</span>
                  {item.role && <span className="text-xs text-[#4B4763]">{item.role}</span>}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      item.approved
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.approved ? "Approved" : "Pending"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#4B4763]">&ldquo;{item.quote}&rdquo;</p>
              </div>
              <div className="shrink-0">
                <TestimonialApprovalButton
                  id={item.id}
                  approved={item.approved}
                  onUpdated={() => {
                    void qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
