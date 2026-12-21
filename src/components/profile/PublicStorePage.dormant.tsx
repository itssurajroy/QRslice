import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  ShoppingBag,
  FileText,
  Download,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Mail,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { FriendlyError } from "@/components/NotFoundPage";
import { PublicProfilePending } from "@/components/profile/PublicProfilePending";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  getPublicProductBySlug,
  initStoreCheckout,
  completeStorePaidOrder,
  validateDiscountCode,
  serveStoreDownload,
  resendStoreDownloadReceipt,
} from "@/lib/store.functions";
import { isValidEmail, safeUrl } from "@/lib/validation";
import { toast } from "sonner";

const loadRazorpayOnClient = createClientOnlyFn(async () => {
  const { loadRazorpayCheckoutScript } = await import("@/lib/razorpay.client");
  return await loadRazorpayCheckoutScript();
});

export const Route = createFileRoute("/$username_/store/$slug")({
  loader: async ({ params }) => {
    try {
      const data = await getPublicProductBySlug({
        data: { username: params.username, slug: params.slug },
      });
      if (!data || !data.product) throw notFound();
      return data;
    } catch {
      throw notFound();
    }
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Product Not Found | QRslice" }] };
    }
    const { product, creator } = loaderData;
    const title = `${product.title} — by ${creator.display_name || `@${creator.username}`} | QRslice`;
    const desc =
      product.summary || product.description.slice(0, 160) || "Digital download on QRslice";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  pendingComponent: PublicProfilePending,
  component: PublicProductPage,
  notFoundComponent: ProductNotFound,
  errorComponent: FriendlyError,
});

function ProductNotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen flex flex-col items-center justify-center p-6 bg-pale text-center"
    >
      <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-ink">Product Not Found</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This digital product is either unpublished, disabled, or the link has changed.
        </p>
        <div className="pt-2">
          <Link to="/" className="inline-block">
            <Button variant="outline" className="rounded-xl">
              Back to QRslice Homepage
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

export function PublicProductPage() {
  // Dormant route: this file is not registered in the route tree, so
  // useLoaderData() is typed as undefined. The loader returns exactly the
  // getPublicProductBySlug payload, so type it from that server function.
  const data = Route.useLoaderData() as unknown as Awaited<
    ReturnType<typeof getPublicProductBySlug>
  >;
  const { product, creator, files } = data;

  const initialPwyw = product.suggestedPriceInr || product.minPriceInr || product.priceInr || 99;
  const minPwywPrice = product.minPriceInr || 1;
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [customPriceRaw, setCustomPriceRaw] = useState<string>(String(initialPwyw));
  const [customPrice, setCustomPrice] = useState<number>(initialPwyw);
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    percentOff: number;
    discountAmountInr: number;
    finalPriceInr: number;
    discountCodeId: string;
  } | null>(null);

  const [discountBusy, setDiscountBusy] = useState(false);
  const [discountError, setDiscountError] = useState<string | null>(null);

  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Success screen state
  const [purchasedOrder, setPurchasedOrder] = useState<{
    orderId: string;
    downloadToken: string;
  } | null>(null);
  const [cachedSignedUrls, setCachedSignedUrls] = useState<Record<string, string>>({});
  const [downloading, setDownloading] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const isFree = product.priceInr === 0 && !product.payWhatYouWant;
  const parsedPwyw = Number(customPriceRaw);
  const pwywError = product.payWhatYouWant
    ? !customPriceRaw.trim() || !Number.isFinite(parsedPwyw) || !Number.isInteger(parsedPwyw)
      ? "Enter a whole rupee amount."
      : parsedPwyw < minPwywPrice
        ? `Minimum price is ₹${minPwywPrice}.`
        : parsedPwyw > 500000
          ? "Maximum single checkout amount is ₹5,00,000."
          : null
    : null;
  const effectivePrice = product.payWhatYouWant ? customPrice : product.priceInr;
  const finalPrice = appliedDiscount ? appliedDiscount.finalPriceInr : effectivePrice;

  // Format file size helper
  const formatBytes = (bytes: number | null | undefined) => {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) return;
    setDiscountBusy(true);
    setDiscountError(null);
    try {
      const res = await validateDiscountCode({
        data: {
          profileId: creator.id,
          code: discountCode.trim(),
          priceInr: effectivePrice,
        },
      });
      setAppliedDiscount(res);
      toast.success(`Coupon ${res.code} applied! (${res.percentOff}% off)`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid discount code";
      setDiscountError(msg);
      setAppliedDiscount(null);
    } finally {
      setDiscountBusy(false);
    }
  };

  const handleStartCheckout = async () => {
    if (pwywError) {
      setCheckoutError(pwywError);
      return;
    }
    if (buyerName.trim().length < 2) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    if (!isValidEmail(buyerEmail)) {
      setCheckoutError("Please enter a valid email address.");
      return;
    }

    setCheckoutBusy(true);
    setCheckoutError(null);
    setCachedSignedUrls({});
    setResendFeedback(null);

    try {
      const checkoutRes = await initStoreCheckout({
        data: {
          productId: product.id,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim().toLowerCase(),
          amountInr: finalPrice,
          discountCode: appliedDiscount?.code,
        },
      });

      // Free product checkout
      if (checkoutRes.isFree) {
        setPurchasedOrder({
          orderId: checkoutRes.orderId!,
          downloadToken: checkoutRes.downloadToken!,
        });
        toast.success("Download unlocked! Receipt sent to your email.");
        setCheckoutBusy(false);
        return;
      }

      // If Razorpay keys are not configured
      if (checkoutRes.paymentDisabled) {
        setCheckoutError(checkoutRes.message || "Payments are currently disabled.");
        setCheckoutBusy(false);
        return;
      }

      // Razorpay Checkout Integration
      const options = {
        key: checkoutRes.razorpayKey,
        amount: checkoutRes.amountPaise,
        currency: "INR",
        name: creator.display_name || `@${creator.username}`,
        description: product.title,
        order_id: checkoutRes.razorpayOrderId,
        prefill: {
          name: buyerName,
          email: buyerEmail,
        },
        theme: {
          color: "#7C3AED",
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature?: string;
        }) => {
          try {
            const completed = await completeStorePaidOrder({
              data: {
                productId: product.id,
                buyerName: buyerName.trim(),
                buyerEmail: buyerEmail.trim().toLowerCase(),
                amountInr: checkoutRes.amountInr!,
                discountCodeId: checkoutRes.discountCodeId,
                razorpayOrderId: response.razorpay_order_id || checkoutRes.razorpayOrderId!,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            });
            setPurchasedOrder({
              orderId: completed.orderId,
              downloadToken: completed.downloadToken,
            });
            toast.success("Payment successful! Access granted.");
          } catch (err: unknown) {
            setCheckoutError(
              "We're confirming your payment — your download link will arrive by email shortly.",
            );
          } finally {
            setCheckoutBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setCheckoutBusy(false);
          },
        },
      };

      // Load Razorpay Standard Checkout script and open modal
      await loadRazorpayOnClient();
      if (
        typeof window !== "undefined" &&
        (window as unknown as { Razorpay?: new (opts: unknown) => { open: () => void } }).Razorpay
      ) {
        const rzp = new (
          window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }
        ).Razorpay(options);
        rzp.open();
      } else {
        throw new Error(
          "Payment gateway could not be loaded. Please check your internet connection or disable ad-blockers and try again.",
        );
      }
    } catch (err: unknown) {
      setCheckoutError(err instanceof Error ? err.message : "Checkout initialization failed.");
      setCheckoutBusy(false);
    }
  };

  const handleDownloadFile = async (token: string, fileName: string) => {
    const cachedUrl = cachedSignedUrls[fileName];
    if (cachedUrl) {
      window.open(cachedUrl, "_blank", "noopener,noreferrer");
      toast.success(`Starting download: ${fileName}`);
      return;
    }

    setDownloading(fileName);
    try {
      const res = await serveStoreDownload({ data: { token } });
      if (res.expired) {
        toast.error(res.message);
        return;
      }
      if (res.files && res.files.length > 0) {
        const urlMap: Record<string, string> = {};
        for (const f of res.files) {
          urlMap[f.fileName] = f.signedUrl;
        }
        setCachedSignedUrls(urlMap);
        const target = res.files.find((f) => f.fileName === fileName) || res.files[0]!;
        window.open(target.signedUrl, "_blank", "noopener,noreferrer");
        toast.success(`Starting download: ${target.fileName}`);
      } else {
        toast.error("No files available for download.");
      }
    } catch {
      toast.error("Download failed. Please check your email receipt.");
    } finally {
      setDownloading(null);
    }
  };

  const handleResendReceipt = async () => {
    if (!purchasedOrder || resendBusy) return;
    setResendBusy(true);
    setResendFeedback(null);
    try {
      await resendStoreDownloadReceipt({
        data: {
          email: buyerEmail.trim().toLowerCase(),
          tokenOrOrderId: purchasedOrder.orderId,
        },
      });
      setResendFeedback({
        ok: true,
        text: `Receipt re-sent to ${buyerEmail.trim().toLowerCase()}.`,
      });
      toast.success("Receipt re-sent to your email!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not re-send receipt. Please try again.";
      setResendFeedback({ ok: false, text: msg });
      toast.error(msg);
    } finally {
      setResendBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-pale flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="border-b border-border bg-card/80 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/$username"
              params={{ username: creator.username }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-ink transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to @{creator.username}</span>
            </Link>
          </div>
          <Logo size="sm" />
        </div>
      </header>

      {/* Main Product Container */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12"
      >
        {/* Cover Banner if present */}
        {safeUrl(product.coverUrl) && (
          <div className="mb-8 rounded-3xl overflow-hidden border border-border bg-card shadow-sm aspect-video sm:aspect-21/9 max-h-[420px] w-full">
            <img
              src={safeUrl(product.coverUrl)!}
              alt={product.title}
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Product Information & Files */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              {/* Creator Pill */}
              <Link
                to="/$username"
                params={{ username: creator.username }}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-bold text-ink hover:border-primary/50 transition mb-3"
              >
                {safeUrl(creator.avatar_url) ? (
                  <img
                    src={safeUrl(creator.avatar_url)!}
                    alt={creator.display_name || creator.username}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-4 h-4 rounded-full bg-primary text-white flex items-center justify-center text-[9px]">
                    {(creator.display_name || creator.username)[0]?.toUpperCase()}
                  </div>
                )}
                <span>{creator.display_name || `@${creator.username}`}</span>
              </Link>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-ink tracking-tight leading-tight">
                {product.title}
              </h1>

              {product.summary && (
                <p className="mt-2 text-base text-muted-foreground leading-relaxed">
                  {product.summary}
                </p>
              )}
            </div>

            {/* "What's Inside" Included Files List */}
            {files.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-ink uppercase tracking-wider">
                  <span>
                    What's inside ({files.length} {files.length === 1 ? "file" : "files"})
                  </span>
                  <span className="text-muted-foreground font-medium">Digital Download</span>
                </div>
                <div className="divide-y divide-border/60">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="py-2.5 flex items-center justify-between text-sm gap-2"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-semibold text-ink truncate">{file.file_name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0 font-mono">
                        {formatBytes(file.size_bytes)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Product Description */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-base font-bold text-ink uppercase tracking-wider text-xs">
                About this digital product
              </h2>
              <div className="prose prose-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {product.description || "No description provided."}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Purchase Action Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm space-y-6">
              {/* Price Banner */}
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Price
                </div>
                <div className="flex items-baseline gap-2">
                  {isFree ? (
                    <span className="text-3xl sm:text-4xl font-extrabold text-ink">Free</span>
                  ) : product.payWhatYouWant ? (
                    <div className="space-y-2 w-full">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-ink">
                          ₹{pwywError ? minPwywPrice : customPrice}
                        </span>
                        <span className="text-xs text-muted-foreground">(Min ₹{minPwywPrice})</span>
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="pwyw-price" className="text-xs font-semibold text-ink">
                          Name a fair price (₹):
                        </label>
                        <Input
                          id="pwyw-price"
                          type="number"
                          inputMode="numeric"
                          min={minPwywPrice}
                          max={500000}
                          value={customPriceRaw}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCustomPriceRaw(raw);
                            const n = Number(raw);
                            if (Number.isInteger(n) && n >= minPwywPrice && n <= 500000) {
                              setCustomPrice(n);
                              if (appliedDiscount) setAppliedDiscount(null);
                            }
                          }}
                          aria-invalid={Boolean(pwywError)}
                          className="h-10 text-sm"
                        />
                        {pwywError && (
                          <p role="alert" className="text-xs font-semibold text-destructive">
                            {pwywError}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-extrabold text-ink">
                        ₹{product.priceInr}
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Includes 18% GST • 0% Platform Fee
                </p>
              </div>

              {/* Genuine Sales Count (Shown ONLY if > 0, otherwise nothing per hard rule) */}
              {product.salesCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-xl border border-border/60">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>
                    <strong className="text-ink">{product.salesCount}</strong>{" "}
                    {product.salesCount === 1 ? "sale" : "sales"} recorded
                  </span>
                </div>
              )}

              {/* Purchase CTA */}
              <Button
                type="button"
                disabled={Boolean(pwywError)}
                onClick={() => {
                  setCheckoutError(null);
                  setCheckoutOpen(true);
                }}
                className="w-full h-12 text-base font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl shadow-xs transition-all active:scale-[0.99]"
              >
                {isFree ? (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Download Free
                  </>
                ) : (
                  <>
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    Buy Now
                  </>
                )}
              </Button>

              {/* Security & Buyer Guarantees */}
              <div className="border-t border-border pt-4 space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Instant email delivery with signed downloads</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-primary shrink-0" />
                  <span>Secure checkout via Razorpay (UPI, Cards, Netbanking)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>No QRslice account required to purchase</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Checkout Dialog Modal */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl font-extrabold text-ink">
              {purchasedOrder ? "Order Confirmed!" : `Checkout: ${product.title}`}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {purchasedOrder
                ? "Your digital files are unlocked and ready for download."
                : "Enter your contact details to complete your order."}
            </DialogDescription>
          </DialogHeader>

          {purchasedOrder ? (
            /* Purchase Success State */
            <div className="space-y-4 pt-2">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Purchase Successful
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  A receipt and signed download links have been sent to{" "}
                  <strong>{buyerEmail}</strong>.
                </p>
              </div>

              {/* Instant Download Action per file */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-ink">
                  Available Files ({files.length})
                </div>
                {files.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    No files attached to this product yet. Your order receipt has been saved.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border bg-card"
                      >
                        <div className="min-w-0 truncate pr-2">
                          <div className="font-semibold text-xs text-ink truncate">
                            {file.file_name}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {formatBytes(file.size_bytes)}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleDownloadFile(purchasedOrder.downloadToken, file.file_name)
                          }
                          disabled={downloading === file.file_name}
                          className="h-8 rounded-lg font-bold text-xs shrink-0"
                        >
                          {downloading === file.file_name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <>
                              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                              Download
                            </>
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to="/d/$token"
                    params={{ token: purchasedOrder.downloadToken }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Open dedicated download page
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResendReceipt}
                    disabled={resendBusy}
                    className="h-8 px-2.5 text-xs font-semibold text-muted-foreground hover:text-ink"
                  >
                    {resendBusy ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Mail className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        Re-send receipt
                      </>
                    )}
                  </Button>
                </div>
                {resendFeedback && (
                  <p
                    role="status"
                    className={`text-xs font-medium ${resendFeedback.ok ? "text-emerald-600" : "text-destructive"}`}
                  >
                    {resendFeedback.text}
                  </p>
                )}
              </div>

              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-xl"
                  onClick={() => setCheckoutOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <div className="space-y-4 pt-2">
              {checkoutError && (
                <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>{checkoutError}</div>
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="checkout-buyer-name" className="text-xs font-semibold text-ink">
                    Full Name
                  </label>
                  <Input
                    id="checkout-buyer-name"
                    placeholder="e.g. Maya Lin"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="h-10 text-sm"
                    disabled={checkoutBusy}
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="checkout-buyer-email" className="text-xs font-semibold text-ink">
                    Email Address
                  </label>
                  <Input
                    id="checkout-buyer-email"
                    type="email"
                    placeholder="you@domain.com"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="h-10 text-sm"
                    disabled={checkoutBusy}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Your digital files and receipt will be delivered here.
                  </p>
                </div>

                {/* Discount Code input */}
                {!isFree && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="checkout-discount-code"
                      className="text-xs font-semibold text-ink flex items-center justify-between"
                    >
                      <span>Discount Code</span>
                      {appliedDiscount && (
                        <span className="text-emerald-600 font-bold text-[11px]">
                          ✓ {appliedDiscount.percentOff}% OFF APPLIED
                        </span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <Input
                        id="checkout-discount-code"
                        placeholder="e.g. LAUNCH50"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                        className="h-9 text-xs uppercase font-mono"
                        disabled={checkoutBusy || Boolean(appliedDiscount)}
                      />
                      {appliedDiscount ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setAppliedDiscount(null);
                            setDiscountCode("");
                          }}
                          className="h-9 text-xs text-muted-foreground"
                        >
                          Remove
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleApplyDiscount}
                          disabled={discountBusy || !discountCode.trim()}
                          className="h-9 text-xs font-bold"
                        >
                          {discountBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "Apply"}
                        </Button>
                      )}
                    </div>
                    {discountError && (
                      <p className="text-[11px] text-destructive">{discountError}</p>
                    )}
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="rounded-xl bg-muted/40 border border-border/80 p-3 text-xs space-y-1.5">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>₹{effectivePrice}</span>
                  </div>
                  {appliedDiscount && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Discount ({appliedDiscount.percentOff}%)</span>
                      <span>-₹{appliedDiscount.discountAmountInr}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-ink pt-1 border-t border-border/60 text-sm">
                    <span>Total Due</span>
                    <span>₹{finalPrice}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground text-right">
                    Includes 18% GST • 0% Platform Fee
                  </div>
                </div>
              </div>

              <Button
                onClick={handleStartCheckout}
                disabled={checkoutBusy}
                className="w-full h-11 font-bold text-sm bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs"
              >
                {checkoutBusy ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : finalPrice === 0 ? (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Claim Free Download
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Pay ₹{finalPrice} via Razorpay
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
