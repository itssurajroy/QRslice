import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Percent,
  Search,
  Building2,
  Smartphone,
  Copy,
} from "lucide-react";
import {
  getAdminStoreData,
  adminReviewPayoutSettings,
  adminProcessPayoutRequest,
} from "@/lib/store.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export function StoreAdminView() {
  const fetchAdminStoreData = useServerFn(getAdminStoreData);
  const reviewSettingsFn = useServerFn(adminReviewPayoutSettings);
  const processPayoutFn = useServerFn(adminProcessPayoutRequest);

  const [activeTab, setActiveTab] = useState<"payouts" | "settings" | "refunds" | "failed">(
    "payouts",
  );
  const [search, setSearch] = useState("");
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<{
    id: string;
    type: "payout" | "settings";
  } | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "store"],
    queryFn: async () => {
      return await fetchAdminStoreData();
    },
  });

  const payoutQueue = data?.payoutQueue ?? [];
  const pendingSettings = data?.pendingSettings ?? [];
  const refundedOrders = data?.refundedOrders ?? [];
  const failedOrders = (data as any)?.failedOrders ?? [];
  const fees = data?.fees ?? {
    platformFeePercent: 0,
    gatewayFeePercent: 2,
    note: "0% platform fee on all plans.",
  };

  // Filtered lists
  const filteredPayouts = payoutQueue.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.profileUsername.toLowerCase().includes(q) ||
      (p.status && p.status.toLowerCase().includes(q)) ||
      String(p.amountRupees).includes(q)
    );
  });

  const filteredSettings = pendingSettings.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.profileUsername.toLowerCase().includes(q) ||
      s.account_holder_name.toLowerCase().includes(q) ||
      (s.maskedBankAccount && s.maskedBankAccount.toLowerCase().includes(q)) ||
      (s.maskedUpiId && s.maskedUpiId.toLowerCase().includes(q)) ||
      s.status.toLowerCase().includes(q)
    );
  });

  const filteredRefunds = refundedOrders.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.profileUsername.toLowerCase().includes(q) ||
      r.productTitle.toLowerCase().includes(q) ||
      r.maskedBuyerEmail.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    );
  });

  const filteredFailed = failedOrders.filter((f: any) => {
    const q = search.toLowerCase();
    return (
      (f.profileUsername && f.profileUsername.toLowerCase().includes(q)) ||
      (f.productTitle && f.productTitle.toLowerCase().includes(q)) ||
      (f.razorpay_order_id && f.razorpay_order_id.toLowerCase().includes(q)) ||
      (f.razorpay_payment_id && f.razorpay_payment_id.toLowerCase().includes(q)) ||
      (f.maskedBuyerEmail && f.maskedBuyerEmail.toLowerCase().includes(q))
    );
  });

  const handleApproveSettings = async (settingsId: string) => {
    try {
      setIsSubmitting(true);
      await reviewSettingsFn({ data: { settingsId, status: "approved" } });
      toast.success("Payout settings approved.");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to approve settings.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkPayoutPaid = async (payoutId: string) => {
    try {
      setIsSubmitting(true);
      await processPayoutFn({ data: { payoutId, status: "paid" } });
      toast.success("Payout marked as paid.");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update payout.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRejectModal = (id: string, type: "payout" | "settings") => {
    setRejectTarget({ id, type });
    setRejectNote("");
    setRejectModalOpen(true);
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    try {
      setIsSubmitting(true);
      if (rejectTarget.type === "payout") {
        await processPayoutFn({
          data: {
            payoutId: rejectTarget.id,
            status: "rejected",
            note: rejectNote.trim() || undefined,
          },
        });
        toast.success("Payout request rejected.");
      } else {
        await reviewSettingsFn({
          data: {
            settingsId: rejectTarget.id,
            status: "rejected",
            note: rejectNote.trim() || undefined,
          },
        });
        toast.success("Payout settings rejected.");
      }
      setRejectModalOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Action failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-violet-primary" />
            Store & Payouts
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Review creator payout accounts, process payout transfers, and monitor digital store
            activity.
          </p>
        </div>
      </div>

      {/* Read-only Fee Display (G9 Spec) */}
      <div className="rounded-2xl border border-violet-border/60 bg-pale p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-violet-ink">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-violet-ink">Platform Fee Model</p>
              <p className="text-xs text-muted-foreground mt-0.5">{fees.note}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">QRslice Take</span>
              <span className="text-base font-extrabold text-foreground">
                {fees.platformFeePercent}%
              </span>
            </div>
            <div className="hidden sm:block h-8 w-px bg-border" />
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Payment Gateway
              </span>
              <span className="text-base font-extrabold text-foreground">
                ~{fees.gatewayFeePercent}%
              </span>
            </div>
            <div className="hidden sm:block h-8 w-px bg-border" />
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Creator Earnings
              </span>
              <span className="text-base font-extrabold text-emerald-600">Price − Gateway Fee</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("payouts")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "payouts"
                ? "bg-violet-ink text-white shadow-sm"
                : "bg-card text-muted-foreground hover:bg-pale border border-border"
            }`}
          >
            Payout Requests ({payoutQueue.filter((p) => p.status === "requested").length} pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "settings"
                ? "bg-violet-ink text-white shadow-sm"
                : "bg-card text-muted-foreground hover:bg-pale border border-border"
            }`}
          >
            Payout Settings ({pendingSettings.filter((s) => s.status === "pending").length} pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("refunds")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "refunds"
                ? "bg-violet-ink text-white shadow-sm"
                : "bg-card text-muted-foreground hover:bg-pale border border-border"
            }`}
          >
            Refunded Orders ({refundedOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("failed")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "failed"
                ? "bg-violet-ink text-white shadow-sm"
                : "bg-card text-muted-foreground hover:bg-pale border border-border"
            }`}
          >
            Failed / Pending &gt;1h ({failedOrders.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search store payouts and orders"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search creator, account, or ID..."
            className="h-9 pl-9 text-xs rounded-xl"
          />
        </div>
      </div>

      {/* Tab 1: Payout Requests Queue */}
      {activeTab === "payouts" && (
        <div className="space-y-3">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading payout requests...
            </div>
          ) : filteredPayouts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm font-semibold text-foreground">No payout requests found</p>
              <p className="text-xs text-muted-foreground mt-1">
                When creators request a balance withdrawal (min ₹500), it will appear here for
                review.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Method & Details</th>
                    <th className="px-4 py-3">Requested Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Note</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredPayouts.map((p) => (
                    <tr key={p.id} className="hover:bg-pale/30 transition-colors">
                      <td className="px-4 py-3.5">
                        <span className="font-bold text-foreground">@{p.profileUsername}</span>
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-foreground">
                        ₹{p.amountRupees.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-semibold text-foreground">
                            {p.payoutMethod === "upi" ? (
                              <span className="inline-flex items-center gap-1 text-violet-primary">
                                <Smartphone className="h-3 w-3" /> UPI
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-foreground">
                                <Building2 className="h-3 w-3" /> Bank
                              </span>
                            )}
                            <span className="text-[11px] text-muted-foreground">
                              ({p.payoutAccountHolder})
                            </span>
                          </div>
                          <div className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                            <span className="truncate max-w-[200px]" title={p.payoutDestination}>
                              {p.payoutDestination}
                            </span>
                            {p.payoutDestination && (
                              <button
                                type="button"
                                aria-label="Copy payout destination"
                                title="Copy account details"
                                onClick={() => {
                                  if (!p.payoutDestination) return;
                                  navigator.clipboard.writeText(p.payoutDestination);
                                  toast.success("Copied payout destination to clipboard");
                                }}
                                className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {new Date(p.requested_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={
                            p.status === "paid"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : p.status === "rejected"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground max-w-xs truncate">
                        {p.note || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        {p.status === "requested" && (
                          <>
                            <Button
                              size="sm"
                              disabled={isSubmitting}
                              onClick={() => handleMarkPayoutPaid(p.id)}
                              className="h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              Mark as Paid
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSubmitting}
                              onClick={() => openRejectModal(p.id, "payout")}
                              className="h-7 rounded-lg text-rose-600 hover:bg-rose-50 border-rose-200 text-[11px] font-bold"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Payout Settings Awaiting Review */}
      {activeTab === "settings" && (
        <div className="space-y-3">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading payout settings...
            </div>
          ) : filteredSettings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <CreditCard className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm font-semibold text-foreground">No payout settings submitted</p>
              <p className="text-xs text-muted-foreground mt-1">
                When creators submit bank or UPI details for their storefront, they will appear
                here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Account Holder</th>
                    <th className="px-4 py-3">Masked Details</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSettings.map((s) => (
                    <tr key={s.id} className="hover:bg-pale/30 transition-colors">
                      <td className="px-4 py-3.5">
                        <span className="font-bold text-foreground">@{s.profileUsername}</span>
                      </td>
                      <td className="px-4 py-3.5 uppercase font-bold text-muted-foreground">
                        {s.method === "upi" ? (
                          <span className="inline-flex items-center gap-1 text-violet-primary">
                            <Smartphone className="h-3.5 w-3.5" /> UPI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-foreground">
                            <Building2 className="h-3.5 w-3.5" /> Bank
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {s.account_holder_name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-muted-foreground">
                        {s.method === "upi" ? s.maskedUpiId : `${s.maskedBankAccount} (${s.ifsc})`}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={
                            s.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : s.status === "rejected"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                          }
                        >
                          {s.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {new Date(s.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        {s.status !== "approved" && (
                          <Button
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => handleApproveSettings(s.id)}
                            className="h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Approve
                          </Button>
                        )}
                        {s.status !== "rejected" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSubmitting}
                            onClick={() => openRejectModal(s.id, "settings")}
                            className="h-7 rounded-lg text-rose-600 hover:bg-rose-50 border-rose-200 text-[11px] font-bold"
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Reject
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Refunded Orders */}
      {activeTab === "refunds" && (
        <div className="space-y-3">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading refunded orders...
            </div>
          ) : filteredRefunds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <RotateCcw className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm font-semibold text-foreground">No refunded orders</p>
              <p className="text-xs text-muted-foreground mt-1">
                Any refunded store purchases will be logged here with download tokens revoked.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRefunds.map((r) => (
                    <tr key={r.id} className="hover:bg-pale/30 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-muted-foreground">
                        {r.id.slice(0, 8)}...
                      </td>
                      <td className="px-4 py-3.5 font-bold text-foreground">{r.productTitle}</td>
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        @{r.profileUsername}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-muted-foreground">
                        {r.maskedBuyerEmail}
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-foreground">
                        ₹{r.amount_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Failed / Pending >1h Orders */}
      {activeTab === "failed" && (
        <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="border-b border-border bg-pale px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-foreground">
                Orders Stuck in Pending (&gt; 1 hour)
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Orders created where payment was either abandoned or failed verification. Never
                fulfilled.
              </p>
            </div>
            <div className="text-xs font-semibold text-muted-foreground">
              Total: {filteredFailed.length}
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading pending orders...
            </div>
          ) : filteredFailed.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-foreground">No stuck or unverified orders</p>
              <p className="text-xs text-muted-foreground mt-1">
                All initiated orders were either completed promptly or discarded cleanly.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/20 font-bold text-foreground">
                    <th className="px-4 py-3">Order / Gateway ID</th>
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">Buyer Email</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredFailed.map((f: any) => (
                    <tr key={f.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-ink font-semibold">
                          {f.id.slice(0, 8)}...
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {f.razorpay_order_id || "No gateway ID"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-muted-foreground">
                        {f.razorpay_payment_id || "Not captured"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {f.productTitle}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">@{f.profileUsername}</td>
                      <td className="px-4 py-3.5 font-mono text-muted-foreground">
                        {f.maskedBuyerEmail}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-ink">
                        ₹{f.amount_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-500/10 text-amber-700 border border-amber-500/20">
                          <Clock className="h-3 w-3" />
                          Pending &gt;1h
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {new Date(f.created_at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Reject Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {rejectTarget?.type === "payout" ? "Reject Payout Request" : "Reject Payout Settings"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-xs text-muted-foreground">
              Please enter an optional note explaining why this is being rejected. This note will be
              visible to the creator.
            </p>
            <div>
              <label
                htmlFor="reject-payout-note"
                className="text-xs font-semibold text-foreground block mb-1"
              >
                Rejection Note (Optional)
              </label>
              <Input
                id="reject-payout-note"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="e.g. IFSC code mismatch or invalid account details"
                className="text-xs rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setRejectModalOpen(false)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={confirmReject}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
