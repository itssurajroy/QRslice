import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  LifeBuoy,
  Send,
  MessageSquare,
  CheckCircle,
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { adminQuery } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import type { SupportMessageItem } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

const PAGE_SIZE = 20;
type StatusFilter = "all" | "open" | "answered" | "closed";

function Pagination({
  page,
  total,
  onPageChange,
  label,
}: {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
  label: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, page * PAGE_SIZE);
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200/70 bg-[#EEEAFE]/60 px-4 py-3 text-xs shadow-sm"
    >
      <span className="font-medium tabular-nums text-[#17142B]">
        Showing {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="min-h-11 gap-1 rounded-xl border-violet-200 bg-white px-3 text-xs font-semibold text-[#4328D9] shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Previous
        </Button>
        <span
          aria-live="polite"
          className="min-w-20 text-center font-semibold tabular-nums text-[#17142B]"
        >
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="min-h-11 gap-1 rounded-xl border-violet-200 bg-white px-3 text-xs font-semibold text-[#4328D9] shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}

export function SupportView() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [replyPage, setReplyPage] = useState(1);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const tickets = useMemo(
    () => (data?.supportMessages ?? []) as SupportMessageItem[],
    [data?.supportMessages],
  );

  // Always derive the open ticket from fresh query data so replies/status never go stale.
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null;

  const query = search.trim().toLowerCase();
  const filteredTickets = tickets.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (!query) return true;
    return (
      t.userEmail.toLowerCase().includes(query) ||
      t.subject.toLowerCase().includes(query) ||
      t.message.toLowerCase().includes(query)
    );
  });

  const counts: Record<StatusFilter, number> = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    answered: tickets.filter((t) => t.status === "answered").length,
    closed: tickets.filter((t) => t.status === "closed").length,
  };

  useEffect(() => setPage(1), [search, statusFilter]);
  useEffect(() => {
    setPage((p) => Math.min(p, Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE))));
  }, [filteredTickets.length]);
  useEffect(() => setReplyPage(1), [selectedTicketId]);

  const run = async (payload: Parameters<typeof action>[0]["data"]): Promise<boolean> => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Support update saved");
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Failed to update support ticket");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket) return;
    if (!replyText.trim()) {
      toast.error("Reply message cannot be empty.");
      return;
    }
    const ok = await run({
      action: "support_reply",
      messageId: selectedTicket.id,
      replyText: replyText.trim(),
    });
    if (ok) setReplyText("");
  };

  const handleStatusChange = async (status: "open" | "answered" | "closed") => {
    if (!selectedTicket || selectedTicket.status === status) return;
    await run({ action: "support_status", messageId: selectedTicket.id, status });
  };

  const header = (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#EEEAFE] bg-white p-4 sm:p-6 text-[#17142B] shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <LifeBuoy className="h-6 w-6" />
          Support
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Support tickets from users.
        </p>
      </div>
      <div
        className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#EEEAFE] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter tickets by status"
      >
        {(["all", "open", "answered", "closed"] as const).map((st) => (
          <Button
            key={st}
            size="sm"
            variant="ghost"
            aria-pressed={statusFilter === st}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs capitalize tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
              statusFilter === st
                ? "bg-[#5738F5] font-bold text-white hover:bg-[#4328D9]"
                : "font-semibold text-[#4328D9] hover:bg-white"
            }`}
            onClick={() => setStatusFilter(st)}
          >
            {st} ({isPending || isError ? "—" : counts[st]})
          </Button>
        ))}
      </div>
    </div>
  );

  if (isPending) {
    return (
      <div className="space-y-8" aria-busy="true">
        {header}
        <div className="rounded-2xl border border-violet-200/70 bg-card px-4 py-10 text-center sm:p-12 shadow-sm">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-[#5738F5]" />
          <h3 className="text-sm font-bold text-foreground">Loading tickets</h3>
          <p className="mt-1 text-xs text-muted-foreground"></p>
          <div className="mx-auto mt-6 max-w-2xl space-y-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-violet-100/80" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-8">
        {header}
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-10 text-center sm:p-12 shadow-sm"
        >
          <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-rose-700" />
          <h3 className="text-sm font-bold text-rose-950">Could not load tickets</h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-rose-800">
            {(error as Error | null)?.message || "The admin data request failed. Please retry."}
          </p>
          <Button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="mt-5 min-h-11 gap-2 rounded-xl bg-[#5738F5] text-sm font-bold text-white hover:bg-[#4328D9]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Retrying…" : "Retry"}
          </Button>
        </div>
      </div>
    );
  }

  const pageTickets = filteredTickets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const replies = selectedTicket?.replies ?? [];
  const pageReplies = replies.slice((replyPage - 1) * PAGE_SIZE, replyPage * PAGE_SIZE);

  return (
    <div className="space-y-8">
      {header}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            All tickets
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">{counts.all}</p>
          <p className="mt-1 text-xs text-muted-foreground">Submitted from Settings</p>
        </div>
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Open
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">{counts.open}</p>
          <p className="mt-1 text-xs text-muted-foreground">Waiting for a first reply</p>
        </div>
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Answered
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">{counts.answered}</p>
          <p className="mt-1 text-xs text-muted-foreground">Reply sent, not yet closed</p>
        </div>
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Closed
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">{counts.closed}</p>
          <p className="mt-1 text-xs text-muted-foreground">Resolved support tickets</p>
        </div>
      </div>

      <div className="relative w-full sm:max-w-sm">
        <Search
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5738F5]"
          aria-hidden
        />
        <Input
          aria-label="Search support tickets"
          placeholder="Search by user, subject or message"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11 rounded-xl border-violet-200 pl-9 text-sm focus-visible:ring-[#5738F5]"
        />
      </div>

      {filteredTickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-white px-4 py-10 text-center sm:p-12">
          <MessageSquare className="mx-auto mb-2 h-8 w-8 text-[#5738F5]" aria-hidden />
          <h4 className="text-base font-bold text-foreground">
            {query || statusFilter !== "all" ? "No tickets match" : "No tickets"}
          </h4>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            {query
              ? `No tickets match “${search.trim()}”${statusFilter !== "all" ? ` with status '${statusFilter}'` : ""}.`
              : statusFilter === "all"
                ? "Tickets submitted in Settings appear here."
                : `No tickets matching filter '${statusFilter}'.`}
          </p>
          {(query || statusFilter !== "all") && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="mt-4 rounded-xl border-violet-200 text-xs text-violet-800"
            >
              Clear search and filters
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-3 md:hidden">
            {pageTickets.map((t) => (
              <article
                key={t.id}
                className="qs-card space-y-3 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#4328D9]">{t.userEmail}</p>
                    <h3 className="mt-1 text-sm font-extrabold text-[#17142B]">{t.subject}</h3>
                  </div>
                  <Badge
                    variant="outline"
                    className={`shrink-0 text-xs capitalize ${
                      t.status === "open"
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : t.status === "answered"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-slate-300 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {t.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-[#4B4763]">
                  <span>
                    {t.replies.length} {t.replies.length === 1 ? "reply" : "replies"}
                  </span>
                  <span>
                    {new Date(t.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setSelectedTicketId(t.id);
                    setReplyText("");
                  }}
                  className="h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] text-xs font-bold text-white shadow-[2px_2px_0_#17142B] hover:bg-[#4328D9]"
                >
                  View Thread →
                </Button>
              </article>
            ))}
          </div>

          {/* Desktop dense table (>= md) */}
          <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-[#EEEAFE] bg-[#F4F1FF] text-[#17142B]">
                <tr>
                  <th scope="col" className="p-3.5 font-semibold">
                    User
                  </th>
                  <th scope="col" className="p-3.5 font-semibold">
                    Subject
                  </th>
                  <th scope="col" className="p-3.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="p-3.5 font-semibold">
                    Replies
                  </th>
                  <th scope="col" className="p-3.5 font-semibold">
                    Submitted
                  </th>
                  <th scope="col" className="p-3.5 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-violet-50/60">
                    <td className="p-3.5 font-bold text-foreground">{t.userEmail}</td>
                    <td className="max-w-md truncate p-3.5 text-foreground" title={t.subject}>
                      {t.subject}
                    </td>
                    <td className="p-3.5">
                      <Badge
                        variant="outline"
                        className={`text-xs capitalize ${
                          t.status === "open"
                            ? "border-amber-300 bg-amber-50 text-amber-800"
                            : t.status === "answered"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-slate-300 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {t.status}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {t.replies.length} {t.replies.length === 1 ? "reply" : "replies"}
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-muted-foreground">
                      {new Date(t.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedTicketId(t.id);
                          setReplyText("");
                        }}
                        className="min-h-11 rounded-xl border-violet-200 text-xs font-semibold text-violet-800 hover:bg-violet-100"
                      >
                        View Thread →
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            total={filteredTickets.length}
            onPageChange={setPage}
            label="Support ticket pages"
          />
        </>
      )}

      <Dialog
        open={!!selectedTicket}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTicketId(null);
            setReplyText("");
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-lg rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <div className="flex items-start justify-between gap-2 pr-8">
              <DialogTitle className="min-w-0 break-words text-base font-bold leading-snug text-foreground">
                {selectedTicket?.subject}
              </DialogTitle>
              <Badge
                variant="outline"
                className="border-violet-200 bg-violet-50 text-xs capitalize text-violet-800"
              >
                {selectedTicket?.status}
              </Badge>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1 rounded-2xl border border-violet-100 bg-violet-50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-semibold text-muted-foreground">
                <span className="min-w-0 break-all">{selectedTicket?.userEmail}</span>
                <span>
                  {selectedTicket &&
                    new Date(selectedTicket.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                </span>
              </div>
              <p className="whitespace-pre-wrap pt-1 leading-relaxed text-foreground">
                {selectedTicket?.message}
              </p>
            </div>

            {replies.length === 0 ? (
              <p className="rounded-xl border border-dashed border-violet-200 py-4 text-center text-xs text-muted-foreground">
                No replies yet. Your first response will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-foreground">
                  Conversation History ({replies.length}):
                </h4>
                {pageReplies.map((r) => (
                  <div
                    key={r.id}
                    className="space-y-1 rounded-2xl border border-violet-100 bg-card p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-muted-foreground">
                      <span className="font-bold text-violet-700">{r.sender}</span>
                      <span className="text-xs">
                        {new Date(r.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap pt-0.5 text-foreground">{r.message}</p>
                  </div>
                ))}
                <Pagination
                  page={replyPage}
                  total={replies.length}
                  onPageChange={setReplyPage}
                  label="Reply pages"
                />
              </div>
            )}

            <div className="space-y-2 border-t border-violet-100 pt-2">
              <label
                htmlFor="support-reply-textarea"
                className="block text-xs font-bold text-foreground"
              >
                Official Staff Response:
              </label>
              <Textarea
                id="support-reply-textarea"
                rows={3}
                placeholder="Write a reply"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="rounded-xl border-violet-200 text-sm focus-visible:ring-[#5738F5]"
              />
              <p className="text-right text-xs text-muted-foreground">
                {replyText.length} characters
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy || selectedTicket?.status === "closed"}
                    onClick={() => handleStatusChange("closed")}
                    className="min-h-11 text-xs text-muted-foreground hover:bg-violet-50 hover:text-foreground"
                  >
                    <CheckCircle className="mr-1 h-3.5 w-3.5" />
                    Close Ticket
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy || selectedTicket?.status === "open"}
                    onClick={() => handleStatusChange("open")}
                    className="min-h-11 text-xs text-muted-foreground hover:bg-violet-50 hover:text-foreground"
                  >
                    <Clock className="mr-1 h-3.5 w-3.5" />
                    Mark Open
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy || selectedTicket?.status === "answered"}
                    onClick={() => handleStatusChange("answered")}
                    className="min-h-11 text-xs text-muted-foreground hover:bg-violet-50 hover:text-foreground"
                  >
                    <MessageSquare className="mr-1 h-3.5 w-3.5" />
                    Mark Answered
                  </Button>
                </div>
                <Button
                  size="sm"
                  disabled={busy || !replyText.trim()}
                  onClick={handleSendReply}
                  className="h-11 gap-1 rounded-xl bg-[#5738F5] px-4 text-sm font-bold text-white hover:bg-[#4328D9]"
                >
                  <Send className="h-3 w-3" />
                  {busy ? "Sending..." : "Send Reply"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
