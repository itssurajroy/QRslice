import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ShieldAlert,
  AlertTriangle,
  Eye,
  CheckCircle2,
  ExternalLink,
  Ban,
  RotateCcw,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { adminQuery } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import type { ProfileReportItem } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

const PAGE_SIZE = 20;

type Heuristic = {
  id: string;
  name: string;
  description: string;
  flaggedCount: number;
  flaggedProfiles: Array<{ id: string; username: string; reason: string }>;
};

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

function paginate<T>(items: T[], page: number): T[] {
  return items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

function clampPage(page: number, total: number): number {
  return Math.min(page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
}

export function ModerationView() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"reports" | "abusive" | "resolved">("reports");
  const [pendingPage, setPendingPage] = useState(1);
  const [abusivePage, setAbusivePage] = useState(1);
  const [resolvedPage, setResolvedPage] = useState(1);

  const [takedownDialog, setTakedownDialog] = useState<{
    open: boolean;
    report: ProfileReportItem | null;
    reason: string;
  }>({ open: false, report: null, reason: "" });

  const [dismissTarget, setDismissTarget] = useState<ProfileReportItem | null>(null);

  const [reviewBlocksDialog, setReviewBlocksDialog] = useState<{
    open: boolean;
    profile: any | null;
  }>({ open: false, profile: null });

  const run = async (payload: Parameters<typeof action>[0]["data"]): Promise<boolean> => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Moderation action applied");
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Failed to execute moderation action");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reports = useMemo(
    () => (data?.profileReports ?? []) as ProfileReportItem[],
    [data?.profileReports],
  );
  const query = search.trim().toLowerCase();
  const matchesReport = (r: ProfileReportItem) =>
    !query ||
    r.username.toLowerCase().includes(query) ||
    r.reason.toLowerCase().includes(query) ||
    r.reporterEmail.toLowerCase().includes(query) ||
    (r.details ?? "").toLowerCase().includes(query);

  const pendingReports = reports.filter((r) => r.status === "pending");
  const resolvedReports = reports.filter((r) => r.status !== "pending");
  const filteredPending = pendingReports.filter(matchesReport);
  const filteredResolved = resolvedReports.filter(matchesReport);

  const heuristics = (((data as any)?.heuristics ?? []) as Heuristic[]).filter(Boolean);
  const allAbusiveProfiles = heuristics.flatMap((h) =>
    (h.flaggedProfiles ?? []).map((p) => ({ ...p, heuristicName: h.name })),
  );
  const filteredAbusive = allAbusiveProfiles.filter(
    (p) =>
      !query ||
      p.username.toLowerCase().includes(query) ||
      p.reason.toLowerCase().includes(query) ||
      p.heuristicName.toLowerCase().includes(query),
  );

  useEffect(() => {
    setPendingPage(1);
    setAbusivePage(1);
    setResolvedPage(1);
  }, [search, activeTab]);

  useEffect(() => {
    setPendingPage((p) => clampPage(p, filteredPending.length));
    setAbusivePage((p) => clampPage(p, filteredAbusive.length));
    setResolvedPage((p) => clampPage(p, filteredResolved.length));
  }, [filteredPending.length, filteredAbusive.length, filteredResolved.length]);

  const handleOpenReviewBlocks = (username: string) => {
    const profile = data?.profiles.find(
      (p) => p.username.toLowerCase() === username.toLowerCase().replace(/^@/, ""),
    );
    if (!profile) {
      toast.error(`Profile @${username} not found in the loaded admin data.`);
      return;
    }
    setReviewBlocksDialog({ open: true, profile });
  };

  const handleConfirmTakedown = async () => {
    if (!takedownDialog.report) return;
    const ok = await run({
      action: "profile_report_action",
      reportId: takedownDialog.report.id,
      resolution: "takedown",
      reason: takedownDialog.reason.trim() || undefined,
    });
    if (ok) setTakedownDialog({ open: false, report: null, reason: "" });
  };

  const handleReinstate = (report: ProfileReportItem) =>
    run({ action: "profile_report_action", reportId: report.id, resolution: "reinstate" });

  const handleDismiss = (report: ProfileReportItem) =>
    run({ action: "profile_report_action", reportId: report.id, resolution: "dismiss" });

  const header = (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#EEEAFE] bg-white p-4 sm:p-6 text-[#17142B] shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldAlert className="h-6 w-6" />
          Moderation
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Review reported profiles and flagged handles.
        </p>
      </div>
      <Badge className="w-fit shrink-0 border-[#EEEAFE] bg-[#EEEAFE] px-2.5 py-1 text-xs tabular-nums text-[#4328D9] hover:bg-[#EEEAFE]">
        {isPending || isError
          ? "— Pending Reports"
          : `${pendingReports.length} Pending ${pendingReports.length === 1 ? "Report" : "Reports"}`}
      </Badge>
    </div>
  );

  if (isPending) {
    return (
      <div className="space-y-8" aria-busy="true">
        {header}
        <div className="rounded-2xl border border-violet-200/70 bg-card px-4 py-10 text-center sm:p-12 shadow-sm">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-[#5738F5]" />
          <h3 className="text-sm font-bold text-foreground">Loading reports</h3>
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
          <h3 className="text-sm font-bold text-rose-950">Could not load reports</h3>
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

  const reviewProfile = reviewBlocksDialog.profile;
  const reviewBlocks: any[] = Array.isArray(reviewProfile?.blocks) ? reviewProfile.blocks : [];

  return (
    <div className="space-y-8">
      {header}

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-3">
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Pending reports
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">
            {pendingReports.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Waiting for a moderator decision</p>
        </div>
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Flagged handles
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">
            {allAbusiveProfiles.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Profiles caught by handle checks</p>
        </div>
        <div className="rounded-2xl border border-[#EEEAFE] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Resolved reports
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#17142B]">
            {resolvedReports.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Already actioned by a moderator</p>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val: any) => setActiveTab(val)}
        className="w-full space-y-4"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <TabsList className="h-auto max-w-full justify-start overflow-x-auto bg-[#EEEAFE] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <TabsTrigger
              value="reports"
              className="min-h-11 shrink-0 gap-2 whitespace-nowrap text-sm font-semibold data-[state=active]:text-[#4328D9]"
            >
              <AlertTriangle className="h-4 w-4" />
              Reports ({pendingReports.length})
            </TabsTrigger>
            <TabsTrigger
              value="abusive"
              className="min-h-11 shrink-0 gap-2 whitespace-nowrap text-sm font-semibold data-[state=active]:text-[#4328D9]"
            >
              <ShieldAlert className="h-4 w-4" />
              Flagged handles ({allAbusiveProfiles.length})
            </TabsTrigger>
            <TabsTrigger
              value="resolved"
              className="min-h-11 shrink-0 gap-2 whitespace-nowrap text-sm font-semibold data-[state=active]:text-[#4328D9]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Resolved ({resolvedReports.length})
            </TabsTrigger>
          </TabsList>

          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5738F5]"
              aria-hidden
            />
            <Input
              aria-label="Search reports or handles"
              placeholder="Search reports or handles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl border-violet-200 pl-9 text-sm focus-visible:ring-[#5738F5]"
            />
          </div>
        </div>

        <TabsContent value="reports" className="space-y-4">
          {filteredPending.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-300 bg-white px-4 py-10 text-center sm:p-12">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-700" />
              <h4 className="text-sm font-bold text-foreground">
                {query ? "No pending reports match your search" : "No pending reports"}
              </h4>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                {query
                  ? `Nothing matches “${search.trim()}”. Clear the search to see all pending reports.`
                  : 'No pending user reports or unhandled community flags. Reports submitted via the public page "Report this page" footer link appear here.'}
              </p>
              {query && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSearch("")}
                  className="mt-4 rounded-xl border-violet-200 text-xs text-violet-800"
                >
                  Clear search
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile stacked cards (< md) */}
              <div className="space-y-3 md:hidden">
                {paginate(filteredPending, pendingPage).map((rep) => (
                  <article
                    key={rep.id}
                    className="qs-card space-y-3 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#17142B]">@{rep.username}</p>
                        {rep.details && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#4B4763]">
                            "{rep.details}"
                          </p>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className="shrink-0 border-rose-200 bg-rose-50 text-xs text-rose-700"
                      >
                        {rep.reason}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#4B4763]">
                      <span className="truncate">{rep.reporterEmail}</span>
                      <span className="shrink-0">
                        {new Date(rep.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-[#EEEAFE] bg-[#F4F1FF] text-[#17142B]">
                    <tr>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reported Profile
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reason
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reporter
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reported At
                      </th>
                      <th scope="col" className="p-3.5 text-right font-semibold">
                        Human Review Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginate(filteredPending, pendingPage).map((rep) => (
                      <tr key={rep.id} className="hover:bg-violet-50/60">
                        <td className="p-3.5">
                          <span className="font-bold text-foreground">@{rep.username}</span>
                          {rep.details && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                              "{rep.details}"
                            </p>
                          )}
                        </td>
                        <td className="p-3.5">
                          <Badge
                            variant="outline"
                            className="border-rose-200 bg-rose-50 text-xs text-rose-700"
                          >
                            {rep.reason}
                          </Badge>
                        </td>
                        <td className="p-3.5 text-muted-foreground">{rep.reporterEmail}</td>
                        <td className="whitespace-nowrap p-3.5 text-muted-foreground">
                          {new Date(rep.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}{" "}
                          •{" "}
                          {new Date(rep.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>
                        <td className="whitespace-nowrap p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => handleOpenReviewBlocks(rep.username)}
                              className="min-h-11 gap-1 text-xs text-violet-800 hover:bg-violet-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Review Blocks
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={busy}
                              onClick={() =>
                                setTakedownDialog({ open: true, report: rep, reason: rep.reason })
                              }
                              className="min-h-11 gap-1 text-xs font-semibold"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Takedown
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setDismissTarget(rep)}
                              className="min-h-11 rounded-xl border-violet-200 text-xs"
                            >
                              Dismiss
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={pendingPage}
                total={filteredPending.length}
                onPageChange={setPendingPage}
                label="Pending reports pages"
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="abusive" className="space-y-4">
          <div className="rounded-2xl border border-violet-200/70 bg-card p-4 sm:p-6 shadow-sm">
            <h3 className="mb-1 text-base font-bold text-foreground">
              Automated Safety &amp; Flagged handles
            </h3>
            <p className="mb-4 text-xs text-muted-foreground">
              Handles flagged by automated heuristics for review. No automated suspensions — every
              action requires human decision.
            </p>
            {heuristics.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {heuristics.map((h) => (
                  <Badge
                    key={h.id}
                    variant="outline"
                    title={h.description}
                    className="border-violet-200 bg-violet-50 text-xs text-violet-800"
                  >
                    {h.name}: {h.flaggedCount} flagged
                  </Badge>
                ))}
              </div>
            )}
            {filteredAbusive.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 py-8 text-center text-xs text-muted-foreground">
                {query
                  ? `No flagged handles match “${search.trim()}”.`
                  : "0 profiles flagged by safety heuristics. All handles clean."}
              </div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {paginate(filteredAbusive, abusivePage).map((p, index) => (
                    <div
                      key={`${p.id}-${p.username}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-foreground">@{p.username}</span>
                        <p className="truncate text-muted-foreground">
                          {p.heuristicName} — {p.reason}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleOpenReviewBlocks(p.username)}
                          className="min-h-11 gap-1 rounded-xl border-violet-200 text-xs text-violet-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-11 w-11 text-violet-700 hover:bg-violet-100"
                          aria-label={`Open @${p.username} live page`}
                          asChild
                        >
                          <a
                            href={`/${p.username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open @${p.username} live page`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Pagination
                    page={abusivePage}
                    total={filteredAbusive.length}
                    onPageChange={setAbusivePage}
                    label="Flagged handles pages"
                  />
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="resolved" className="space-y-4">
          {filteredResolved.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-300 bg-white px-4 py-8 text-center sm:p-8 text-xs text-muted-foreground">
              {query
                ? `No resolved reports match “${search.trim()}”.`
                : "No resolved reports in history yet."}
            </div>
          ) : (
            <>
              {/* Mobile stacked cards (< md) */}
              <div className="space-y-3 md:hidden">
                {paginate(filteredResolved, resolvedPage).map((rep) => (
                  <article
                    key={rep.id}
                    className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-extrabold text-[#17142B]">@{rep.username}</p>
                      <Badge
                        variant={rep.status === "resolved" ? "secondary" : "outline"}
                        className="shrink-0 text-xs capitalize"
                      >
                        {rep.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#4B4763]">
                      <span>{rep.reason}</span>
                      <span>
                        {new Date(rep.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-[#EEEAFE] bg-[#F4F1FF] text-[#17142B]">
                    <tr>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reported Profile
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reason
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Resolution Status
                      </th>
                      <th scope="col" className="p-3.5 font-semibold">
                        Reported At
                      </th>
                      <th scope="col" className="p-3.5 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginate(filteredResolved, resolvedPage).map((rep) => (
                      <tr key={rep.id} className="hover:bg-violet-50/60">
                        <td className="p-3.5 font-bold text-foreground">@{rep.username}</td>
                        <td className="p-3.5 text-muted-foreground">{rep.reason}</td>
                        <td className="p-3.5">
                          <Badge
                            variant={rep.status === "resolved" ? "secondary" : "outline"}
                            className="text-xs capitalize"
                          >
                            {rep.status}
                          </Badge>
                        </td>
                        <td className="p-3.5 text-muted-foreground">
                          {new Date(rep.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </td>
                        <td className="p-3.5 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => handleReinstate(rep)}
                            className="min-h-11 gap-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reinstate
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={resolvedPage}
                total={filteredResolved.length}
                onPageChange={setResolvedPage}
                label="Resolved reports pages"
              />
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Dismiss report confirmation */}
      <Dialog
        open={!!dismissTarget}
        onOpenChange={(open) => !open && !busy && setDismissTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 pr-8 text-lg font-bold">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#5738F5]" />
              Dismiss this report?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Dismiss the report against{" "}
            <strong className="text-foreground">@{dismissTarget?.username}</strong> without taking
            the profile down? The report moves to Resolved.
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setDismissTarget(null)}
              className="min-h-11 text-sm"
            >
              Cancel
            </Button>
            <Button
              disabled={busy || !dismissTarget}
              onClick={async () => {
                if (!dismissTarget) return;
                const ok = await handleDismiss(dismissTarget);
                if (ok) setDismissTarget(null);
              }}
              className="min-h-11 bg-[#5738F5] text-sm font-bold text-white hover:bg-[#4328D9]"
            >
              {busy ? "Dismissing..." : "Confirm Dismiss"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={takedownDialog.open}
        onOpenChange={(open) =>
          setTakedownDialog((prev) =>
            open ? { ...prev, open } : { open: false, report: null, reason: "" },
          )
        }
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-rose-700">
              <Ban className="h-5 w-5" />
              Confirm Content Takedown
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <p className="text-sm text-muted-foreground">
              You are taking down profile <strong>@{takedownDialog.report?.username}</strong>. The
              page will be set to inactive and hidden from public visitors. An entry will be logged
              in the system audit trail.
            </p>
            <div>
              <label
                htmlFor="moderation-takedown-reason"
                className="mb-1 block text-xs font-bold text-foreground"
              >
                Takedown Reason / Policy Reference:
              </label>
              <Textarea
                id="moderation-takedown-reason"
                rows={3}
                placeholder="Specify violation (e.g. verified spam or copyright violation)..."
                value={takedownDialog.reason}
                onChange={(e) => setTakedownDialog({ ...takedownDialog, reason: e.target.value })}
                className="rounded-xl border-violet-200 text-sm focus-visible:ring-[#5738F5]"
              />
              <p className="mt-1 text-right text-xs text-muted-foreground">
                {takedownDialog.reason.length} characters
              </p>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => setTakedownDialog({ open: false, report: null, reason: "" })}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                disabled={busy}
                onClick={handleConfirmTakedown}
                className="bg-rose-700 text-xs font-bold text-white hover:bg-rose-800"
              >
                {busy ? "Processing..." : "Confirm Takedown"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={reviewBlocksDialog.open}
        onOpenChange={(open) =>
          setReviewBlocksDialog({ open, profile: open ? reviewProfile : null })
        }
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-lg rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <Eye className="h-5 w-5 text-[#5738F5]" />
              Block-Level Review: @{reviewProfile?.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1 rounded-2xl border border-violet-100 bg-violet-50 p-3 text-xs">
              <p>
                <strong>Plan:</strong>{" "}
                <span className="capitalize">{reviewProfile?.plan || "Not in admin data"}</span>
              </p>
              <p>
                <strong>Public Status:</strong> {reviewProfile?.active ? "Active" : "Deactivated"}
              </p>
              <p>
                <strong>Bio:</strong> {reviewProfile?.bio || "No bio entered"}
              </p>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold text-foreground">
                Configured Page Blocks ({reviewBlocks.length}):
              </h4>
              {reviewBlocks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-violet-200 py-4 text-center text-xs text-muted-foreground">
                  No block list is included for this profile in the loaded admin data.
                </p>
              ) : (
                <ul className="space-y-2">
                  {reviewBlocks.slice(0, PAGE_SIZE).map((block: any, index: number) => (
                    <li
                      key={block?.id ?? index}
                      className="rounded-xl border border-violet-100 bg-card p-3 text-xs"
                    >
                      <span className="font-bold text-violet-950">
                        {block?.title || block?.label || block?.type || `Block ${index + 1}`}
                      </span>
                      {block?.url && (
                        <span
                          className="mt-0.5 block truncate text-muted-foreground"
                          title={String(block.url)}
                        >
                          {String(block.url)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {reviewBlocks.length > PAGE_SIZE && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Showing first {PAGE_SIZE} of {reviewBlocks.length} blocks.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReviewBlocksDialog({ open: false, profile: null })}
                className="rounded-xl border-violet-200 text-xs text-violet-800"
              >
                Close Review
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
