import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ShieldAlert,
  AlertTriangle,
  Globe,
  ShoppingBag,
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
      aria-label="Loading moderator console"
      className="min-h-screen bg-pale/50 p-6 md:p-8 space-y-6"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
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
  head: () =>
    panelHead("Moderator Console", "Trust & Safety command center for platform moderation."),
  component: ModeratorGate,
  pendingComponent: ModeratorPending,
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

  const [activeTab, setActiveTab] = useState<
    "reports" | "profiles" | "products" | "heuristics" | "audit"
  >("reports");
  const [search, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<"all" | "pending" | "resolved" | "dismissed">(
    "pending",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["moderator", "data"],
    queryFn: async () => {
      return await fetchModData();
    },
  });

  const reports = useMemo(() => data?.reports ?? [], [data?.reports]);
  const profiles = useMemo(() => data?.profiles ?? [], [data?.profiles]);
  const products = useMemo(() => data?.products ?? [], [data?.products]);
  const heuristics = data?.heuristics ?? [];
  const auditLogs = data?.auditLogs ?? [];
  const userNotes = data?.userNotes ?? {};
  const modEmail = data?.moderatorEmail ?? "moderator@qrslice.com";

  // KPIs
  const pendingReportsCount = reports.filter((r) => r.status === "pending").length;
  const activeProfilesCount = profiles.filter((p) => p.active).length;
  const activeProductsCount = products.filter((p) => p.status === "published").length;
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

  // Filtered Products
  const filteredProducts = useMemo(() => {
    if (!search) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.profileUsername.toLowerCase().includes(q) ||
        (p.summary && p.summary.toLowerCase().includes(q)),
    );
  }, [products, search]);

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

  const handleToggleProduct = async (productId: string, currentStatus: string) => {
    const newStatus = currentStatus === "published" ? "disabled" : "published";
    try {
      setIsSubmitting(true);
      await runModAction({
        data: {
          action: "toggle_product_status",
          productId,
          status: newStatus,
          reason: `Moderator changed status to ${newStatus}`,
        },
      });
      toast.success(`Product status set to ${newStatus}.`);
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
      <header className="border-b border-border bg-card sticky top-0 z-30 px-4 py-3 md:px-8 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo />
            <div className="h-5 w-px bg-border hidden sm:block" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 border border-amber-200">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              Moderator Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden md:inline font-medium">
              Signed in as: <strong className="text-foreground">{modEmail}</strong>
            </span>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="rounded-xl h-8 text-xs font-semibold"
            >
              <Link to="/dashboard" className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Creator Dashboard
              </Link>
            </Button>
            {data?.isAdmin && (
              <Button
                size="sm"
                variant="outline"
                asChild
                className="rounded-xl h-8 text-xs font-semibold"
              >
                <Link to="/admin" className="gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-primary" />
                  Admin Console
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <main id="main-content" tabIndex={-1} className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Welcome & Mission Banner */}
        <div className="rounded-2xl border border-violet-border/70 bg-card p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-violet-primary" />
              Platform Moderation & Trust Desk
            </h1>
            <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
              Centralized oversight authority to audit creator profiles, review community reports,
              inspect digital storefront assets, and neutralize platform abuse in real time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="rounded-xl text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Refresh Feed
            </Button>
          </div>
        </div>

        {/* Real-time KPI Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Pending Reports
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  pendingReportsCount > 0
                    ? "bg-rose-100 text-rose-700 animate-pulse"
                    : "bg-pale text-muted-foreground"
                }`}
              >
                <ShieldAlert className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-foreground mt-2">{pendingReportsCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {pendingReportsCount === 0 ? "Queue is all clear" : "Action required on queue"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Monitored Profiles
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pale text-foreground">
                <Globe className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-foreground mt-2">{profiles.length}</p>
            <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">
              {activeProfilesCount} active creator pages
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Store Products
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pale text-foreground">
                <ShoppingBag className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-foreground mt-2">{products.length}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {activeProductsCount} published for purchase
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Threat Heuristics
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-foreground mt-2">{flaggedThreatsCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Automated detection flags</p>
          </div>
        </div>

        {/* Workspace Nav & Search Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "reports"
                  ? "bg-violet-ink text-white shadow-xs"
                  : "bg-card text-muted-foreground hover:bg-pale border border-border"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              T&S Reports ({pendingReportsCount})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profiles")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "profiles"
                  ? "bg-violet-ink text-white shadow-xs"
                  : "bg-card text-muted-foreground hover:bg-pale border border-border"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Profiles Auditor ({profiles.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "products"
                  ? "bg-violet-ink text-white shadow-xs"
                  : "bg-card text-muted-foreground hover:bg-pale border border-border"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Digital Store ({products.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("heuristics")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "heuristics"
                  ? "bg-violet-ink text-white shadow-xs"
                  : "bg-card text-muted-foreground hover:bg-pale border border-border"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Abuse Heuristics ({flaggedThreatsCount})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "audit"
                  ? "bg-violet-ink text-white shadow-xs"
                  : "bg-card text-muted-foreground hover:bg-pale border border-border"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Audit Log ({auditLogs.length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Filter moderation items"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by keyword, handle, email..."
              className="h-9 pl-9 text-xs rounded-xl"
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
                  onClick={() => setReportFilter(filter)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition-colors ${
                    reportFilter === filter
                      ? "bg-violet-primary text-white"
                      : "bg-card text-muted-foreground border border-border hover:bg-pale"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Loading reports feed...
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-foreground">
                  No reports matching this filter
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Community reports submitted via public profile footers will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredReports.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-border bg-card p-5 shadow-2xs hover:border-violet-border transition-colors"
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
                            <span className="font-bold block text-[11px] text-muted-foreground uppercase mb-0.5">
                              Incident Details
                            </span>
                            {r.details}
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span>
                            Reporter: <strong className="text-foreground">{r.reporterEmail}</strong>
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
                          className="h-8 rounded-lg text-xs font-semibold"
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
                              className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                            >
                              <Ban className="h-3.5 w-3.5 mr-1" />
                              Takedown Page
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSubmitting}
                              onClick={() => handleResolveReport(r.id, "dismissed")}
                              className="h-8 rounded-lg text-muted-foreground hover:bg-pale text-xs font-semibold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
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
          </div>
        )}

        {/* TAB 2: PROFILES & CONTENT AUDITOR */}
        {activeTab === "profiles" && (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Creator / Handle</th>
                    <th className="px-4 py-3">Display Name</th>
                    <th className="px-4 py-3">Bio / Description</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Mod Flag</th>
                    <th className="px-4 py-3 text-right">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProfiles.map((p) => {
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
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-foreground">
                          {p.display_name || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground max-w-xs truncate">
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
                            className="h-7 rounded-lg text-[11px] font-bold"
                          >
                            <Tag className="h-3.5 w-3.5 mr-1 text-violet-primary" />
                            Tag / Note
                          </Button>

                          <Button
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => handleToggleProfile(p.id, p.active)}
                            className={`h-7 rounded-lg text-[11px] font-bold ${
                              p.active
                                ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white"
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
          </div>
        )}

        {/* TAB 3: DIGITAL STORE & PRODUCT MODERATION */}
        {activeTab === "products" && (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Product Title</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Summary / Content</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-pale/30 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-foreground">
                        <div className="flex items-center gap-1.5">
                          <span>{prod.title}</span>
                          <a
                            href={`/${prod.profileUsername}/store/${prod.slug || prod.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${prod.title} store page`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        @{prod.profileUsername}
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-foreground">
                        {prod.price_inr === 0 ? "Free" : `₹${prod.price_inr}`}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground max-w-xs truncate">
                        {prod.summary || "No summary provided"}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={
                            prod.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }
                        >
                          {prod.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {new Date(prod.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        <Button
                          size="sm"
                          disabled={isSubmitting}
                          onClick={() => handleToggleProduct(prod.id, prod.status)}
                          className={`h-7 rounded-lg text-[11px] font-bold ${
                            prod.status === "published"
                              ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white"
                          }`}
                        >
                          {prod.status === "published" ? "Disable from Sale" : "Re-enable Product"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: THREAT HEURISTICS */}
        {activeTab === "heuristics" && (
          <div className="space-y-4">
            {heuristics.map((h) => (
              <div key={h.id} className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-foreground">{h.name}</h3>
                  </div>
                  <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                    {h.flaggedCount} flagged
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{h.description}</p>

                {h.flaggedProfiles.length > 0 && (
                  <div className="mt-4 divide-y divide-border rounded-xl border border-border overflow-hidden">
                    {h.flaggedProfiles.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-3 bg-pale/30 text-xs"
                      >
                        <div>
                          <span className="font-bold text-foreground">@{p.username}</span>
                          <span className="text-muted-foreground ml-2">({p.reason})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                            className="h-7 text-[11px] font-semibold"
                          >
                            <a href={`/${p.username}`} target="_blank" rel="noreferrer">
                              Inspect Live
                            </a>
                          </Button>
                          <Button
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => handleToggleProfile(p.id, true)}
                            className="h-7 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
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
          </div>
        )}

        {/* TAB 5: AUDIT LOG */}
        {activeTab === "audit" && (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Moderator Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditLogs.map((log) => (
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
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-muted-foreground max-w-xs truncate">
                        {log.target}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Takedown Profile Dialog */}
      <Dialog
        open={takedownModal.open}
        onOpenChange={(open) => setTakedownModal({ ...takedownModal, open })}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              Confirm Takedown for @{takedownModal.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-xs text-muted-foreground">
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
                className="text-xs rounded-xl"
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
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              Confirm Takedown
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Moderator Note & Tag Dialog */}
      <Dialog open={noteModal.open} onOpenChange={(open) => setNoteModal({ ...noteModal, open })}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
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
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
              >
                <option value="standard">Standard Account</option>
                <option value="suspicious">Suspicious (Watchlist)</option>
                <option value="vip">VIP / Verified Creator</option>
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
                className="text-xs rounded-xl"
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
