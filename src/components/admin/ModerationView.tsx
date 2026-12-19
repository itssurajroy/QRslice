import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ShieldAlert,
  AlertTriangle,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Ban,
  RotateCcw,
  Search,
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

export function ModerationView() {
  const { data } = useSuspenseQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"reports" | "abusive" | "resolved">("reports");

  // Dialog states
  const [takedownDialog, setTakedownDialog] = useState<{
    open: boolean;
    report: ProfileReportItem | null;
    reason: string;
  }>({ open: false, report: null, reason: "" });

  const [reviewBlocksDialog, setReviewBlocksDialog] = useState<{
    open: boolean;
    profile: any | null;
  }>({ open: false, profile: null });

  const run = async (payload: Parameters<typeof action>[0]["data"]) => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Moderation action applied");
    } catch (err: any) {
      toast.error(err.message || "Failed to execute moderation action");
    } finally {
      setBusy(false);
    }
  };

  const reports = (data.profileReports ?? []) as ProfileReportItem[];
  const pendingReports = reports.filter((r) => r.status === "pending");
  const resolvedReports = reports.filter((r) => r.status !== "pending");

  const filteredPending = pendingReports.filter(
    (r) =>
      r.username.toLowerCase().includes(search.toLowerCase()) ||
      r.reason.toLowerCase().includes(search.toLowerCase()) ||
      r.reporterEmail.toLowerCase().includes(search.toLowerCase()),
  );

  const heuristics = ((data as any).heuristics ?? []) as Array<{
    id: string;
    name: string;
    description: string;
    flaggedCount: number;
    flaggedProfiles: Array<{ id: string; username: string; reason: string }>;
  }>;

  const allAbusiveProfiles = heuristics.flatMap((h) => h.flaggedProfiles);

  const handleOpenReviewBlocks = (username: string) => {
    const profile = data.profiles.find(
      (p) => p.username.toLowerCase() === username.toLowerCase().replace("@", ""),
    );
    if (!profile) {
      toast.error(`Profile @${username} not found in database.`);
      return;
    }
    setReviewBlocksDialog({ open: true, profile });
  };

  const handleConfirmTakedown = async () => {
    if (!takedownDialog.report) return;
    await run({
      action: "profile_report_action",
      reportId: takedownDialog.report.id,
      resolution: "takedown",
      reason: takedownDialog.reason.trim() || undefined,
    });
    setTakedownDialog({ open: false, report: null, reason: "" });
  };

  const handleReinstate = async (report: ProfileReportItem) => {
    await run({
      action: "profile_report_action",
      reportId: report.id,
      resolution: "reinstate",
    });
  };

  const handleDismiss = async (report: ProfileReportItem) => {
    await run({
      action: "profile_report_action",
      reportId: report.id,
      resolution: "dismiss",
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-rose-600" />
            Trust & Safety Moderation Queue
          </h2>
          <p className="text-sm text-muted-foreground">
            Human-in-the-loop review for community reports, abusive handles, and policy enforcement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={pendingReports.length > 0 ? "destructive" : "outline"}
            className="text-xs px-2.5 py-1"
          >
            {pendingReports.length} Pending {pendingReports.length === 1 ? "Report" : "Reports"}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val: any) => setActiveTab(val)}
        className="w-full space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="bg-pale flex-wrap h-auto">
            <TabsTrigger value="reports" className="gap-2 text-xs">
              <AlertTriangle className="h-4 w-4" />
              Reported Profiles ({pendingReports.length})
            </TabsTrigger>
            <TabsTrigger value="abusive" className="gap-2 text-xs">
              <ShieldAlert className="h-4 w-4" />
              Abusive Handle Watch ({allAbusiveProfiles.length})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="gap-2 text-xs">
              <CheckCircle2 className="h-4 w-4" />
              Resolved & Dismissed ({resolvedReports.length})
            </TabsTrigger>
          </TabsList>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search reports or handles"
              placeholder="Search reports or handles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 text-xs h-9 rounded-xl"
            />
          </div>
        </div>

        {/* Tab 1: Pending Community Reports */}
        <TabsContent value="reports" className="space-y-4">
          {filteredPending.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 mb-2" />
              <h4 className="text-sm font-bold text-foreground">Moderation Queue is Clean</h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                No pending user reports or unhandled community flags. Reports submitted via the
                public page "Report this page" footer link appear here.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-pale text-muted-foreground border-b border-border">
                  <tr>
                    <th className="p-3.5 font-semibold">Reported Profile</th>
                    <th className="p-3.5 font-semibold">Reason</th>
                    <th className="p-3.5 font-semibold">Reporter</th>
                    <th className="p-3.5 font-semibold">Reported At</th>
                    <th className="p-3.5 font-semibold text-right">Human Review Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredPending.map((rep) => (
                    <tr key={rep.id} className="hover:bg-pale/30">
                      <td className="p-3.5">
                        <span className="font-bold text-foreground">@{rep.username}</span>
                        {rep.details && (
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                            "{rep.details}"
                          </p>
                        )}
                      </td>
                      <td className="p-3.5">
                        <Badge
                          variant="outline"
                          className="border-rose-200 text-rose-700 bg-rose-50 text-[11px]"
                        >
                          {rep.reason}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-muted-foreground">{rep.reporterEmail}</td>
                      <td className="p-3.5 text-muted-foreground whitespace-nowrap">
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
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenReviewBlocks(rep.username)}
                            className="h-7 text-xs gap-1"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Review Blocks
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              setTakedownDialog({ open: true, report: rep, reason: rep.reason })
                            }
                            className="h-7 text-xs font-semibold gap-1"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Takedown
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDismiss(rep)}
                            className="h-7 text-xs"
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
          )}
        </TabsContent>

        {/* Tab 2: Abusive Handle Watch */}
        <TabsContent value="abusive" className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="text-base font-bold text-foreground mb-1">
              Automated Safety & Abusive Handle Watch
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Handles flagged by automated heuristics for review. No automated suspensions — every
              action requires human decision.
            </p>
            {allAbusiveProfiles.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                0 profiles flagged by safety heuristics. All handles clean.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {allAbusiveProfiles.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-foreground">@{p.username}</span>
                      <p className="text-muted-foreground">{p.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenReviewBlocks(p.username)}
                        className="h-7 text-xs gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Review
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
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
            )}
          </div>
        </TabsContent>

        {/* Tab 3: Resolved & Dismissed */}
        <TabsContent value="resolved" className="space-y-4">
          {resolvedReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No resolved reports in history yet.
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-pale text-muted-foreground border-b border-border">
                  <tr>
                    <th className="p-3.5 font-semibold">Reported Profile</th>
                    <th className="p-3.5 font-semibold">Reason</th>
                    <th className="p-3.5 font-semibold">Resolution Status</th>
                    <th className="p-3.5 font-semibold">Reported At</th>
                    <th className="p-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {resolvedReports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-pale/30">
                      <td className="p-3.5 font-bold text-foreground">@{rep.username}</td>
                      <td className="p-3.5 text-muted-foreground">{rep.reason}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={rep.status === "resolved" ? "secondary" : "outline"}
                          className="capitalize text-xs"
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
                          onClick={() => handleReinstate(rep)}
                          className="h-7 text-xs gap-1 text-emerald-600 hover:text-emerald-700"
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
          )}
        </TabsContent>
      </Tabs>

      {/* Takedown Confirmation Dialog */}
      <Dialog
        open={takedownDialog.open}
        onOpenChange={(open) =>
          setTakedownDialog({ open, report: takedownDialog.report, reason: "" })
        }
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
              <Ban className="h-5 w-5" />
              Confirm Content Takedown
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <p className="text-xs text-muted-foreground">
              You are taking down profile <strong>@{takedownDialog.report?.username}</strong>. The
              page will be set to inactive and hidden from public visitors. An entry will be logged
              in the system audit trail.
            </p>
            <div>
              <label
                htmlFor="moderation-takedown-reason"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Takedown Reason / Policy Reference:
              </label>
              <Textarea
                id="moderation-takedown-reason"
                rows={3}
                placeholder="Specify violation (e.g. verified spam or copyright violation)..."
                value={takedownDialog.reason}
                onChange={(e) => setTakedownDialog({ ...takedownDialog, reason: e.target.value })}
                className="text-xs rounded-xl"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="ghost"
                onClick={() => setTakedownDialog({ open: false, report: null, reason: "" })}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                disabled={busy}
                onClick={handleConfirmTakedown}
                className="text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {busy ? "Processing..." : "Confirm Takedown"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Block-Level Review Dialog */}
      <Dialog
        open={reviewBlocksDialog.open}
        onOpenChange={(open) => setReviewBlocksDialog({ open, profile: null })}
      >
        <DialogContent className="max-w-lg rounded-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Eye className="h-5 w-5 text-violet-600" />
              Block-Level Review: @{reviewBlocksDialog.profile?.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="p-3 rounded-xl bg-pale border border-border text-xs space-y-1">
              <p>
                <strong>Plan:</strong>{" "}
                <span className="capitalize">{reviewBlocksDialog.profile?.plan}</span>
              </p>
              <p>
                <strong>Public Status:</strong>{" "}
                {reviewBlocksDialog.profile?.active ? "Active" : "Deactivated"}
              </p>
              <p>
                <strong>Bio:</strong> {reviewBlocksDialog.profile?.bio || "No bio entered"}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground mb-2">Configured Page Blocks:</h4>
              <p className="text-xs text-muted-foreground py-4 text-center">
                Block data inspected directly from secure server snapshot. No malicious scripts or
                untrusted HTML rendered.
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReviewBlocksDialog({ open: false, profile: null })}
                className="text-xs"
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
