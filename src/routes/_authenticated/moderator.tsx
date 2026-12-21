import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ShieldAlert,
  AlertTriangle,
  Globe,
  Clock,
  Search,
  ExternalLink,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Eye,
  Ban,
  RotateCcw,
  Tag,
  Layers,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { checkAccess } from "@/lib/admin";
import { getModeratorData, moderatorAction } from "@/lib/admin.functions";
import { Logo } from "@/components/Logo";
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
import { Skeleton } from "@/components/ui/skeleton";
import { panelHead } from "@/lib/metadata";

function ModeratorPending() {
  return (
    <div
      role="status"
      aria-label="Loading moderation"
      className="mx-auto min-h-screen w-full max-w-[1400px] space-y-6 bg-pale/50 px-4 py-6 sm:px-6 lg:px-10"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-40 rounded-xl sm:w-64" />
        <Skeleton className="hidden h-10 w-32 rounded-xl sm:block" />
      </div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

const PAGE_SIZE = 20;

// Clamp the requested page so a shrinking filtered list never shows a blank page.
function paginate<T>(items: T[], page: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    pageItems: items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    totalPages,
    safePage,
  };
}

function PaginationControls({
  page,
  totalPages,
  total,
  label,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  label: string;
  onPageChange: (page: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(total, page * PAGE_SIZE);
  return (
    <nav
      aria-label={`${label} pages`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200/70 bg-[#EEEAFE]/60 px-4 py-3 text-xs shadow-sm"
    >
      <span className="font-medium tabular-nums text-[#17142B]">
        Showing {start}–{end} of {total} {label}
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

function QueryErrorState({
  title,
  error,
  isFetching,
  onRetry,
}: {
  title: string;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
}) {
  const message = error instanceof Error ? error.message : "Unknown error";
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-8 text-center sm:p-8"
    >
      <AlertTriangle className="mx-auto h-8 w-8 text-rose-700 mb-2" />
      <p className="text-sm font-bold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
        The data could not be loaded. Check your connection and try again.
      </p>
      <p className="mx-auto mt-2 max-w-md break-words font-mono text-xs text-rose-700">{message}</p>
      <Button
        type="button"
        size="sm"
        disabled={isFetching}
        onClick={onRetry}
        className="mt-4 min-h-11 rounded-lg bg-violet-ink px-4 text-xs font-bold text-white hover:bg-violet-ink/90 disabled:opacity-50"
      >
        <RotateCcw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`} />
        {isFetching ? "Retrying..." : "Retry"}
      </Button>
    </div>
  );
}

function EmptyState({
  title,
  description,
  onClearSearch,
}: {
  title: string;
  description: string;
  onClearSearch?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-violet-border/70 bg-card px-4 py-10 text-center sm:p-12">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-pale text-violet-primary">
        <Search className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {onClearSearch && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onClearSearch}
          className="mt-4 min-h-11 rounded-lg text-xs font-bold"
        >
          Clear search
        </Button>
      )}
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground"
    >
      <Loader2 className="h-4 w-4 animate-spin text-violet-primary" />
      {label}
    </div>
  );
}

function ModeratorRouteError({ error }: { error: unknown }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-pale/50 p-4 sm:p-6">
      <div className="w-full max-w-md">
        <QueryErrorState
          title="Could not load moderation"
          error={error}
          isFetching={false}
          onRetry={() => window.location.reload()}
        />
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/moderator")({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      return { access: null };
    }
    const access = await checkAccess();
    return { access };
  },
  head: () => panelHead("Moderator", "Review reports and flagged profiles."),
  component: ModeratorGate,
  pendingComponent: ModeratorPending,
  errorComponent: ModeratorRouteError,
});

function ModeratorGate() {
  const { user, access } = Route.useRouteContext();
  const navigate = useNavigate();
  const canModerate = Boolean(
    user && access && !access.suspended && (access.admin || access.moderator),
  );

  useEffect(() => {
    if (user && !canModerate) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [user, canModerate, navigate]);

  if (!canModerate) {
    return <ModeratorPending />;
  }

  return <ModeratorDashboard />;
}

function ModeratorDashboard() {
  const fetchModData = useServerFn(getModeratorData);
  const runModAction = useServerFn(moderatorAction);

  const [activeTab, setActiveTab] = useState<"reports" | "profiles" | "heuristics" | "audit">(
    "reports",
  );
  const [search, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<"all" | "pending" | "resolved" | "dismissed">(
    "pending",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportsPage, setReportsPage] = useState(1);
  const [profilesPage, setProfilesPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [dismissTarget, setDismissTarget] = useState<{
    id: string;
    username: string;
  } | null>(null);
  const [toggleConfirm, setToggleConfirm] = useState<{
    kind: "profile";
    id: string;
    label: string;
    currentActive?: boolean;
  } | null>(null);

  // Modals state
  const [takedownModal, setTakedownModal] = useState<{
    open: boolean;
    reportId?: string;
    profileId?: string;
    username?: string;
    reason: string;
  }>({ open: false, reason: "" });

  const [noteModal, setNoteModal] = useState<{
    open: boolean;
    userId?: string;
    username?: string;
    note: string;
    flag: "standard" | "vip" | "suspicious" | "partner";
  }>({ open: false, note: "", flag: "standard" });

  // retry: false so a failed request surfaces the error state immediately
  // instead of leaving counts at 0 and the reports feed stuck on loading.
  const { data, isPending, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["moderator", "data"],
    queryFn: async () => {
      return await fetchModData();
    },
    retry: false,
  });
  // Full error state only when there is nothing to show; a failed refetch
  // keeps the last good data visible behind a banner instead.
  const showError = isError && !data;
  const showStaleError = isError && Boolean(data);
  const countsUnavailable = isPending || showError;

  // Keep the tab title in step with the active moderator section.
  useEffect(() => {
    const labels = {
      reports: "Reports",
      profiles: "Profiles",
      heuristics: "Heuristics",
      audit: "Audit Log",
    } as const;
    document.title = `${labels[activeTab]} · QRslice Moderator`;
  }, [activeTab]);

  const resetPages = () => {
    setReportsPage(1);
    setProfilesPage(1);
  };
  const handleClearSearch = () => {
    setSearch("");
    resetPages();
  };

  const reports = useMemo(() => data?.reports ?? [], [data?.reports]);
  const profiles = useMemo(() => data?.profiles ?? [], [data?.profiles]);
  const heuristics = data?.heuristics ?? [];
  const auditLogs = data?.auditLogs ?? [];
  const userNotes = data?.userNotes ?? {};
  const modEmail = data?.moderatorEmail ?? (isPending ? "Loading..." : "Unavailable");

  // KPIs
  const pendingReportsCount = reports.filter((r) => r.status === "pending").length;
  const activeProfilesCount = profiles.filter((p) => p.active).length;
  const flaggedThreatsCount = heuristics.reduce((acc, h) => acc + h.flaggedCount, 0);

  // Filtered Reports
  const filteredReports = useMemo(() => {
    return reports
      .filter((r) => {
        if (reportFilter !== "all" && r.status !== reportFilter) return false;
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          r.username.toLowerCase().includes(q) ||
          r.reason.toLowerCase().includes(q) ||
          r.reporterEmail.toLowerCase().includes(q) ||
          (r.details && r.details.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [reports, reportFilter, search]);

  // Filtered Profiles
  const filteredProfiles = useMemo(() => {
    if (!search) return profiles;
    const q = search.toLowerCase();
    return profiles.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        (p.display_name && p.display_name.toLowerCase().includes(q)) ||
        (p.bio && p.bio.toLowerCase().includes(q)),
    );
  }, [profiles, search]);

  const pagedReports = paginate(filteredReports, reportsPage);
  const pagedProfiles = paginate(filteredProfiles, profilesPage);
  const pagedAuditLogs = paginate(auditLogs, auditPage);

  // Actions
  const handleResolveReport = async (reportId: string, resolution: "resolved" | "dismissed") => {
    try {
      setIsSubmitting(true);
      await runModAction({
        data: {
          action: "report_action",
          reportId,
          resolution,
          note: `Moderator resolved directly from reports desk.`,
        },
      });
      toast.success(`Report marked as ${resolution}.`);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleProfile = async (profileId: string, currentActive: boolean) => {
    try {
      setIsSubmitting(true);
      await runModAction({
        data: {
          action: "toggle_profile_active",
          profileId,
          active: !currentActive,
          reason: !currentActive
            ? "Reactivated by staff moderator"
            : "Deactivated by staff moderator",
        },
      });
      toast.success(currentActive ? "Profile deactivated." : "Profile reactivated.");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Action failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmTakedown = async () => {
    if (!takedownModal.profileId || !takedownModal.reportId) return;
    try {
      setIsSubmitting(true);
      await runModAction({
        data: {
          action: "takedown_and_resolve",
          reportId: takedownModal.reportId,
          profileId: takedownModal.profileId,
          reason: takedownModal.reason.trim() || "Policy violation takedown",
        },
      });
      toast.success(`Profile @${takedownModal.username} taken down and report resolved.`);
      setTakedownModal({ open: false, reason: "" });
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to execute takedown.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveNote = async () => {
    if (!noteModal.userId) return;
    try {
      setIsSubmitting(true);
      await runModAction({
        data: {
          action: "moderator_note",
          userId: noteModal.userId,
          note: noteModal.note.trim(),
          flag: noteModal.flag,
        },
      });
      toast.success("Moderation note and flag saved.");
      setNoteModal({ open: false, note: "", flag: "standard" });
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to save note.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-pale font-sans antialiased text-foreground">
      {/* Top Staff Navigation Header */}
      <header className="border-b border-border bg-card sticky top-0 z-30 px-4 py-3 sm:px-6 lg:px-10 shadow-2xs">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo />
            <div className="h-5 w-px bg-border hidden sm:block" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
              Moderator
            </span>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <span
              className="hidden max-w-64 truncate text-xs font-medium text-muted-foreground lg:inline"
              title={`Signed in as: ${modEmail}`}
            >
              Signed in as: <strong className="text-foreground">{modEmail}</strong>
            </span>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="h-11 min-w-0 flex-1 rounded-xl text-xs font-semibold sm:flex-none"
            >
              <Link to="/dashboard" className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            </Button>
            {data?.isAdmin && (
              <Button
                size="sm"
                variant="outline"
                asChild
                className="h-11 min-w-0 flex-1 rounded-xl text-xs font-semibold sm:flex-none"
              >
                <Link to="/admin" className="gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-primary" />
                  Admin
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-10"
      >
        {/* Header */}
        <div className="rounded-2xl border border-violet-border/70 bg-card p-4 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-violet-primary" />
              Moderation
            </h1>
            <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
              Review reports and flagged profiles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => void refetch()}
              className="rounded-xl text-xs font-bold disabled:opacity-50"
            >
              <RotateCcw className={`h-3.5 w-3.5 mr-1 ${isFetching ? "animate-spin" : ""}`} />
              {isFetching ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </div>

        {showStaleError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3"
          >
            <p className="flex items-center gap-2 text-xs font-semibold text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" />
              Refresh failed — showing the last loaded data.
              {error instanceof Error ? ` ${error.message}` : ""}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isFetching}
              onClick={() => void refetch()}
              className="min-h-11 rounded-lg border-rose-200 bg-card text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              <RotateCcw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`} />
              {isFetching ? "Retrying..." : "Retry"}
            </Button>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:text-xs sm:tracking-wider">
                Pending reports
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  pendingReportsCount > 0
                    ? "bg-rose-100 text-rose-700"
                    : "bg-pale text-muted-foreground"
                }`}
              >
                <ShieldAlert className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {countsUnavailable ? "—" : pendingReportsCount}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isPending
                ? "Loading reports..."
                : showError
                  ? "Unavailable — use Retry below"
                  : pendingReportsCount === 0
                    ? "No pending reports"
                    : "Needs review"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:text-xs sm:tracking-wider">
                Profiles
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pale text-foreground">
                <Globe className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {countsUnavailable ? "—" : profiles.length}
            </p>
            <p className="text-xs text-emerald-700 mt-0.5 font-medium">
              {countsUnavailable ? "Loading profiles..." : `${activeProfilesCount} active profiles`}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:text-xs sm:tracking-wider">
                Flagged
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {countsUnavailable ? "—" : flaggedThreatsCount}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {countsUnavailable ? "Loading flags" : "For review"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:text-xs sm:tracking-wider">
                Audit log
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pale text-foreground">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {countsUnavailable ? "—" : auditLogs.length}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {countsUnavailable ? "Loading audit log" : "Recorded moderator actions"}
            </p>
          </div>
        </div>

        {/* Workspace Nav & Search Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div
            className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Moderator sections"
          >
            <button
              type="button"
              aria-pressed={activeTab === "reports"}
              onClick={() => setActiveTab("reports")}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
                activeTab === "reports"
                  ? "border-transparent bg-[#17142B] text-white shadow-sm"
                  : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              T&S Reports ({countsUnavailable ? "—" : pendingReportsCount})
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "profiles"}
              onClick={() => setActiveTab("profiles")}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
                activeTab === "profiles"
                  ? "border-transparent bg-[#17142B] text-white shadow-sm"
                  : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Profiles Auditor ({countsUnavailable ? "—" : profiles.length})
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "heuristics"}
              onClick={() => setActiveTab("heuristics")}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
                activeTab === "heuristics"
                  ? "border-transparent bg-[#17142B] text-white shadow-sm"
                  : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Flagged profiles ({countsUnavailable ? "—" : flaggedThreatsCount})
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "audit"}
              onClick={() => setActiveTab("audit")}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
                activeTab === "audit"
                  ? "border-transparent bg-[#17142B] text-white shadow-sm"
                  : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Audit Log ({countsUnavailable ? "—" : auditLogs.length})
            </button>
          </div>

          <div className="relative w-full xl:w-72">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Filter moderation items"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPages();
              }}
              placeholder="Filter by keyword, handle, email..."
              className="h-11 rounded-xl pl-9 text-sm"
            />
          </div>
        </div>

        {/* TAB 1: REPORTS QUEUE */}
        {activeTab === "reports" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["pending", "resolved", "dismissed", "all"] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={reportFilter === filter}
                  onClick={() => {
                    setReportFilter(filter);
                    setReportsPage(1);
                  }}
                  className={`min-h-11 cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
                    reportFilter === filter
                      ? "border-transparent bg-[#17142B] text-white shadow-sm"
                      : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {isPending ? (
              <LoadingState label="Loading reports feed..." />
            ) : showError ? (
              <QueryErrorState
                title="Could not load reports"
                error={error}
                isFetching={isFetching}
                onRetry={() => void refetch()}
              />
            ) : filteredReports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center sm:p-12">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-700" aria-hidden />
                <p className="text-sm font-semibold text-foreground">
                  No reports matching this filter
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Community reports submitted via public profile footers will appear here.
                </p>
                {search && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleClearSearch}
                    className="mt-4 min-h-11 rounded-lg text-xs font-bold"
                  >
                    Clear search
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-3 xl:grid-cols-2">
                {pagedReports.pageItems.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-violet-300 sm:p-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge
                            variant="outline"
                            className={
                              r.status === "pending"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : r.status === "resolved"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-muted text-muted-foreground"
                            }
                          >
                            {r.status}
                          </Badge>
                          <span className="font-bold text-sm text-foreground">
                            Reported: <strong className="text-violet-primary">@{r.username}</strong>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            • Reason: {r.reason}
                          </span>
                        </div>

                        {r.details && (
                          <div className="mt-2.5 rounded-xl bg-pale/70 p-3 text-xs text-foreground/90 border border-violet-border/40">
                            <span className="font-bold block text-xs text-muted-foreground uppercase mb-0.5">
                              Incident Details
                            </span>
                            {r.details}
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Reporter:{" "}
                            <strong className="break-all text-foreground">{r.reporterEmail}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            {new Date(r.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 self-start">
                        <Button
                          size="sm"
                          variant="outline"
                          asChild
                          className="min-h-11 rounded-lg text-xs font-semibold"
                        >
                          <a href={`/${r.username}`} target="_blank" rel="noopener noreferrer">
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Live Page
                          </a>
                        </Button>

                        {r.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              disabled={isSubmitting}
                              onClick={() => {
                                const profile = profiles.find(
                                  (p) => p.username.toLowerCase() === r.username.toLowerCase(),
                                );
                                setTakedownModal({
                                  open: true,
                                  reportId: r.id,
                                  profileId: profile?.id || r.profileId,
                                  username: r.username,
                                  reason: r.reason,
                                });
                              }}
                              className="min-h-11 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold"
                            >
                              <Ban className="h-3.5 w-3.5 mr-1" />
                              Takedown Page
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSubmitting}
                              onClick={() => setDismissTarget({ id: r.id, username: r.username })}
                              className="min-h-11 rounded-lg text-muted-foreground hover:bg-pale text-xs font-semibold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-700" />
                              Dismiss
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isPending && !showError && filteredReports.length > 0 && (
              <PaginationControls
                page={pagedReports.safePage}
                totalPages={pagedReports.totalPages}
                total={filteredReports.length}
                label="reports"
                onPageChange={setReportsPage}
              />
            )}
          </div>
        )}

        {/* TAB 2: PROFILES & CONTENT AUDITOR */}
        {activeTab === "profiles" && (
          <div className="space-y-3">
            {isPending ? (
              <LoadingState label="Loading profiles..." />
            ) : showError ? (
              <QueryErrorState
                title="Could not load profiles"
                error={error}
                isFetching={isFetching}
                onRetry={() => void refetch()}
              />
            ) : filteredProfiles.length === 0 ? (
              <EmptyState
                title="No profiles found"
                description={
                  search
                    ? `No profiles match "${search}". Try a different keyword.`
                    : "Profiles will appear here."
                }
                onClearSearch={search ? handleClearSearch : undefined}
              />
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3">
                          Profile
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Display Name
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Bio / Description
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Plan
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Mod Flag
                        </th>
                        <th scope="col" className="px-4 py-3 text-right">
                          Moderation Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {pagedProfiles.pageItems.map((p) => {
                        const note = userNotes[p.user_id];
                        return (
                          <tr key={p.id} className="hover:bg-pale/30 transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-foreground">@{p.username}</span>
                                <a
                                  href={`/${p.username}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Open @${p.username} live page`}
                                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                                </a>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-medium text-foreground">
                              {p.display_name || "—"}
                            </td>
                            <td
                              className="px-4 py-3.5 text-muted-foreground max-w-xs truncate"
                              title={p.bio || undefined}
                            >
                              {p.bio || "No bio"}
                            </td>
                            <td className="px-4 py-3.5 capitalize font-semibold">{p.plan}</td>
                            <td className="px-4 py-3.5">
                              <Badge
                                variant="outline"
                                className={
                                  p.active
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                }
                              >
                                {p.active ? "Active" : "Deactivated"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5">
                              {note?.flag ? (
                                <Badge
                                  variant="outline"
                                  className={
                                    note.flag === "suspicious"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : note.flag === "vip"
                                        ? "bg-amber-50 text-amber-700 border-amber-200"
                                        : "bg-muted text-muted-foreground"
                                  }
                                >
                                  {note.flag}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSubmitting}
                                onClick={() =>
                                  setNoteModal({
                                    open: true,
                                    userId: p.user_id,
                                    username: p.username,
                                    note: note?.note || "",
                                    flag: note?.flag || "standard",
                                  })
                                }
                                className="min-h-11 rounded-lg text-xs font-bold"
                              >
                                <Tag className="h-3.5 w-3.5 mr-1 text-violet-primary" />
                                Tag / Note
                              </Button>

                              <Button
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() =>
                                  p.active
                                    ? setToggleConfirm({
                                        kind: "profile",
                                        id: p.id,
                                        label: `@${p.username}`,
                                        currentActive: p.active,
                                      })
                                    : handleToggleProfile(p.id, p.active)
                                }
                                className={`min-h-11 rounded-lg text-xs font-bold ${
                                  p.active
                                    ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                                    : "bg-emerald-700 hover:bg-emerald-800 text-white"
                                }`}
                              >
                                {p.active ? "Deactivate" : "Reactivate"}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationControls
                  page={pagedProfiles.safePage}
                  totalPages={pagedProfiles.totalPages}
                  total={filteredProfiles.length}
                  label="profiles"
                  onPageChange={setProfilesPage}
                />
              </>
            )}
          </div>
        )}

        {/* Flagged profiles */}
        {activeTab === "heuristics" && (
          <div className="space-y-4">
            {isPending ? (
              <LoadingState label="Loading flags" />
            ) : showError ? (
              <QueryErrorState
                title="Could not load flags"
                error={error}
                isFetching={isFetching}
                onRetry={() => void refetch()}
              />
            ) : heuristics.length === 0 ? (
              <EmptyState
                title="No flags"
                description={"Flagged profiles will appear here."}
                onClearSearch={undefined}
              />
            ) : (
              <>
                {heuristics.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-2xl border border-border bg-card p-5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                        <h3 className="text-sm font-bold text-foreground">{h.name}</h3>
                      </div>
                      <Badge
                        variant="outline"
                        className="bg-amber-50 text-amber-800 border-amber-200"
                      >
                        {h.flaggedCount} flagged
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{h.description}</p>

                    {h.flaggedProfiles.length > 0 && (
                      <div className="mt-4 divide-y divide-border rounded-xl border border-border overflow-hidden">
                        {h.flaggedProfiles.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-3 bg-pale/30 p-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-foreground">@{p.username}</span>
                              <span className="text-muted-foreground ml-2">({p.reason})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                asChild
                                className="min-h-11 text-xs font-semibold"
                              >
                                <a href={`/${p.username}`} target="_blank" rel="noreferrer">
                                  Inspect Live
                                </a>
                              </Button>
                              <Button
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() =>
                                  setToggleConfirm({
                                    kind: "profile",
                                    id: p.id,
                                    label: `@${p.username}`,
                                    currentActive: true,
                                  })
                                }
                                className="min-h-11 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold"
                              >
                                Deactivate
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* TAB 5: AUDIT LOG */}
        {activeTab === "audit" && (
          <div className="space-y-3">
            {isPending ? (
              <LoadingState label="Loading audit log..." />
            ) : showError ? (
              <QueryErrorState
                title="Could not load audit log"
                error={error}
                isFetching={isFetching}
                onRetry={() => void refetch()}
              />
            ) : auditLogs.length === 0 ? (
              <EmptyState
                title="No audit entries yet"
                description={"Moderation actions will be recorded here as they happen."}
                onClearSearch={undefined}
              />
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3">
                          Timestamp
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Moderator Actor
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Action
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Target
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {pagedAuditLogs.pageItems.map((log) => (
                        <tr key={log.id} className="hover:bg-pale/30 transition-colors">
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                            {new Date(log.created_at).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-4 py-3 font-semibold text-foreground">{log.actor}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="font-mono text-xs">
                              {log.action}
                            </Badge>
                          </td>
                          <td
                            className="max-w-xs truncate px-4 py-3 font-mono text-muted-foreground"
                            title={log.target}
                          >
                            {log.target}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{log.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationControls
                  page={pagedAuditLogs.safePage}
                  totalPages={pagedAuditLogs.totalPages}
                  total={auditLogs.length}
                  label="audit entries"
                  onPageChange={setAuditPage}
                />
              </>
            )}
          </div>
        )}
      </main>

      {/* Dismiss report confirmation */}
      <Dialog
        open={!!dismissTarget}
        onOpenChange={(open) => !open && !isSubmitting && setDismissTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-lg font-bold text-foreground">
              Dismiss this report?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Dismiss the report against{" "}
            <strong className="text-foreground">@{dismissTarget?.username}</strong> without taking
            the profile down?
          </p>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setDismissTarget(null)}
              className="min-h-11 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              disabled={isSubmitting || !dismissTarget}
              onClick={async () => {
                if (!dismissTarget) return;
                await handleResolveReport(dismissTarget.id, "dismissed");
                setDismissTarget(null);
              }}
              className="min-h-11 rounded-xl bg-[#5738F5] font-bold text-white hover:bg-[#4328D9]"
            >
              {isSubmitting ? "Dismissing..." : "Confirm Dismiss"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Confirmation Dialog */}
      <Dialog
        open={toggleConfirm !== null}
        onOpenChange={(open) => !open && !isSubmitting && setToggleConfirm(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold text-foreground">
              Deactivate Profile?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            <>
              Deactivate <strong className="text-foreground">{toggleConfirm?.label}</strong>? The
              public page will stop being visible until it is reactivated.
            </>
          </p>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setToggleConfirm(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting || !toggleConfirm}
              onClick={async () => {
                if (!toggleConfirm) return;
                await handleToggleProfile(toggleConfirm.id, toggleConfirm.currentActive ?? true);
                setToggleConfirm(null);
              }}
              className="rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold"
            >
              Confirm Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Takedown Profile Dialog */}
      <Dialog
        open={takedownModal.open}
        onOpenChange={(open) => setTakedownModal({ ...takedownModal, open })}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold text-foreground">
              Confirm Takedown for @{takedownModal.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-sm text-muted-foreground">
              Deactivating this profile immediately removes it from public view and marks the
              incident report as resolved in the moderation audit trail.
            </p>
            <div>
              <label
                htmlFor="takedown-reason"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Takedown Reason
              </label>
              <Input
                id="takedown-reason"
                value={takedownModal.reason}
                onChange={(e) => setTakedownModal({ ...takedownModal, reason: e.target.value })}
                placeholder="e.g. Terms of Service violation - Phishing link"
                className="rounded-xl text-sm"
              />
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setTakedownModal({ open: false, reason: "" })}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmTakedown}
              className="rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold"
            >
              Confirm Takedown
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Moderator Note & Tag Dialog */}
      <Dialog open={noteModal.open} onOpenChange={(open) => setNoteModal({ ...noteModal, open })}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold text-foreground">
              Moderation Tag & Note for @{noteModal.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div>
              <label
                htmlFor="mod-flag-select"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Moderation Flag
              </label>
              <select
                id="mod-flag-select"
                value={noteModal.flag}
                onChange={(e) => setNoteModal({ ...noteModal, flag: e.target.value as any })}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
              >
                <option value="standard">Standard Account</option>
                <option value="suspicious">Suspicious (Watchlist)</option>
                <option value="vip">VIP / verified</option>
                <option value="partner">Official Partner</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="mod-internal-note"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Internal Note
              </label>
              <Textarea
                id="mod-internal-note"
                rows={3}
                value={noteModal.note}
                onChange={(e) => setNoteModal({ ...noteModal, note: e.target.value })}
                placeholder="Internal notes visible only to staff moderators and administrators..."
                className="rounded-xl text-sm"
              />
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setNoteModal({ open: false, note: "", flag: "standard" })}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleSaveNote}
              className="rounded-xl bg-violet-primary hover:bg-violet-primary/90 text-white font-bold"
            >
              Save Tag & Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
