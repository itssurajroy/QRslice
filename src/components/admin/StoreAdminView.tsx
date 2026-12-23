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
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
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
  const [paidTarget, setPaidTarget] = useState<{
    id: string;
    username: string;
    amountRupees: number;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approveTarget, setApproveTarget] = useState<{
    id: string;
    username: string;
  } | null>(null);
  const [payoutsPage, setPayoutsPage] = useState(1);
  const [settingsPage, setSettingsPage] = useState(1);
  const [refundsPage, setRefundsPage] = useState(1);
  const [failedPage, setFailedPage] = useState(1);

  // retry: false so a failed request surfaces the error state immediately
  // instead of leaving every tab stuck on its loading message.
  const { data, isPending, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["admin", "store"],
    queryFn: async () => {
      return await fetchAdminStoreData();
    },
    retry: false,
  });
  // Full error state only when there is nothing to show; a failed refetch
  // keeps the last good data visible behind a banner instead.
  const showError = isError && !data;
  const showStaleError = isError && Boolean(data);
  const countsUnavailable = isPending || showError;

  const resetPages = () => {
    setPayoutsPage(1);
    setSettingsPage(1);
    setRefundsPage(1);
    setFailedPage(1);
  };
  const handleClearSearch = () => {
    setSearch("");
    resetPages();
  };

  const payoutQueue = data?.payoutQueue ?? [];
  const pendingSettings = data?.pendingSettings ?? [];
  const refundedOrders = data?.refundedOrders ?? [];
  const failedOrders = (data as any)?.failedOrders ?? [];
  const fees = data?.fees ?? null;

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

  const pagedPayouts = paginate(filteredPayouts, payoutsPage);
  const pagedSettings = paginate(filteredSettings, settingsPage);
  const pagedRefunds = paginate(filteredRefunds, refundsPage);
  const pagedFailed = paginate(filteredFailed, failedPage);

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

      {/* Read-only Fee Display (G9 Spec) */}
      <div className="rounded-2xl border border-violet-border/60 bg-pale p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-violet-ink">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-violet-ink">Platform Fee Model</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {countsUnavailable || !fees
                  ? "Fee details unavailable until store data loads."
                  : fees.note}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">QRslice Take</span>
              <span className="text-base font-extrabold text-foreground">
                {countsUnavailable || !fees ? "—" : `${fees.platformFeePercent}%`}
              </span>
            </div>
            <div className="hidden sm:block h-9 w-px bg-border" />
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Payment Gateway
              </span>
              <span className="text-base font-extrabold text-foreground">
                {countsUnavailable || !fees ? "—" : `~${fees.gatewayFeePercent}%`}
              </span>
            </div>
            <div className="hidden sm:block h-9 w-px bg-border" />
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Creator Earnings
              </span>
              <span className="text-base font-extrabold text-emerald-800">
                {countsUnavailable || !fees ? "—" : "Price − Gateway Fee"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div
          className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Store sections"
        >
          <button
            type="button"
            aria-pressed={activeTab === "payouts"}
            onClick={() => setActiveTab("payouts")}
            className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
              activeTab === "payouts"
                ? "border-transparent bg-[#17142B] text-white shadow-sm"
                : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
            }`}
          >
            Payout Requests (
            {countsUnavailable
              ? "—"
              : `${payoutQueue.filter((p) => p.status === "requested").length} pending`}
            )
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "settings"}
            onClick={() => setActiveTab("settings")}
            className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
              activeTab === "settings"
                ? "border-transparent bg-[#17142B] text-white shadow-sm"
                : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
            }`}
          >
            Payout Settings (
            {countsUnavailable
              ? "—"
              : `${pendingSettings.filter((s) => s.status === "pending").length} pending`}
            )
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "refunds"}
            onClick={() => setActiveTab("refunds")}
            className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
              activeTab === "refunds"
                ? "border-transparent bg-[#17142B] text-white shadow-sm"
                : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
            }`}
          >
            Refunded Orders ({countsUnavailable ? "—" : refundedOrders.length})
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "failed"}
            onClick={() => setActiveTab("failed")}
            className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 ${
              activeTab === "failed"
                ? "border-transparent bg-[#17142B] text-white shadow-sm"
                : "border-border bg-card text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
            }`}
          >
            Failed / Pending &gt;1h ({countsUnavailable ? "—" : failedOrders.length})
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search store payouts and orders"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPages();
            }}
            placeholder="Search creator, account, or ID..."
            className="h-11 rounded-xl pl-9 text-sm"
          />
        </div>
      </div>

      {/* Tab 1: Payout Requests Queue */}
      {activeTab === "payouts" && (
        <div className="space-y-3">
          {isPending ? (
            <LoadingState label="Loading payout requests..." />
          ) : showError ? (
            <QueryErrorState
              title="Could not load payout requests"
              error={error}
              isFetching={isFetching}
              onRetry={() => void refetch()}
            />
          ) : filteredPayouts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center sm:p-12">
              <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-violet-400" aria-hidden />
              <p className="text-sm font-semibold text-foreground">No payout requests found</p>
              <p className="text-xs text-muted-foreground mt-1">
                When creators request a balance withdrawal (min ₹500), it will appear here for
                review.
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
            <>
              <div className="space-y-3 md:hidden">
                {pagedPayouts.pageItems.map((p) => (
                  <article
                    key={p.id}
                    className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        @{p.profileUsername}
                      </span>
                      <span className="text-sm font-black tabular-nums text-[#4328D9]">
                        ₹{p.amountRupees.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#4B4763]">
                      <span className="capitalize">{p.status}</span>
                      <span>{new Date(p.requested_at).toLocaleDateString("en-IN")}</span>
                    </div>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Creator
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Method & Details
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Requested Date
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Note
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedPayouts.pageItems.map((p) => (
                      <tr key={p.id} className="hover:bg-pale/30 transition-colors">
                        <td className="px-4 py-3.5">
                          <span className="font-bold text-foreground">@{p.profileUsername}</span>
                        </td>
                        <td className="px-4 py-3.5 font-extrabold tabular-nums text-foreground">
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
                              <span className="text-xs text-muted-foreground">
                                ({p.payoutAccountHolder})
                              </span>
                            </div>
                            <div className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                              <span className="truncate max-w-[200px]" title={p.payoutDestination}>
                                {p.payoutDestination}
                              </span>
                              {p.payoutDestination && (
                                <button
                                  type="button"
                                  aria-label={`Copy payout destination for @${p.profileUsername}`}
                                  title="Copy account details"
                                  onClick={() => {
                                    if (!p.payoutDestination) return;
                                    navigator.clipboard.writeText(p.payoutDestination);
                                    toast.success("Copied payout destination to clipboard");
                                  }}
                                  className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                                >
                                  <Copy className="h-3.5 w-3.5" aria-hidden />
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
                            <span className="capitalize">{p.status}</span>
                          </Badge>
                        </td>
                        <td
                          className="px-4 py-3.5 text-muted-foreground max-w-xs truncate"
                          title={p.note || undefined}
                        >
                          {p.note || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2">
                          {p.status === "requested" && (
                            <>
                              <Button
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() =>
                                  setPaidTarget({
                                    id: p.id,
                                    username: p.profileUsername,
                                    amountRupees: p.amountRupees,
                                  })
                                }
                                className="min-h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Mark as Paid
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSubmitting}
                                onClick={() => openRejectModal(p.id, "payout")}
                                className="min-h-11 rounded-lg text-rose-700 hover:bg-rose-50 border-rose-200 text-xs font-bold"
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
            </>
          )}
          {!isPending && !showError && filteredPayouts.length > 0 && (
            <PaginationControls
              page={pagedPayouts.safePage}
              totalPages={pagedPayouts.totalPages}
              total={filteredPayouts.length}
              label="payout requests"
              onPageChange={setPayoutsPage}
            />
          )}
        </div>
      )}

      {/* Tab 2: Payout Settings Awaiting Review */}
      {activeTab === "settings" && (
        <div className="space-y-3">
          {isPending ? (
            <LoadingState label="Loading payout settings..." />
          ) : showError ? (
            <QueryErrorState
              title="Could not load payout settings"
              error={error}
              isFetching={isFetching}
              onRetry={() => void refetch()}
            />
          ) : filteredSettings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center sm:p-12">
              <CreditCard className="mx-auto mb-2 h-8 w-8 text-violet-400" aria-hidden />
              <p className="text-sm font-semibold text-foreground">No payout settings submitted</p>
              <p className="text-xs text-muted-foreground mt-1">
                When creators submit bank or UPI details for their storefront, they will appear
                here.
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
            <>
              <div className="space-y-3 md:hidden">
                {pagedSettings.pageItems.map((s) => (
                  <article
                    key={s.id}
                    className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#17142B]">
                        @{s.profileUsername}
                      </span>
                      <span className="rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4328D9] uppercase">
                        {s.method}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B4763]">{s.status}</p>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Creator
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Method
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Account Holder
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Masked Details
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Submitted
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedSettings.pageItems.map((s) => (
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
                          {s.method === "upi"
                            ? s.maskedUpiId
                            : `${s.maskedBankAccount} (${s.ifsc})`}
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
                              onClick={() =>
                                setApproveTarget({ id: s.id, username: s.profileUsername })
                              }
                              className="min-h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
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
                              className="min-h-11 rounded-lg text-rose-700 hover:bg-rose-50 border-rose-200 text-xs font-bold"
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
            </>
          )}
          {!isPending && !showError && filteredSettings.length > 0 && (
            <PaginationControls
              page={pagedSettings.safePage}
              totalPages={pagedSettings.totalPages}
              total={filteredSettings.length}
              label="payout settings"
              onPageChange={setSettingsPage}
            />
          )}
        </div>
      )}

      {/* Tab 3: Refunded Orders */}
      {activeTab === "refunds" && (
        <div className="space-y-3">
          {isPending ? (
            <LoadingState label="Loading refunded orders..." />
          ) : showError ? (
            <QueryErrorState
              title="Could not load refunded orders"
              error={error}
              isFetching={isFetching}
              onRetry={() => void refetch()}
            />
          ) : filteredRefunds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center sm:p-12">
              <RotateCcw className="mx-auto mb-2 h-8 w-8 text-violet-400" aria-hidden />
              <p className="text-sm font-semibold text-foreground">No refunded orders</p>
              <p className="text-xs text-muted-foreground mt-1">
                Any refunded store purchases will be logged here with download tokens revoked.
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
            <>
              <div className="space-y-3 md:hidden">
                {pagedRefunds.pageItems.map((r) => (
                  <article
                    key={r.id}
                    className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#4B4763]">
                        {r.id.slice(0, 8)}...
                      </span>
                      <span className="text-sm font-extrabold text-[#17142B]">
                        @{r.profileUsername}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#17142B]">{r.productTitle}</p>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Order ID
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Product
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Creator
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Buyer
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedRefunds.pageItems.map((r) => (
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
                        <td className="px-4 py-3.5 font-extrabold tabular-nums text-foreground">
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
            </>
          )}
          {!isPending && !showError && filteredRefunds.length > 0 && (
            <PaginationControls
              page={pagedRefunds.safePage}
              totalPages={pagedRefunds.totalPages}
              total={filteredRefunds.length}
              label="refunded orders"
              onPageChange={setRefundsPage}
            />
          )}
        </div>
      )}

      {/* Tab 4: Failed / Pending >1h Orders */}
      {activeTab === "failed" && (
        <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-pale px-4 py-4 sm:px-6">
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
              Total: {countsUnavailable ? "—" : filteredFailed.length}
            </div>
          </div>

          {isPending ? (
            <LoadingState label="Loading pending orders..." />
          ) : showError ? (
            <QueryErrorState
              title="Could not load pending orders"
              error={error}
              isFetching={isFetching}
              onRetry={() => void refetch()}
            />
          ) : filteredFailed.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-foreground">No stuck or unverified orders</p>
              <p className="text-xs text-muted-foreground mt-1">
                All initiated orders were either completed promptly or discarded cleanly.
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
            <>
              <div className="space-y-3 md:hidden">
                {pagedFailed.pageItems.map((f: any) => (
                  <article
                    key={f.id}
                    className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#17142B]">
                        {f.id.slice(0, 8)}...
                      </span>
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 capitalize">
                        {f.status || "failed"}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[11px] text-[#4B4763]">
                      {f.razorpay_order_id || "No gateway ID"}
                    </p>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-pale/50 font-bold text-muted-foreground">
                      <th scope="col" className="px-4 py-3">
                        Order / Gateway ID
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Payment ID
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Product
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Creator
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Buyer Email
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedFailed.pageItems.map((f: any) => (
                      <tr key={f.id} className="transition-colors hover:bg-pale/30">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-ink font-semibold">
                            {f.id.slice(0, 8)}...
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono">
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
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold capitalize text-amber-800">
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
            </>
          )}
          {!isPending && !showError && filteredFailed.length > 0 && (
            <PaginationControls
              page={pagedFailed.safePage}
              totalPages={pagedFailed.totalPages}
              total={filteredFailed.length}
              label="pending orders"
              onPageChange={setFailedPage}
            />
          )}
        </div>
      )}

      {/* Mark as Paid Confirmation Modal */}
      <Dialog
        open={paidTarget !== null}
        onOpenChange={(open) => !open && !isSubmitting && setPaidTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-3xl max-w-md rounded-3xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold text-foreground">
              Confirm Payout as Paid
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Mark the payout of{" "}
            <strong className="text-foreground">
              ₹{paidTarget?.amountRupees.toLocaleString("en-IN")}
            </strong>{" "}
            to <strong className="text-foreground">@{paidTarget?.username}</strong> as paid? Only
            confirm after the transfer has actually been sent. This does not send any money.
          </p>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setPaidTarget(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmitting || !paidTarget}
              onClick={async () => {
                if (!paidTarget) return;
                await handleMarkPayoutPaid(paidTarget.id);
                setPaidTarget(null);
              }}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
            >
              Confirm Paid
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      {/* Approve payout settings confirmation */}
      <Dialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && !isSubmitting && setApproveTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-3xl max-w-md rounded-3xl">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-lg font-bold text-foreground">
              Approve payout settings?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Approve the payout account submitted by{" "}
            <strong className="text-foreground">@{approveTarget?.username}</strong>? They will be
            able to request payouts to this account.
          </p>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setApproveTarget(null)}
              className="min-h-11 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              disabled={isSubmitting || !approveTarget}
              onClick={async () => {
                if (!approveTarget) return;
                await handleApproveSettings(approveTarget.id);
                setApproveTarget(null);
              }}
              className="min-h-11 rounded-xl bg-emerald-700 font-bold text-white hover:bg-emerald-800"
            >
              {isSubmitting ? "Approving..." : "Confirm Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-3xl max-w-md rounded-3xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold text-foreground">
              {rejectTarget?.type === "payout" ? "Reject Payout Request" : "Reject Payout Settings"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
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
                className="rounded-xl text-sm"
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
              className="rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold"
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
