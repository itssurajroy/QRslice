import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LifeBuoy, Send, MessageSquare, CheckCircle, Clock } from "lucide-react";
import { adminQuery } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import type { SupportMessageItem } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export function SupportView() {
  const { data } = useSuspenseQuery(adminQuery);
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "answered" | "closed">("all");
  const [selectedTicket, setSelectedTicket] = useState<SupportMessageItem | null>(null);
  const [replyText, setReplyText] = useState("");

  const run = async (payload: Parameters<typeof action>[0]["data"]) => {
    setBusy(true);
    try {
      await action({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Support update saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to update support ticket");
    } finally {
      setBusy(false);
    }
  };

  const tickets = (data.supportMessages ?? []) as SupportMessageItem[];
  const filteredTickets = tickets.filter((t) => {
    if (statusFilter === "all") return true;
    return t.status === statusFilter;
  });

  const handleSendReply = async () => {
    if (!selectedTicket) return;
    if (!replyText.trim()) {
      toast.error("Reply message cannot be empty.");
      return;
    }
    await run({
      action: "support_reply",
      messageId: selectedTicket.id,
      replyText: replyText.trim(),
    });
    setReplyText("");
    // Update local modal view
    const updated = (data.supportMessages ?? []).find(
      (m: SupportMessageItem) => m.id === selectedTicket.id,
    );
    if (updated) setSelectedTicket(updated);
    else setSelectedTicket(null);
  };

  const handleStatusChange = async (status: "open" | "answered" | "closed") => {
    if (!selectedTicket) return;
    await run({
      action: "support_status",
      messageId: selectedTicket.id,
      status,
    });
    setSelectedTicket({ ...selectedTicket, status });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <LifeBuoy className="h-6 w-6 text-violet-600" />
            Creator Support Inbox
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage incoming creator inquiries, answer product questions, and track resolution
            status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 bg-pale p-1 rounded-xl">
          {(["all", "open", "answered", "closed"] as const).map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? "default" : "ghost"}
              className={`h-7 px-3 text-xs capitalize ${statusFilter === st ? "bg-violet-600 text-white" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </Button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      {filteredTickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
          <h4 className="text-sm font-bold text-foreground">Support Inbox is Empty</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {statusFilter === "all"
              ? "No creator support tickets currently logged. Tickets submitted through creator settings appear here."
              : `No tickets matching filter '${statusFilter}'.`}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-pale text-muted-foreground border-b border-border">
              <tr>
                <th className="p-3.5 font-semibold">Creator</th>
                <th className="p-3.5 font-semibold">Subject</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold">Replies</th>
                <th className="p-3.5 font-semibold">Submitted At</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTickets.map((t) => (
                <tr key={t.id} className="hover:bg-pale/30">
                  <td className="p-3.5 font-bold text-foreground">{t.userEmail}</td>
                  <td className="p-3.5 text-foreground max-w-md truncate">{t.subject}</td>
                  <td className="p-3.5">
                    <Badge
                      variant={
                        t.status === "open"
                          ? "destructive"
                          : t.status === "answered"
                            ? "secondary"
                            : "outline"
                      }
                      className="capitalize text-[11px]"
                    >
                      {t.status}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-muted-foreground">{t.replies.length} replies</td>
                  <td className="p-3.5 text-muted-foreground whitespace-nowrap">
                    {new Date(t.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTicket(t);
                        setReplyText("");
                      }}
                      className="h-7 text-xs font-semibold"
                    >
                      View Thread →
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Ticket Thread Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="max-w-lg rounded-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="text-base font-bold text-foreground">
                {selectedTicket?.subject}
              </DialogTitle>
              <Badge variant="outline" className="capitalize text-xs">
                {selectedTicket?.status}
              </Badge>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Original Creator Message */}
            <div className="rounded-xl border border-border bg-pale p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground font-semibold">
                <span>{selectedTicket?.userEmail}</span>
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
              <p className="text-foreground pt-1 leading-relaxed whitespace-pre-wrap">
                {selectedTicket?.message}
              </p>
            </div>

            {/* Replies List */}
            {(selectedTicket?.replies ?? []).length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-foreground">Conversation History:</h4>
                {selectedTicket?.replies.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-border bg-card p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold text-muted-foreground">
                      <span className="text-violet-600 font-bold">{r.sender}</span>
                      <span className="text-[11px]">
                        {new Date(r.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-foreground pt-0.5 whitespace-pre-wrap">{r.message}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Reply Input Box */}
            <div className="space-y-2 pt-2 border-t border-border">
              <label
                htmlFor="support-reply-textarea"
                className="text-xs font-bold text-foreground block"
              >
                Official Staff Response:
              </label>
              <Textarea
                id="support-reply-textarea"
                rows={3}
                placeholder="Type your message to the creator..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="text-xs rounded-xl"
              />
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleStatusChange("closed")}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1" />
                    Close Ticket
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleStatusChange("open")}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Clock className="h-3.5 w-3.5 mr-1" />
                    Mark Open
                  </Button>
                </div>
                <Button
                  size="sm"
                  disabled={busy || !replyText.trim()}
                  onClick={handleSendReply}
                  className="h-7 text-xs font-bold gap-1 bg-violet-600 hover:bg-violet-700 text-white"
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
