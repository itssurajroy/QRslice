import { panelHead } from "@/lib/metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
  Package,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  Copy,
  Tag,
  CreditCard,
  Building,
  RotateCcw,
  FileText,
  Upload,
  Loader2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { productsQuery, useDash, useProfile, SAVE_ERROR } from "@/lib/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Field } from "@/components/AuthShell";
import { downloadCsv } from "@/lib/csv";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  uploadImage,
  uploadProductFile,
  MAX_PRODUCT_FILE_MB,
  MAX_PRODUCT_FILE_BYTES,
} from "@/lib/upload";
import type { Product, ProductFile, DiscountCode, PayoutSettings } from "@/lib/types";
import { canUse } from "@/lib/access";
import { checkAccess } from "@/lib/admin";
import { PlanLock } from "@/components/dashboard/PlanLock";
import {
  getPayoutSettings,
  savePayoutSettings,
  saveStoreProduct,
  deleteStoreProduct,
  getStoreOrdersAndBalance,
  requestStorePayout,
  refundStoreOrder,
  saveDiscountCode,
  deleteDiscountCode,
  generateProductSlug,
} from "@/lib/store.functions";

export const Route = createFileRoute("/_authenticated/dashboard/store")({
  head: () => panelHead("Store", "Manage your QRslice digital store."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: Store,
});

function Store() {
  const profile = useProfile();
  const access = useQuery({ queryKey: ["account-access"], queryFn: () => checkAccess() });
  const isAdmin = Boolean(access.data?.admin);
  return canUse(profile.plan, "store", isAdmin) ? (
    <PaidStore />
  ) : (
    <PlanLock
      title="Creator Store"
      feature="store"
      description="Sell digital downloads with zero transaction fees."
      requiredPlan="pro"
    />
  );
}

export function PaidStore() {
  const profile = useProfile();
  const qc = useQueryClient();
  const { flashSaved } = useDash();

  const [activeTab, setActiveTab] = useState<
    "products" | "orders" | "balance" | "payout_settings" | "discounts"
  >("products");

  // 1. Fetch products
  const products = useQuery({
    queryKey: ["products", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, files:product_files(*)")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as (Product & { files?: ProductFile[] })[];
    },
  });

  // 2. Fetch payout settings
  const payoutSettings = useQuery({
    queryKey: ["payout_settings", profile.id],
    queryFn: async () => {
      return await getPayoutSettings({ data: { profileId: profile.id } });
    },
  });

  // 3. Fetch orders & balance
  const ordersBalance = useQuery({
    queryKey: ["orders_balance", profile.id],
    queryFn: async () => {
      return await getStoreOrdersAndBalance({ data: { profileId: profile.id } });
    },
  });

  // 4. Fetch discount codes
  const discountCodes = useQuery({
    queryKey: ["discount_codes", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DiscountCode[];
    },
  });

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productFilesList, setProductFilesList] = useState<
    {
      id?: string;
      fileName: string;
      storagePath: string;
      sizeBytes?: number;
      mimeType?: string;
      position?: number;
    }[]
  >([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [productSaving, setProductSaving] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  // Payout Settings Form state
  const [payoutFormMethod, setPayoutFormMethod] = useState<"bank" | "upi">("upi");
  const [payoutAccountType, setPayoutAccountType] = useState<"individual" | "business">(
    "individual",
  );
  const [payoutHolderName, setPayoutHolderName] = useState("");
  const [payoutBankNumber, setPayoutBankNumber] = useState("");
  const [payoutIfsc, setPayoutIfsc] = useState("");
  const [payoutUpiId, setPayoutUpiId] = useState("");
  const [payoutSaving, setPayoutSaving] = useState(false);

  // Refund Order Dialog state
  const [refundingOrder, setRefundingOrder] = useState<{
    id: string;
    amount: number;
    title: string;
  } | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundingBusy, setRefundingBusy] = useState(false);

  // Payout Request state
  const [payoutRequestBusy, setPayoutRequestBusy] = useState(false);

  // Discount Code Modal state
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [deletingDiscount, setDeletingDiscount] = useState<{ id: string; code: string } | null>(
    null,
  );
  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [discountPercentInput, setDiscountPercentInput] = useState(20);
  const [discountMaxRedemptions, setDiscountMaxRedemptions] = useState<number | "">("");
  const [discountSaving, setDiscountSaving] = useState(false);

  const isPayoutApproved = payoutSettings.data?.status === "approved";
  const hasPayoutSettings = Boolean(payoutSettings.data);

  // Sync saved payout settings into form fields (never prefill masked secret values)
  useEffect(() => {
    if (payoutSettings.data) {
      setPayoutHolderName(payoutSettings.data.account_holder_name || "");
      setPayoutAccountType(
        payoutSettings.data.account_type === "business" ? "business" : "individual",
      );
      setPayoutFormMethod(payoutSettings.data.method === "bank" ? "bank" : "upi");
      setPayoutUpiId("");
      setPayoutBankNumber("");
      setPayoutIfsc(payoutSettings.data.method === "bank" ? payoutSettings.data.ifsc || "" : "");
    }
  }, [payoutSettings.data]);

  // Export CSV
  function handleExportOrdersCsv() {
    if (!ordersBalance.data?.orders?.length) {
      toast.error("No orders to export.");
      return;
    }
    const rows = [
      [
        "Order ID",
        "Buyer Email",
        "Product",
        "Amount Paid (INR)",
        "Gateway Fee (INR)",
        "Creator Net (INR)",
        "Date",
        "Status",
      ],
      ...ordersBalance.data.orders.map((o) => [
        o.id,
        o.maskedBuyerEmail,
        o.productTitle,
        o.amount_inr,
        o.gateway_fee_inr ?? "",
        o.creator_amount_inr ?? "",
        new Date(o.created_at).toISOString(),
        o.status,
      ]),
    ];
    downloadCsv(`qrslice-orders-${profile.username}.csv`, rows);
    toast.success("Orders CSV exported");
  }

  // Handle Cover Upload
  async function handleCoverUpload(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Cover image must be under 2 MB.");
      return;
    }
    setUploadingCover(true);
    try {
      const url = await uploadImage(file, "products", 1000);
      setEditingProduct((prev) => ({ ...prev, cover_url: url, image_url: url }));
      toast.success("Cover image uploaded");
    } catch {
      toast.error("Failed to upload cover image");
    } finally {
      setUploadingCover(false);
    }
  }

  // Handle Product File Upload (Private storage)
  async function handleFileUpload(file: File) {
    if (file.size > MAX_PRODUCT_FILE_BYTES) {
      toast.error(`Each product file must be ${MAX_PRODUCT_FILE_MB} MB or smaller.`);
      return;
    }
    setUploadingFile(true);
    try {
      const path = await uploadProductFile(file);
      setProductFilesList((prev) => [
        ...prev,
        {
          fileName: file.name,
          storagePath: path,
          sizeBytes: file.size,
          mimeType: file.type || "application/octet-stream",
          position: prev.length,
        },
      ]);
      toast.success(`Attached file: ${file.name}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload product file");
    } finally {
      setUploadingFile(false);
    }
  }

  function moveProductFile(index: number, direction: -1 | 1) {
    setProductFilesList((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const currentItem = next[index];
      const targetItem = next[target];
      if (!currentItem || !targetItem) return prev;
      next[index] = targetItem;
      next[target] = currentItem;
      return next.map((item, idx) => ({ ...item, position: idx }));
    });
  }

  // Save Product
  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct?.title?.trim()) {
      toast.error("Please enter a product title.");
      return;
    }

    setProductSaving(true);
    try {
      await saveStoreProduct({
        data: {
          id: editingProduct.id,
          profileId: profile.id,
          title: editingProduct.title.trim(),
          slug: editingProduct.slug || undefined,
          coverUrl: editingProduct.cover_url || editingProduct.image_url,
          summary: editingProduct.summary,
          description: editingProduct.description || "",
          priceInr: editingProduct.price_inr ?? 99,
          payWhatYouWant: editingProduct.pay_what_you_want,
          minPriceInr: editingProduct.min_price_inr,
          suggestedPriceInr: editingProduct.suggested_price_inr,
          status: (editingProduct.status as "draft" | "published" | "disabled") || "published",
          files: productFilesList.map((f, idx) => ({
            ...f,
            position: idx,
          })),
        },
      });

      await qc.invalidateQueries({ queryKey: ["products", profile.id] });
      setProductModalOpen(false);
      setEditingProduct(null);
      setProductFilesList([]);
      toast.success("Product saved successfully.");
      flashSaved();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : SAVE_ERROR;
      toast.error(msg);
    } finally {
      setProductSaving(false);
    }
  }

  // Delete Product
  async function handleDeleteProduct() {
    if (!deletingProduct) return;
    try {
      await deleteStoreProduct({
        data: { productId: deletingProduct.id, profileId: profile.id },
      });
      await qc.invalidateQueries({ queryKey: ["products", profile.id] });
      setDeletingProduct(null);
      toast.success("Product deleted.");
      flashSaved();
    } catch {
      toast.error("Failed to delete product.");
    }
  }

  // Save Payout Settings
  async function handleSavePayoutSettings(e: React.FormEvent) {
    e.preventDefault();
    if (payoutFormMethod === "upi" && /[•*]/.test(payoutUpiId)) {
      toast.error("Please enter your full unmasked UPI ID.");
      return;
    }
    if (payoutFormMethod === "bank" && /[•*]/.test(payoutBankNumber)) {
      toast.error("Please enter your full unmasked bank account number.");
      return;
    }
    setPayoutSaving(true);
    try {
      await savePayoutSettings({
        data: {
          profileId: profile.id,
          accountType: payoutAccountType,
          method: payoutFormMethod,
          accountHolderName: payoutHolderName,
          bankAccountNumber: payoutFormMethod === "bank" ? payoutBankNumber : undefined,
          ifsc: payoutFormMethod === "bank" ? payoutIfsc : undefined,
          upiId: payoutFormMethod === "upi" ? payoutUpiId : undefined,
        },
      });

      await qc.invalidateQueries({ queryKey: ["payout_settings", profile.id] });
      toast.success("Payout details saved. Status is now Pending Review.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save payout settings.");
    } finally {
      setPayoutSaving(false);
    }
  }

  // Request Payout
  async function handleRequestPayout() {
    setPayoutRequestBusy(true);
    try {
      const res = await requestStorePayout({ data: { profileId: profile.id } });
      toast.success(`Payout of ₹${res.amountInr} requested. QRslice will review and process.`);
      await qc.invalidateQueries({ queryKey: ["orders_balance", profile.id] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not request payout.");
    } finally {
      setPayoutRequestBusy(false);
    }
  }

  // Refund Order
  async function handleRefundOrder() {
    if (!refundingOrder) return;
    setRefundingBusy(true);
    try {
      await refundStoreOrder({
        data: {
          orderId: refundingOrder.id,
          profileId: profile.id,
          reason: refundReason || "Customer refund",
        },
      });
      toast.success("Order refunded. Download access revoked.");
      await qc.invalidateQueries({ queryKey: ["orders_balance", profile.id] });
      setRefundingOrder(null);
      setRefundReason("");
    } catch {
      toast.error("Failed to process refund.");
    } finally {
      setRefundingBusy(false);
    }
  }

  // Save Discount Code
  async function handleSaveDiscount(e: React.FormEvent) {
    e.preventDefault();
    if (!discountCodeInput.trim()) return;
    setDiscountSaving(true);
    try {
      await saveDiscountCode({
        data: {
          profileId: profile.id,
          code: discountCodeInput.trim(),
          percentOff: discountPercentInput,
          maxRedemptions: discountMaxRedemptions ? Number(discountMaxRedemptions) : null,
        },
      });
      await qc.invalidateQueries({ queryKey: ["discount_codes", profile.id] });
      setDiscountModalOpen(false);
      setDiscountCodeInput("");
      setDiscountPercentInput(20);
      setDiscountMaxRedemptions("");
      toast.success("Discount code created");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save discount code.");
    } finally {
      setDiscountSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex rounded-full bg-[#EEEAFE] px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-[#4328D9]">
          Store · Pro
        </span>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-[#17142B] sm:text-3xl">
          Creator Store
        </h1>
        <p className="mt-1 text-sm font-medium text-[#6B6584]">
          Sell digital downloads with 0% platform fees. Payout details must be approved before you
          can publish.
        </p>
      </div>

      {/* Monetization Overview Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="min-w-0 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_45px_rgba(67,40,217,0.10)] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Total Sales Revenue</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {ordersBalance.isLoading
              ? "…"
              : ordersBalance.isError
                ? "—"
                : `₹${(ordersBalance.data?.totalRevenueInr ?? 0).toLocaleString("en-IN")}`}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            0% platform fee • Only gateway ~2% applies
          </p>
        </div>

        <div className="min-w-0 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_45px_rgba(67,40,217,0.10)] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Completed Orders</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {ordersBalance.isLoading
              ? "…"
              : ordersBalance.isError
                ? "—"
                : (ordersBalance.data?.totalSalesCount ?? 0).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Verified digital file downloads delivered
          </p>
        </div>

        <div className="min-w-0 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_45px_rgba(67,40,217,0.10)] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Available Payout</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#5738F5]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {ordersBalance.isLoading
              ? "…"
              : ordersBalance.isError
                ? "—"
                : `₹${(ordersBalance.data?.availableBalanceInr ?? 0).toLocaleString("en-IN")}`}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {ordersBalance.isLoading
              ? "Loading balance…"
              : ordersBalance.isError
                ? "Balance unavailable right now"
                : `Pending 7-day reserve: ₹${(ordersBalance.data?.pendingBalanceInr ?? 0).toLocaleString("en-IN")}`}
          </p>
        </div>
      </div>

      {/* Payout setup banner: only after the real status has loaded */}
      {payoutSettings.isLoading ? (
        <Skeleton className="h-20 w-full rounded-[1.75rem]" />
      ) : payoutSettings.isError ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-[1.75rem] border border-[#DDD6FE] bg-[#EEEAFE]/60 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-extrabold text-[#17142B]">
              Couldn&rsquo;t load payout status
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#6B6584]">
              Adding products is paused until we can verify your payout setup. Nothing is lost.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 rounded-full border-[#C9BFFB] bg-white font-extrabold text-[#4328D9]"
            onClick={() => payoutSettings.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        !isPayoutApproved && (
          <div className="rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE]/60 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-[#4328D9] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-sm text-ink">
                  Payout setup required before publishing products
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  You must add payout details before you can publish a product for sale. Payouts are
                  reviewed by QRslice before your first payout.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setActiveTab("payout_settings")}
              className="rounded-xl font-bold shrink-0 bg-[#5738F5] hover:bg-[#4328D9] text-white"
            >
              {hasPayoutSettings ? "View Payout Status" : "Add Payout Details"}
            </Button>
          </div>
        )
      )}

      {/* Store Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div
          className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
          role="tablist"
          aria-label="Store sections"
        >
          {[
            { id: "products", label: "Products", count: products.data?.length },
            { id: "orders", label: "Orders & Sales", count: ordersBalance.data?.orders?.length },
            { id: "balance", label: "Balance & Payouts" },
            { id: "payout_settings", label: "Payout Settings", badge: payoutSettings.data?.status },
            { id: "discounts", label: "Discount Codes", count: discountCodes.data?.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-xs font-extrabold transition ${
                activeTab === tab.id
                  ? "bg-[#5738F5] text-white shadow-md shadow-[#5738F5]/25"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10 dark:bg-white/20">
                  {tab.count}
                </span>
              )}
              {tab.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                    tab.badge === "approved"
                      ? "bg-[#EEEAFE] text-[#4328D9]"
                      : "bg-[#EEEAFE] text-[#17142B]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Action Button for current tab */}
        {activeTab === "products" &&
          (payoutSettings.isLoading || payoutSettings.isError ? (
            <Button
              size="sm"
              disabled
              className="rounded-full font-extrabold"
              title="Payout status must load before adding products"
            >
              <ShieldAlert className="h-4 w-4" />
              {payoutSettings.isLoading ? "Checking payout status…" : "Payout status unavailable"}
            </Button>
          ) : isPayoutApproved ? (
            <Button
              onClick={() => {
                setSlugManuallyEdited(false);
                setEditingProduct({
                  title: "",
                  price_inr: 99,
                  status: "published",
                  pay_what_you_want: false,
                });
                setProductFilesList([]);
                setProductModalOpen(true);
              }}
              size="sm"
              className="rounded-xl font-bold gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          ) : (
            <Button
              onClick={() => setActiveTab("payout_settings")}
              size="sm"
              variant="outline"
              className="rounded-xl font-bold gap-1.5 border-[#C9BFFB] text-[#4328D9] hover:bg-[#EEEAFE]"
            >
              <ShieldAlert className="h-4 w-4" />
              Add payout details to start selling
            </Button>
          ))}

        {activeTab === "orders" && (
          <Button
            onClick={handleExportOrdersCsv}
            size="sm"
            variant="outline"
            className="rounded-xl font-bold gap-1.5"
          >
            <Download className="h-4 w-4" />
            Export Orders (CSV)
          </Button>
        )}

        {activeTab === "discounts" && (
          <Button
            type="button"
            onClick={() => {
              setDiscountCodeInput("");
              setDiscountPercentInput(20);
              setDiscountMaxRedemptions("");
              setDiscountModalOpen(true);
            }}
            size="sm"
            className="rounded-xl font-bold gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Create Code
          </Button>
        )}
      </div>

      {/* TAB 1: Products */}
      {activeTab === "products" && (
        <div className="space-y-4">
          {products.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-56 rounded-[1.75rem]" />
              <Skeleton className="h-56 rounded-[1.75rem]" />
              <Skeleton className="h-56 rounded-[1.75rem]" />
            </div>
          ) : products.isError ? (
            <div className="rounded-[1.75rem] border border-dashed border-[#C9BFFB] bg-white p-10 text-center">
              <p className="font-extrabold text-[#17142B]">Couldn&rsquo;t load your products</p>
              <p className="mt-1 text-xs font-medium text-[#6B6584]">
                Your products are not deleted — this is a loading problem.
              </p>
              <Button
                variant="outline"
                className="mt-3 rounded-full font-bold"
                onClick={() => products.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : products.data?.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border p-12 text-center bg-card space-y-3">
              <Package className="h-10 w-10 text-muted-foreground mx-auto" />
              <div className="space-y-1">
                <h2 className="font-bold text-base text-ink">No digital products yet</h2>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Sell PDF guides, presets, music tracks, digital templates, or downloadable
                  toolkits with instant delivery.
                </p>
              </div>
              <div className="pt-2">
                {isPayoutApproved ? (
                  <Button
                    onClick={() => {
                      setSlugManuallyEdited(false);
                      setEditingProduct({
                        title: "",
                        price_inr: 99,
                        status: "published",
                        pay_what_you_want: false,
                      });
                      setProductFilesList([]);
                      setProductModalOpen(true);
                    }}
                    className="rounded-xl font-bold"
                  >
                    Add your first product
                  </Button>
                ) : (
                  <Button
                    onClick={() => setActiveTab("payout_settings")}
                    className="rounded-xl font-bold bg-[#5738F5] hover:bg-[#4328D9] text-white"
                  >
                    Add payout details to start selling
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.data?.map((p) => {
                const slug = p.slug || generateProductSlug(p.title);
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col justify-between hover:border-primary/50 transition-all shadow-2xs group"
                  >
                    <div>
                      {/* Product Cover */}
                      <div className="aspect-video bg-muted/50 border-b border-border relative overflow-hidden">
                        {p.cover_url || p.image_url ? (
                          <img
                            src={p.cover_url || p.image_url!}
                            alt={p.title}
                            className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <Package className="h-8 w-8 opacity-40" />
                          </div>
                        )}
                        <span
                          className={`absolute top-2.5 right-2.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full backdrop-blur-xs ${
                            p.status === "published"
                              ? "bg-[#4328D9] text-white"
                              : "bg-black/70 text-white"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="font-bold text-sm text-ink truncate" title={p.title}>
                            {p.title}
                          </h2>
                          <span className="font-extrabold text-sm text-primary shrink-0">
                            {p.price_inr === 0 ? "Free" : `₹${p.price_inr}`}
                          </span>
                        </div>
                        {p.summary && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{p.summary}</p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1">
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {p.files?.length || 0} {p.files?.length === 1 ? "file" : "files"}
                          </span>
                          <span>&bull;</span>
                          <span>0% Platform fee</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="p-3 border-t border-border bg-muted/20 flex items-center justify-between text-xs">
                      <Link
                        to="/$username/store/$slug"
                        params={{ username: profile.username, slug }}
                        target="_blank"
                        className="font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>View page</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${p.title}`}
                          onClick={() => {
                            setSlugManuallyEdited(Boolean(p.slug));
                            setEditingProduct(p);
                            setProductFilesList(
                              [...(p.files || [])]
                                .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
                                .map((f, idx) => ({
                                  id: f.id,
                                  fileName: f.file_name,
                                  storagePath: f.storage_path || "",
                                  sizeBytes: f.size_bytes ?? undefined,
                                  mimeType: f.mime_type ?? undefined,
                                  position: f.position ?? idx,
                                })),
                            );
                            setProductModalOpen(true);
                          }}
                          className="min-h-11 min-w-11 text-muted-foreground hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${p.title}`}
                          onClick={() => setDeletingProduct(p)}
                          className="min-h-11 min-w-11 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Orders & Sales (G7) */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Fee Notice */}
          <div className="p-4 rounded-2xl bg-card border border-border text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#5738F5]" />
              <span>
                <strong>0% platform commission on every plan.</strong> You keep the price minus
                Razorpay's ~2% gateway fee.
              </span>
            </div>
            <span className="font-bold text-ink">Free & Pro plans: 0% fee</span>
          </div>

          {/* Orders Table */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-3.5">Buyer</th>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5 text-right">Price Paid</th>
                    <th className="p-3.5 text-right">Gateway Fee</th>
                    <th className="p-3.5 text-right">You Keep</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {ordersBalance.isLoading ? (
                    <tr>
                      <td colSpan={8} className="p-8">
                        <Skeleton className="h-24 w-full rounded-2xl" />
                      </td>
                    </tr>
                  ) : ordersBalance.isError ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center">
                        <p className="font-extrabold text-[#17142B]">Couldn&rsquo;t load orders</p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 rounded-full font-bold"
                          onClick={() => ordersBalance.refetch()}
                        >
                          Try again
                        </Button>
                      </td>
                    </tr>
                  ) : ordersBalance.data?.orders?.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        No orders recorded yet. Share your store link to start selling.
                      </td>
                    </tr>
                  ) : (
                    ordersBalance.data?.orders?.map((o) => {
                      const amount = o.amount_inr || 0;
                      const fee = o.gateway_fee_inr;
                      const creatorAmount = o.creator_amount_inr;
                      return (
                        <tr key={o.id} className="hover:bg-muted/20">
                          <td className="p-3.5 font-medium text-ink font-mono">
                            {o.maskedBuyerEmail}
                          </td>
                          <td className="p-3.5 font-semibold text-ink max-w-[160px] truncate">
                            {o.productTitle}
                          </td>
                          <td className="p-3.5 text-right font-bold text-ink">₹{amount}</td>
                          <td className="p-3.5 text-right text-muted-foreground">
                            {fee == null ? "—" : `-₹${fee}`}
                          </td>
                          <td className="p-3.5 text-right font-extrabold text-[#4328D9]">
                            {creatorAmount == null ? "—" : `₹${creatorAmount}`}
                          </td>
                          <td className="p-3.5 text-muted-foreground">
                            {new Date(o.created_at).toLocaleDateString("en-IN")}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                                o.status === "paid" || o.status === "fulfilled"
                                  ? "bg-[#EEEAFE] text-[#4328D9]"
                                  : "bg-destructive/15 text-destructive"
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            {o.status === "paid" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRefundingOrder({
                                    id: o.id,
                                    amount: o.amount_inr,
                                    title: o.productTitle,
                                  })
                                }
                                className="text-destructive font-bold hover:underline text-[11px] cursor-pointer"
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Balance & Payouts (G7) */}
      {activeTab === "balance" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Available Balance Card */}
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
                <span>Available for Payout</span>
                <span className="text-[#4328D9] bg-[#EEEAFE] px-2 py-0.5 rounded-full font-bold">
                  Eligible
                </span>
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-ink">
                {ordersBalance.isLoading || ordersBalance.isError
                  ? "—"
                  : `₹${ordersBalance.data?.availableBalanceInr ?? 0}`}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sales older than 7 days, minus requested payouts and refunds. Minimum payout
                threshold is ₹500.
              </p>
              <div className="pt-2">
                <Button
                  onClick={handleRequestPayout}
                  disabled={
                    payoutRequestBusy ||
                    ordersBalance.isLoading ||
                    ordersBalance.isError ||
                    payoutSettings.isLoading ||
                    payoutSettings.isError ||
                    (ordersBalance.data?.availableBalanceInr ?? 0) < 500 ||
                    !isPayoutApproved
                  }
                  className="w-full h-11 font-bold text-sm rounded-xl"
                >
                  {payoutRequestBusy ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Requesting...
                    </>
                  ) : (
                    "Request Payout"
                  )}
                </Button>
                {(ordersBalance.data?.availableBalanceInr ?? 0) < 500 && (
                  <p className="text-[11px] text-muted-foreground text-center mt-2">
                    Minimum payout is ₹500. Keep sharing your store links!
                  </p>
                )}
              </div>
            </div>

            {/* Pending Reserve Card */}
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-bold uppercase tracking-wider">
                <span>7-Day Pending Holding</span>
                <Clock className="h-4 w-4 text-[#5738F5]" />
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-ink">
                {ordersBalance.isLoading || ordersBalance.isError
                  ? "—"
                  : `₹${ordersBalance.data?.pendingBalanceInr ?? 0}`}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sales from the last 7 days. These funds automatically shift to your available
                balance after the 7-day buyer guarantee window.
              </p>
              <div className="pt-2">
                <div className="p-3 rounded-xl bg-muted/40 border border-border/80 text-[11px] text-muted-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Settles directly via NEFT/IMPS or UPI to your verified payout account.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payout History Table */}
          <div className="space-y-3">
            <h2 className="font-bold text-sm text-ink uppercase tracking-wider">
              Payout Requests History
            </h2>
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="p-3.5">Requested Date</th>
                      <th className="p-3.5 text-right">Amount (INR)</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Paid Date</th>
                      <th className="p-3.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {ordersBalance.isLoading ? (
                      <tr>
                        <td colSpan={5} className="p-6">
                          <Skeleton className="h-16 w-full rounded-2xl" />
                        </td>
                      </tr>
                    ) : ordersBalance.isError ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center">
                          <p className="font-extrabold text-[#17142B]">
                            Couldn&rsquo;t load payout history
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-2 rounded-full font-bold"
                            onClick={() => ordersBalance.refetch()}
                          >
                            Try again
                          </Button>
                        </td>
                      </tr>
                    ) : ordersBalance.data?.payouts?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-muted-foreground">
                          No payout requests made yet.
                        </td>
                      </tr>
                    ) : (
                      ordersBalance.data?.payouts?.map((p) => (
                        <tr key={p.id}>
                          <td className="p-3.5 text-muted-foreground">
                            {new Date(p.requested_at).toLocaleDateString("en-IN")}
                          </td>
                          <td className="p-3.5 text-right font-bold text-ink">
                            ₹{Math.round(p.amount_inr / 100)}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                                p.status === "paid"
                                  ? "bg-[#EEEAFE] text-[#4328D9]"
                                  : p.status === "processing"
                                    ? "bg-primary/15 text-primary"
                                    : p.status === "rejected"
                                      ? "bg-destructive/15 text-destructive"
                                      : "bg-[#EEEAFE] text-[#17142B]"
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-muted-foreground">
                            {p.paid_at ? new Date(p.paid_at).toLocaleDateString("en-IN") : "—"}
                          </td>
                          <td className="p-3.5 text-muted-foreground">
                            {p.note || "Standard creator payout"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Payout Settings (G2) */}
      {activeTab === "payout_settings" && payoutSettings.isLoading ? (
        <Skeleton className="mx-auto h-96 w-full max-w-2xl rounded-[1.75rem]" />
      ) : activeTab === "payout_settings" && payoutSettings.isError ? (
        <div className="mx-auto max-w-2xl rounded-[1.75rem] border border-dashed border-[#C9BFFB] bg-white p-10 text-center">
          <p className="font-extrabold text-[#17142B]">Couldn&rsquo;t load payout settings</p>
          <p className="mt-1 text-xs font-medium text-[#6B6584]">
            Editing is paused so a blank form can&rsquo;t overwrite your saved details.
          </p>
          <Button
            variant="outline"
            className="mt-3 rounded-full font-bold"
            onClick={() => payoutSettings.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        activeTab === "payout_settings" && (
          <div className="max-w-2xl mx-auto rounded-[1.75rem] border border-white bg-white p-6 shadow-[0_18px_45px_rgba(67,40,217,0.10)] sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-ink">Creator Payout Settings</h2>
                {payoutSettings.data && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                      payoutSettings.data.status === "approved"
                        ? "bg-[#EEEAFE] text-[#4328D9]"
                        : payoutSettings.data.status === "rejected"
                          ? "bg-destructive/15 text-destructive"
                          : "bg-[#EEEAFE] text-[#17142B]"
                    }`}
                  >
                    Status: {payoutSettings.data.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You must add payout details before you can publish a product for sale. Payouts are
                reviewed by QRslice before your first payout.
              </p>
            </div>

            {/* Current Saved Masked Information */}
            {payoutSettings.data && (
              <div className="p-4 rounded-2xl bg-muted/40 border border-border text-xs space-y-2">
                <div className="font-bold text-ink">Current Configured Payout Details</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted-foreground">
                  <div>
                    Account Holder:{" "}
                    <strong className="text-ink">{payoutSettings.data.account_holder_name}</strong>
                  </div>
                  <div>
                    Method:{" "}
                    <strong className="text-ink uppercase">{payoutSettings.data.method}</strong>
                  </div>
                  {payoutSettings.data.method === "bank" ? (
                    <>
                      <div>
                        Bank Account:{" "}
                        <strong className="text-ink font-mono">
                          {payoutSettings.data.maskedBankAccount}
                        </strong>
                      </div>
                      <div>
                        IFSC:{" "}
                        <strong className="text-ink font-mono">{payoutSettings.data.ifsc}</strong>
                      </div>
                    </>
                  ) : (
                    <div>
                      UPI ID:{" "}
                      <strong className="text-ink font-mono">
                        {payoutSettings.data.maskedUpiId}
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Settings Form */}
            <form onSubmit={handleSavePayoutSettings} className="space-y-4">
              {isPayoutApproved && (
                <div className="p-3 rounded-xl border border-[#DDD6FE] bg-[#EEEAFE]/60 text-xs text-[#17142B]">
                  Notice: Changing payout details resets approval to pending review. Pending balance
                  stays on the old method until approved.
                </div>
              )}

              <div className="space-y-1.5">
                <span
                  id="payout-entity-type-label"
                  className="text-xs font-semibold text-ink block"
                >
                  Entity Type
                </span>
                <div
                  role="group"
                  aria-labelledby="payout-entity-type-label"
                  className="grid grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setPayoutAccountType("individual")}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      payoutAccountType === "individual"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutAccountType("business")}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      payoutAccountType === "business"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    Business / Company
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span id="payout-method-label" className="text-xs font-semibold text-ink block">
                  Payout Method
                </span>
                <div
                  role="group"
                  aria-labelledby="payout-method-label"
                  className="grid grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setPayoutFormMethod("upi")}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      payoutFormMethod === "upi"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    Direct UPI ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutFormMethod("bank")}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      payoutFormMethod === "bank"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    Bank Account (NEFT/IMPS)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="payout-holder-name"
                  className="text-xs font-semibold text-ink block"
                >
                  Account Holder Name
                </label>
                <Input
                  id="payout-holder-name"
                  placeholder="e.g. Priya Sharma"
                  value={payoutHolderName}
                  onChange={(e) => setPayoutHolderName(e.target.value)}
                  required
                  className="h-10 text-sm"
                />
              </div>

              {payoutFormMethod === "upi" ? (
                <div className="space-y-1.5">
                  <label htmlFor="payout-upi-id" className="text-xs font-semibold text-ink block">
                    UPI ID (VPA)
                  </label>
                  <Input
                    id="payout-upi-id"
                    placeholder={
                      payoutSettings.data?.maskedUpiId
                        ? `Current: ${payoutSettings.data.maskedUpiId} (re-enter to update)`
                        : "yourname@okhdfcbank"
                    }
                    value={payoutUpiId}
                    onChange={(e) => setPayoutUpiId(e.target.value)}
                    required
                    className="h-10 text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {payoutSettings.data?.maskedUpiId
                      ? "Re-enter your full UPI ID when updating payout settings. Instant settlement directly into your linked bank account."
                      : "Instant settlement directly into your linked bank account."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="payout-bank-number"
                      className="text-xs font-semibold text-ink block"
                    >
                      Bank Account Number
                    </label>
                    <Input
                      id="payout-bank-number"
                      type="password"
                      placeholder={
                        payoutSettings.data?.maskedBankAccount
                          ? `Current: ${payoutSettings.data.maskedBankAccount}`
                          : "Enter bank account number"
                      }
                      value={payoutBankNumber}
                      onChange={(e) => setPayoutBankNumber(e.target.value)}
                      required
                      className="h-10 text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="payout-ifsc" className="text-xs font-semibold text-ink block">
                      Bank IFSC Code
                    </label>
                    <Input
                      id="payout-ifsc"
                      placeholder="HDFC0001234"
                      value={payoutIfsc}
                      onChange={(e) => setPayoutIfsc(e.target.value.toUpperCase())}
                      required
                      className="h-10 text-sm font-mono uppercase"
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={payoutSaving}
                className="w-full h-11 font-bold text-sm rounded-xl mt-2"
              >
                {payoutSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving Payout Details...
                  </>
                ) : (
                  "Save Payout Settings"
                )}
              </Button>
            </form>

            {/* Automatic Payment Verification Information */}
            <div className="rounded-2xl border border-border bg-pale p-5 text-xs space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <h3 className="font-extrabold text-foreground text-sm">
                  How Payments Are Verified
                </h3>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Every digital purchase in your storefront is verified server-side with Razorpay
                before files are unlocked. No order is ever marked paid based purely on client
                notifications.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                  <div className="font-bold text-foreground">1. Cryptographic Verification</div>
                  <p className="text-[11px] text-muted-foreground">
                    The server computes HMAC-SHA256 signatures using RAZORPAY_KEY_SECRET with
                    timing-safe comparisons to eliminate spoofing.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                  <div className="font-bold text-foreground">2. Server Webhook Backup</div>
                  <p className="text-[11px] text-muted-foreground">
                    Razorpay webhooks at /api/webhooks/razorpay verify payments even if the buyer
                    closes their browser immediately after paying.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                  <div className="font-bold text-foreground">3. Fulfil Exactly Once</div>
                  <p className="text-[11px] text-muted-foreground">
                    Order fulfilment is strictly idempotent. Multiple callbacks or retried webhooks
                    never generate duplicate download links or receipts.
                  </p>
                </div>
              </div>
              <p className="border-t border-border pt-2 text-[11px] font-medium text-muted-foreground">
                Payments are verified on the server before any file is unlocked.
              </p>
            </div>
          </div>
        )
      )}

      {/* TAB 5: Discount Codes (G10) */}
      {activeTab === "discounts" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Discount</th>
                    <th className="p-3.5">Redemptions</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {discountCodes.isLoading ? (
                    <tr>
                      <td colSpan={5} className="p-6">
                        <Skeleton className="h-16 w-full rounded-2xl" />
                      </td>
                    </tr>
                  ) : discountCodes.isError ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center">
                        <p className="font-extrabold text-[#17142B]">
                          Couldn&rsquo;t load discount codes
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 rounded-full font-bold"
                          onClick={() => discountCodes.refetch()}
                        >
                          Try again
                        </Button>
                      </td>
                    </tr>
                  ) : discountCodes.data?.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground">
                        No discount codes created yet. Add a promotional code for your audience.
                      </td>
                    </tr>
                  ) : (
                    discountCodes.data?.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3.5 font-bold font-mono text-ink text-sm">{c.code}</td>
                        <td className="p-3.5 font-bold text-[#4328D9]">{c.percent_off}% OFF</td>
                        <td className="p-3.5 text-muted-foreground">
                          {c.redemptions_used} / {c.max_redemptions ?? "Unlimited"}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              c.active
                                ? "bg-[#EEEAFE] text-[#4328D9]"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {c.active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setDeletingDiscount({ id: c.id, code: c.code })}
                            className="min-h-10 cursor-pointer rounded-full px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-destructive/25"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal (G3) */}
      <Dialog open={productModalOpen} onOpenChange={setProductModalOpen}>
        <DialogContent className="sm:max-w-xl rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold text-ink">
              {editingProduct?.id ? "Edit Digital Product" : "Add Digital Product"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="space-y-4 pt-2">
            <Field label="Title (Max 80 chars)" htmlFor="product-title-input">
              <Input
                id="product-title-input"
                placeholder="e.g. Creator Presets & LUTs Pack"
                value={editingProduct?.title || ""}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setEditingProduct((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: slugManuallyEdited ? prev?.slug : generateProductSlug(nextTitle),
                  }));
                }}
                maxLength={80}
                required
                className="h-10 text-sm"
              />
            </Field>

            <Field label="Custom URL Slug" htmlFor="product-slug-input">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground bg-muted/40 p-2 rounded-xl border border-border">
                <span className="truncate">/{profile.username}/store/</span>
                <input
                  id="product-slug-input"
                  value={editingProduct?.slug || ""}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setEditingProduct((prev) => ({
                      ...prev,
                      slug: generateProductSlug(e.target.value),
                    }));
                  }}
                  placeholder="slug"
                  className="bg-transparent text-ink font-semibold focus:outline-none min-w-0 flex-1"
                />
              </div>
            </Field>

            {/* Cover Image */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">
                Cover Image (Recommended 1000×1000, Max 2 MB)
              </span>
              <div className="space-y-2">
                {editingProduct?.cover_url || editingProduct?.image_url ? (
                  <div className="relative aspect-video max-h-36 rounded-xl overflow-hidden border border-border">
                    <img
                      src={editingProduct.cover_url || editingProduct.image_url!}
                      alt="Cover preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove cover image"
                      onClick={() =>
                        setEditingProduct((prev) => ({
                          ...prev,
                          cover_url: null,
                          image_url: null,
                        }))
                      }
                      className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="product-cover-input"
                    className="border-2 border-dashed border-border rounded-xl p-4 flex flex-col items-center justify-center text-xs text-muted-foreground hover:border-primary/50 cursor-pointer transition"
                  >
                    <Upload className="h-5 w-5 mb-1 text-primary" />
                    <span>Upload JPG, PNG or WEBP (max 2 MB)</span>
                    <input
                      id="product-cover-input"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleCoverUpload(f);
                      }}
                      disabled={uploadingCover}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Short Summary */}
            <Field label="Short Summary (Shown on store cards)" htmlFor="product-summary-input">
              <Input
                id="product-summary-input"
                placeholder="e.g. 15 custom Lightroom presets for mobile and desktop."
                value={editingProduct?.summary || ""}
                onChange={(e) =>
                  setEditingProduct((prev) => ({ ...prev, summary: e.target.value }))
                }
                maxLength={200}
                className="h-10 text-sm"
              />
            </Field>

            {/* Full Description */}
            <Field label="Full Description" htmlFor="product-description-input">
              <Textarea
                id="product-description-input"
                placeholder="What buyers get, system requirements, how to install..."
                value={editingProduct?.description || ""}
                onChange={(e) =>
                  setEditingProduct((prev) => ({ ...prev, description: e.target.value }))
                }
                rows={4}
                className="text-sm"
              />
            </Field>

            {/* Multi-File Upload Section (Private Product Files) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">
                {`Product Files (Max ${MAX_PRODUCT_FILE_MB} MB per file)`}
              </span>
              <div className="space-y-2">
                <div className="space-y-1.5">
                  {productFilesList.map((f, i) => (
                    <div
                      key={f.id ?? `${f.storagePath}-${i}`}
                      className="p-2.5 rounded-xl border border-border bg-card flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-semibold text-ink truncate" title={f.fileName}>
                          {f.fileName}
                        </span>
                        {typeof f.sizeBytes === "number" && f.sizeBytes > 0 && (
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            ({(f.sizeBytes / (1024 * 1024)).toFixed(1)} MB)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Move ${f.fileName} up`}
                          disabled={i === 0}
                          onClick={() => moveProductFile(i, -1)}
                          className="flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-ink disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${f.fileName} down`}
                          disabled={i === productFilesList.length - 1}
                          onClick={() => moveProductFile(i, 1)}
                          className="flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-ink disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${f.fileName}`}
                          onClick={() =>
                            setProductFilesList((prev) =>
                              prev
                                .filter((_, idx) => idx !== i)
                                .map((item, idx) => ({ ...item, position: idx })),
                            )
                          }
                          className="ml-1 text-destructive font-semibold hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <label
                  htmlFor="product-files-input"
                  className="border border-dashed border-border rounded-xl p-3 flex items-center justify-center gap-2 text-xs text-muted-foreground hover:border-primary/50 cursor-pointer transition"
                >
                  <Upload className="h-4 w-4 text-primary" />
                  <span>{uploadingFile ? "Uploading file..." : "Attach downloadable file"}</span>
                  <input
                    id="product-files-input"
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f);
                    }}
                    disabled={uploadingFile}
                  />
                </label>
              </div>
            </div>

            {/* Pricing Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <Field label="Price in INR (₹0 = Free)" htmlFor="product-price-input">
                <Input
                  id="product-price-input"
                  type="number"
                  min={0}
                  value={editingProduct?.price_inr ?? 99}
                  onChange={(e) =>
                    setEditingProduct((prev) => ({
                      ...prev,
                      price_inr: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  required
                  className="h-10 text-sm font-bold"
                />
              </Field>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-ink">Pay What You Want</span>
                <div className="flex items-center gap-2 h-10">
                  <input
                    type="checkbox"
                    id="pwyw-toggle"
                    checked={editingProduct?.pay_what_you_want || false}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        pay_what_you_want: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded text-primary"
                  />
                  <label
                    htmlFor="pwyw-toggle"
                    className="text-xs text-ink cursor-pointer font-medium"
                  >
                    Buyers can pay what they want
                  </label>
                </div>
              </div>
            </div>

            {editingProduct?.pay_what_you_want && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/40 p-3 min-[420px]:grid-cols-2">
                <Field label="Minimum Price (₹)" htmlFor="product-min-price-input">
                  <Input
                    id="product-min-price-input"
                    type="number"
                    min={1}
                    value={editingProduct?.min_price_inr || 1}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        min_price_inr: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="min-h-11 text-xs"
                  />
                </Field>
                <Field label="Suggested Price (₹)" htmlFor="product-suggested-price-input">
                  <Input
                    id="product-suggested-price-input"
                    type="number"
                    min={1}
                    value={editingProduct?.suggested_price_inr || 99}
                    onChange={(e) =>
                      setEditingProduct((prev) => ({
                        ...prev,
                        suggested_price_inr: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="min-h-11 text-xs"
                  />
                </Field>
              </div>
            )}

            <DialogFooter className="sticky -bottom-5 -mx-5 -mb-5 gap-2 border-t border-border bg-background/95 px-5 py-3 backdrop-blur sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProductModalOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={productSaving || uploadingCover || uploadingFile}
                className="rounded-xl font-bold"
              >
                {productSaving ? "Saving..." : "Save Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund Confirmation Dialog */}
      <Dialog
        open={Boolean(refundingOrder)}
        onOpenChange={(open) => !open && setRefundingOrder(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-ink">
              Refund Order: {refundingOrder?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <p className="text-muted-foreground">
              Refunding this order will revoke the buyer's signed download access immediately and
              deduct ₹{refundingOrder?.amount} from your store balance.
            </p>
            <div className="space-y-1">
              <label htmlFor="refund-reason-input" className="font-semibold text-ink block">
                Refund Reason
              </label>
              <Input
                id="refund-reason-input"
                placeholder="e.g. Customer requested refund"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="min-h-11 text-xs"
              />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefundingOrder(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleRefundOrder}
              disabled={refundingBusy}
              className="rounded-xl font-bold"
            >
              {refundingBusy ? "Refunding..." : "Confirm Refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Product Alert Dialog */}
      <AlertDialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-ink">
              Delete "{deletingProduct?.title}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              This action cannot be undone. Existing buyers will retain access via their previous
              receipts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProduct}
              className="rounded-xl font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Discount Code Confirmation */}
      <AlertDialog
        open={Boolean(deletingDiscount)}
        onOpenChange={(open) => !open && setDeletingDiscount(null)}
      >
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-ink">
              Delete discount code &ldquo;{deletingDiscount?.code}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Buyers will no longer be able to use this code. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-destructive font-bold text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!deletingDiscount) return;
                try {
                  await deleteDiscountCode({
                    data: { id: deletingDiscount.id, profileId: profile.id },
                  });
                  await qc.invalidateQueries({
                    queryKey: ["discount_codes", profile.id],
                  });
                  toast.success("Discount code deleted");
                  setDeletingDiscount(null);
                } catch {
                  toast.error("Failed to delete discount code.");
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Discount Code Modal */}
      <Dialog open={discountModalOpen} onOpenChange={setDiscountModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold text-ink flex items-center gap-2">
              <Tag className="h-4 w-4 text-primary" />
              <span>Create Discount Code</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveDiscount} className="space-y-4 pt-2">
            <Field
              label="Discount Code"
              htmlFor="discount-code"
              help="Uppercase letters and numbers (e.g. LAUNCH20)."
            >
              <Input
                id="discount-code"
                placeholder="e.g. LAUNCH20"
                value={discountCodeInput}
                onChange={(e) => setDiscountCodeInput(e.target.value.toUpperCase())}
                maxLength={32}
                required
                className="h-10 text-sm font-mono uppercase"
              />
            </Field>

            <Field label="Discount Percentage (%)" htmlFor="discount-percent">
              <Input
                id="discount-percent"
                type="number"
                min={1}
                max={100}
                value={discountPercentInput}
                onChange={(e) =>
                  setDiscountPercentInput(Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                }
                required
                className="h-10 text-sm"
              />
            </Field>

            <Field
              label="Max Redemptions (Optional)"
              htmlFor="discount-max-redemptions"
              help="Leave blank for unlimited redemptions."
            >
              <Input
                id="discount-max-redemptions"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={discountMaxRedemptions}
                onChange={(e) =>
                  setDiscountMaxRedemptions(
                    e.target.value === "" ? "" : Math.max(1, Number(e.target.value) || 1),
                  )
                }
                className="h-10 text-sm"
              />
            </Field>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDiscountModalOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={discountSaving || !discountCodeInput.trim()}
                className="rounded-xl font-bold"
              >
                {discountSaving ? "Creating..." : "Create Code"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
