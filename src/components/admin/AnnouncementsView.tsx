import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Megaphone, Calendar, Send, Trash2, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { adminQuery } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import type { AnnouncementItem } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export function AnnouncementsView() {
  const { data } = useSuspenseQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<"all" | "free" | "pro" | "business">("all");
  const [severity, setSeverity] = useState<"info" | "warning" | "critical">("info");
  const [publishMode, setPublishMode] = useState<"now" | "schedule">("now");
  const [scheduledDate, setScheduledDate] = useState("");

  const run = async (payload: Parameters<typeof action>[0]["data"]) => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Announcement saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to process announcement");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a title.");
      return;
    }
    if (!message.trim()) {
      toast.error("Please enter message content.");
      return;
    }
    if (publishMode === "schedule" && !scheduledDate) {
      toast.error("Please select a scheduled date and time.");
      return;
    }

    await run({
      action: "announcement_create",
      title: title.trim(),
      message: message.trim(),
      audience,
      severity,
      publishNow: publishMode === "now",
      scheduledFor: publishMode === "schedule" ? scheduledDate : undefined,
    });

    setTitle("");
    setMessage("");
    setScheduledDate("");
    setPublishMode("now");
  };

  const handleDeleteAnnouncement = async (id: string) => {
    await run({
      action: "announcement_delete",
      id,
    });
  };

  const announcements = (data.announcements ?? []) as AnnouncementItem[];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Megaphone className="h-6 w-6 text-violet-600" />
          Communications & Announcement Composer
        </h2>
        <p className="text-sm text-muted-foreground">
          Broadcast banners and alerts to creators across the platform. Target by plan tier or
          schedule releases.
        </p>
      </div>

      {/* Composer Card */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-base font-bold text-foreground mb-1">Compose New Announcement</h3>
        <p className="text-xs text-muted-foreground mb-6">
          Publishing immediately updates the live banner on matching creator dashboards.
        </p>

        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label
                htmlFor="announcement-title"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Announcement Headline:
              </label>
              <Input
                id="announcement-title"
                placeholder="e.g. Scheduled Infrastructure Maintenance / New Block Types Available"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xs h-9 rounded-xl"
                required
              />
            </div>
            <div>
              <label
                htmlFor="announcement-audience"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Target Audience:
              </label>
              <Select value={audience} onValueChange={(val: any) => setAudience(val)}>
                <SelectTrigger id="announcement-audience" className="text-xs h-9 rounded-xl">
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
              className="text-xs font-bold text-foreground block mb-1"
            >
              Banner Message Content:
            </label>
            <Textarea
              id="announcement-message"
              rows={3}
              placeholder="Detailed message displayed on the in-app announcement banner..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="text-xs rounded-xl"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="announcement-severity"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Severity Level:
              </label>
              <Select value={severity} onValueChange={(val: any) => setSeverity(val)}>
                <SelectTrigger id="announcement-severity" className="text-xs h-9 rounded-xl">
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
              <span className="text-xs font-bold text-foreground block mb-1">
                Publication Timing:
              </span>
              <div className="flex items-center gap-3 h-9">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="timing"
                    checked={publishMode === "now"}
                    onChange={() => setPublishMode("now")}
                    className="accent-violet-600"
                  />
                  Publish Immediately
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="timing"
                    checked={publishMode === "schedule"}
                    onChange={() => setPublishMode("schedule")}
                    className="accent-violet-600"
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
                className="text-xs font-bold text-foreground block mb-1"
              >
                Scheduled Release Date & Time:
              </label>
              <Input
                id="announcement-schedule-date"
                type="datetime-local"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="text-xs h-9 rounded-xl"
                required
              />
            </div>
          )}

          <div className="flex justify-end pt-3">
            <Button
              type="submit"
              disabled={busy}
              className="gap-2 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl"
            >
              <Send className="h-3.5 w-3.5" />
              {busy
                ? "Saving..."
                : publishMode === "now"
                  ? "Publish Announcement Now"
                  : "Schedule Announcement"}
            </Button>
          </div>
        </form>
      </div>

      {/* History List */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-base font-bold text-foreground mb-1">Announcement History & Log</h3>
        <p className="text-xs text-muted-foreground mb-4">
          All published broadcasts and upcoming scheduled announcements.
        </p>

        {announcements.length === 0 ? (
          <div className="border border-dashed rounded-xl py-8 text-center text-xs text-muted-foreground">
            No announcements broadcast or scheduled yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-pale text-muted-foreground border-b border-border">
                <tr>
                  <th className="p-3 font-semibold">Headline</th>
                  <th className="p-3 font-semibold">Audience</th>
                  <th className="p-3 font-semibold">Severity</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Timing</th>
                  <th className="p-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {announcements.map((anc) => (
                  <tr key={anc.id} className="hover:bg-pale/30">
                    <td className="p-3">
                      <span className="font-bold text-foreground">{anc.title}</span>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        {anc.message}
                      </p>
                    </td>
                    <td className="p-3 capitalize">
                      <Badge variant="outline" className="text-[11px]">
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
                        className="text-[11px]"
                      >
                        {anc.severity}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Badge
                        variant={anc.status === "published" ? "default" : "outline"}
                        className={`text-[11px] gap-1 ${anc.status === "published" ? "bg-emerald-600" : "border-violet-300 text-violet-700"}`}
                      >
                        {anc.status === "published" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {anc.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">
                      {anc.status === "scheduled" && anc.scheduledFor
                        ? `Scheduled: ${new Date(anc.scheduledFor).toLocaleString("en-IN")}`
                        : `Published: ${new Date(anc.createdAt).toLocaleDateString("en-IN")}`}
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteAnnouncement(anc.id)}
                        className="h-7 w-7 text-rose-600 hover:bg-rose-50"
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
        )}
      </div>
    </div>
  );
}
