import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Megaphone,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Info,
  Eye,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { adminQuery } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import type { AnnouncementItem } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const PAGE_SIZE = 20;

type Audience = "all" | "free" | "pro" | "business";
type Severity = "info" | "warning" | "critical";

const AUDIENCE_LABELS: Record<Audience, string> = {
  all: "All Creators (Global)",
  free: "Free Tier Creators Only",
  pro: "Pro Creators Only",
  business: "Business Tier Creators Only",
};

const SEVERITY_STYLES: Record<Severity, { banner: string; icon: typeof Info; label: string }> = {
  info: {
    banner: "border-[#4328D9] bg-[#5738F5] text-white",
    icon: Info,
    label: "Info",
  },
  warning: {
    banner: "border-amber-700 bg-amber-700 text-white",
    icon: AlertTriangle,
    label: "Warning",
  },
  critical: {
    banner: "border-rose-700 bg-rose-700 text-white",
    icon: AlertTriangle,
    label: "Critical",
  },
};

function Pagination({
  page,
  total,
  onPageChange,
}: {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, page * PAGE_SIZE);
  return (
    <nav
      aria-label={"Announcement history pages"}
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200/70 bg-[#EEEAFE]/60 px-4 py-3 text-xs shadow-sm"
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

function AnnouncementPreview({
  title,
  message,
  audience,
  severity,
}: {
  title: string;
  message: string;
  audience: Audience;
  severity: Severity;
}) {
  const style = SEVERITY_STYLES[severity];
  const Icon = style.icon;
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
        <Eye className="h-3.5 w-3.5 text-[#5738F5]" />
        Live Preview
        <span className="font-medium text-muted-foreground">
          — exactly what {AUDIENCE_LABELS[audience].toLowerCase()} will see
        </span>
      </p>
      <div
        role="status"
        aria-label="Announcement preview"
        className={`flex items-start gap-3 rounded-2xl border p-4 shadow-sm ${style.banner}`}
      >
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="break-words text-sm font-bold">
            {title.trim() || "Your announcement headline"}
          </p>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-xs opacity-95">
            {message.trim() || "Your announcement message will appear here as you type."}
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide opacity-80">
            {style.label} · {AUDIENCE_LABELS[audience]}
          </p>
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsView() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [severity, setSeverity] = useState<Severity>("info");
  const [publishMode, setPublishMode] = useState<"now" | "schedule">("now");
  const [scheduledDate, setScheduledDate] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementItem | null>(null);

  const announcements = useMemo(
    () => (data?.announcements ?? []) as AnnouncementItem[],
    [data?.announcements],
  );

  useEffect(() => {
    setPage((p) => Math.min(p, Math.max(1, Math.ceil(announcements.length / PAGE_SIZE))));
  }, [announcements.length]);

  const run = async (payload: Parameters<typeof action>[0]["data"]): Promise<boolean> => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Announcement saved");
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Failed to process announcement");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const validate = (): boolean => {
    if (!title.trim()) {
      toast.error("Please enter a title.");
      return false;
    }
    if (!message.trim()) {
      toast.error("Please enter message content.");
      return false;
    }
    if (publishMode === "schedule") {
      if (!scheduledDate) {
        toast.error("Please select a scheduled date and time.");
        return false;
      }
      if (new Date(scheduledDate).getTime() <= Date.now()) {
        toast.error("Scheduled time must be in the future.");
        return false;
      }
    }
    return true;
  };

  // Step 1: validate and open the confirmation dialog. Nothing is sent yet.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) setConfirmOpen(true);
  };

  // Step 2: only the explicit confirmation actually creates the announcement.
  const handleConfirmCreate = async () => {
    if (!validate()) {
      setConfirmOpen(false);
      return;
    }
    const ok = await run({
      action: "announcement_create",
      title: title.trim(),
      message: message.trim(),
      audience,
      severity,
      publishNow: publishMode === "now",
      scheduledFor: publishMode === "schedule" ? scheduledDate : undefined,
    });
    if (ok) {
      setConfirmOpen(false);
      setTitle("");
      setMessage("");
      setAudience("all");
      setSeverity("info");
      setScheduledDate("");
      setPublishMode("now");
      setPage(1);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await run({ action: "announcement_delete", id: deleteTarget.id });
    if (ok) setDeleteTarget(null);
  };

  const pageAnnouncements = announcements.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EEEAFE] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6 text-[#17142B] shadow-sm">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Megaphone className="h-6 w-6" />
            Announcements
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Banners shown on user dashboards. Target by plan or schedule.
          </p>
        </div>
        <Badge className="w-fit shrink-0 border-[#EEEAFE] bg-[#EEEAFE] px-2.5 py-1 text-xs tabular-nums text-[#4328D9] hover:bg-[#EEEAFE]">
          {isPending || isError
            ? "— Announcements"
            : `${announcements.length} ${announcements.length === 1 ? "Announcement" : "Announcements"}`}
        </Badge>
      </div>

      <div className="rounded-2xl border border-violet-200/70 bg-card p-4 sm:p-6 shadow-sm">
        <h3 className="mb-1 text-base font-bold text-foreground">New announcement</h3>
        <p className="mb-6 text-xs text-muted-foreground">
          You will preview and confirm before publishing.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label
                htmlFor="announcement-title"
                className="mb-1 block text-xs font-bold text-foreground"
              >
                Headline
              </label>
              <Input
                id="announcement-title"
                placeholder="e.g. Scheduled Infrastructure Maintenance / New Block Types Available"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 rounded-xl border-violet-200 text-sm focus-visible:ring-[#5738F5]"
                required
              />
              <p className="mt-1 text-right text-xs text-muted-foreground" aria-live="polite">
                {title.length} characters
              </p>
            </div>
            <div>
              <label
                htmlFor="announcement-audience"
                className="mb-1 block text-xs font-bold text-foreground"
              >
                Target Audience:
              </label>
              <Select value={audience} onValueChange={(val: any) => setAudience(val)}>
                <SelectTrigger
                  id="announcement-audience"
                  className="h-11 w-full rounded-xl border-violet-200 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Creators (Global)</SelectItem>
                  <SelectItem value="free">Free Tier Creators Only</SelectItem>
                  <SelectItem value="pro">Pro Creators Only</SelectItem>
                  <SelectItem value="business">Business Tier Creators Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label
              htmlFor="announcement-message"
              className="mb-1 block text-xs font-bold text-foreground"
            >
              Banner Message Content:
            </label>
            <Textarea
              id="announcement-message"
              rows={3}
              placeholder="Detailed message displayed on the in-app announcement banner..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="rounded-xl border-violet-200 text-sm focus-visible:ring-[#5738F5]"
              required
            />
            <p className="mt-1 text-right text-xs text-muted-foreground" aria-live="polite">
              {message.length} characters
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
            <div>
              <label
                htmlFor="announcement-severity"
                className="mb-1 block text-xs font-bold text-foreground"
              >
                Severity Level:
              </label>
              <Select value={severity} onValueChange={(val: any) => setSeverity(val)}>
                <SelectTrigger
                  id="announcement-severity"
                  className="h-11 w-full rounded-xl border-violet-200 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info (Standard Violet Banner)</SelectItem>
                  <SelectItem value="warning">Warning (Amber Priority Notice)</SelectItem>
                  <SelectItem value="critical">Critical (High Attention Alert)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <span className="mb-1 block text-xs font-bold text-foreground">
                Publication Timing:
              </span>
              <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input
                    type="radio"
                    name="timing"
                    checked={publishMode === "now"}
                    onChange={() => setPublishMode("now")}
                    className="h-4 w-4 shrink-0 accent-[#5738F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
                  />
                  Publish Immediately
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input
                    type="radio"
                    name="timing"
                    checked={publishMode === "schedule"}
                    onChange={() => setPublishMode("schedule")}
                    className="h-4 w-4 shrink-0 accent-[#5738F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
                  />
                  Schedule for Later
                </label>
              </div>
            </div>
          </div>

          {publishMode === "schedule" && (
            <div className="max-w-xs pt-1">
              <label
                htmlFor="announcement-schedule-date"
                className="mb-1 block text-xs font-bold text-foreground"
              >
                Scheduled Release Date &amp; Time:
              </label>
              <Input
                id="announcement-schedule-date"
                type="datetime-local"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="h-11 rounded-xl border-violet-200 text-sm focus-visible:ring-[#5738F5]"
                required
              />
            </div>
          )}

          <AnnouncementPreview
            title={title}
            message={message}
            audience={audience}
            severity={severity}
          />

          <div className="flex pt-3 sm:justify-end">
            <Button
              type="submit"
              disabled={busy || !title.trim() || !message.trim()}
              className="min-h-11 w-full gap-2 rounded-xl bg-[#5738F5] px-5 text-sm font-bold text-white shadow-sm hover:bg-[#4328D9] sm:w-auto"
            >
              <Eye className="h-3.5 w-3.5" />
              {publishMode === "now"
                ? "Review & Publish Announcement"
                : "Review & Schedule Announcement"}
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-violet-200/70 bg-card p-4 sm:p-6 shadow-sm">
        <h3 className="mb-1 text-base font-bold text-foreground">History</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          All published broadcasts and upcoming scheduled announcements.
        </p>

        {isPending ? (
          <div className="py-10 text-center" aria-busy="true">
            <Loader2 className="mx-auto mb-3 h-9 w-9 animate-spin text-[#5738F5]" />
            <p className="text-xs font-semibold text-foreground">Loading announcement history…</p>
            <div className="mx-auto mt-5 max-w-2xl space-y-2" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-violet-100/80" />
              ))}
            </div>
          </div>
        ) : isError || !data ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 py-10 text-center"
          >
            <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-rose-700" />
            <p className="text-xs font-bold text-rose-950">Could not load announcement history</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-rose-800">
              {(error as Error | null)?.message || "The admin data request failed. Please retry."}
            </p>
            <Button
              type="button"
              size="sm"
              disabled={isFetching}
              onClick={() => refetch()}
              className="mt-4 min-h-11 gap-2 rounded-xl bg-[#5738F5] text-sm font-bold text-white hover:bg-[#4328D9]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              {isFetching ? "Retrying…" : "Retry"}
            </Button>
          </div>
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 py-8 text-center text-xs text-muted-foreground">
            No announcements broadcast or scheduled yet.
          </div>
        ) : (
          <>
            {/* Mobile stacked cards (< md) */}
            <div className="space-y-3 md:hidden">
              {pageAnnouncements.map((anc) => (
                <article
                  key={anc.id}
                  className="qs-card space-y-3 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#17142B]">{anc.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#4B4763]">{anc.message}</p>
                    </div>
                    <Badge
                      variant={anc.status === "published" ? "default" : "outline"}
                      className={`shrink-0 gap-1 text-xs capitalize ${
                        anc.status === "published"
                          ? "bg-emerald-700"
                          : "border-violet-300 text-violet-700"
                      }`}
                    >
                      {anc.status === "published" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {anc.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge
                      variant="outline"
                      className="border-violet-200 bg-violet-50 text-xs text-violet-800 capitalize"
                    >
                      {anc.audience === "all" ? "All Users" : `${anc.audience} Tier`}
                    </Badge>
                    <Badge
                      variant={
                        anc.severity === "critical"
                          ? "destructive"
                          : anc.severity === "warning"
                            ? "secondary"
                            : "outline"
                      }
                      className="text-xs capitalize"
                    >
                      {anc.severity}
                    </Badge>
                    <span className="text-muted-foreground">
                      {anc.status === "scheduled" && anc.scheduledFor
                        ? new Date(anc.scheduledFor).toLocaleString("en-IN")
                        : new Date(anc.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  <div className="border-t border-rose-100 pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setDeleteTarget(anc)}
                      className="h-11 w-full rounded-xl border-2 border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Delete announcement
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop dense table (>= md) */}
            <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="border-b border-[#EEEAFE] bg-[#F4F1FF] text-[#17142B]">
                  <tr>
                    <th scope="col" className="p-3 font-semibold">
                      Headline
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      Audience
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      Severity
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      Timing
                    </th>
                    <th scope="col" className="p-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pageAnnouncements.map((anc) => (
                    <tr key={anc.id} className="hover:bg-violet-50/60">
                      <td className="p-3">
                        <span className="font-bold text-foreground">{anc.title}</span>
                        <p
                          className="line-clamp-1 text-xs text-muted-foreground"
                          title={anc.message}
                        >
                          {anc.message}
                        </p>
                      </td>
                      <td className="p-3 capitalize">
                        <Badge
                          variant="outline"
                          className="border-violet-200 bg-violet-50 text-xs text-violet-800"
                        >
                          {anc.audience === "all" ? "All Users" : `${anc.audience} Tier`}
                        </Badge>
                      </td>
                      <td className="p-3 capitalize">
                        <Badge
                          variant={
                            anc.severity === "critical"
                              ? "destructive"
                              : anc.severity === "warning"
                                ? "secondary"
                                : "outline"
                          }
                          className="text-xs"
                        >
                          {anc.severity}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={anc.status === "published" ? "default" : "outline"}
                          className={`gap-1 text-xs capitalize ${
                            anc.status === "published"
                              ? "bg-emerald-700"
                              : "border-violet-300 text-violet-700"
                          }`}
                        >
                          {anc.status === "published" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {anc.status}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap p-3 text-muted-foreground">
                        {anc.status === "scheduled" && anc.scheduledFor
                          ? `Scheduled: ${new Date(anc.scheduledFor).toLocaleString("en-IN")}`
                          : `Published: ${new Date(anc.createdAt).toLocaleDateString("en-IN")}`}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setDeleteTarget(anc)}
                          className="h-11 w-11 text-rose-700 hover:bg-rose-50"
                          aria-label={`Delete announcement ${anc.title}`}
                          title="Delete announcement"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={announcements.length} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Confirmation before anything is sent */}
      <Dialog open={confirmOpen} onOpenChange={(open) => !busy && setConfirmOpen(open)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-violet-950">
              <Megaphone className="h-5 w-5 text-[#5738F5]" />
              {publishMode === "now"
                ? "Confirm Announcement Send"
                : "Confirm Announcement Schedule"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <AnnouncementPreview
              title={title}
              message={message}
              audience={audience}
              severity={severity}
            />
            <dl className="space-y-1 rounded-2xl border border-violet-100 bg-violet-50 p-3 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-violet-950">Audience</dt>
                <dd>{AUDIENCE_LABELS[audience]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-violet-950">Severity</dt>
                <dd className="capitalize">{severity}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-violet-950">Timing</dt>
                <dd>
                  {publishMode === "now"
                    ? "Publish immediately"
                    : scheduledDate
                      ? new Date(scheduledDate).toLocaleString("en-IN")
                      : "Not set"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-violet-950">Length</dt>
                <dd>
                  Title {title.trim().length} · Message {message.trim().length} characters
                </dd>
              </div>
            </dl>
            <p className="text-sm text-muted-foreground">
              {publishMode === "now"
                ? "This banner goes live for the selected audience as soon as you confirm."
                : "This banner will go live for the selected audience at the scheduled time."}
            </p>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirmOpen(false)}
                className="text-xs"
              >
                Go Back &amp; Edit
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={handleConfirmCreate}
                className="min-h-11 gap-2 bg-[#5738F5] text-sm font-bold text-white hover:bg-[#4328D9]"
              >
                <Send className="h-3.5 w-3.5" />
                {busy
                  ? "Saving..."
                  : publishMode === "now"
                    ? "Confirm & Publish Now"
                    : "Confirm & Schedule"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && !busy && setDeleteTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl border-violet-200">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-rose-700">
              <Trash2 className="h-5 w-5" />
              Delete Announcement?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <p className="text-sm text-muted-foreground">
              Delete <strong>“{deleteTarget?.title}”</strong>? It will be removed from the
              announcement history and will no longer be shown to creators.
            </p>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={handleConfirmDelete}
                className="min-h-11 bg-rose-700 text-sm font-bold text-white hover:bg-rose-800"
              >
                {busy ? "Deleting..." : "Confirm Delete"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
