import { useState } from "react";
import {
  CheckCircle2,
  Download,
  ShoppingBag,
  CreditCard,
  Smartphone,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicProduct } from "@/lib/types";
import { createProductOrder, downloadProductFile } from "@/lib/monetization.functions";

export function ProductPurchaseModal({
  product,
  onClose,
}: {
  product: PublicProduct | null;
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card">("upi");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [orderResult, setOrderResult] = useState<{
    orderId: string;
    downloadToken?: string;
    hasFile: boolean;
  } | null>(null);

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  if (!product) return null;

  async function handleBuy(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await createProductOrder({
        data: {
          productId: product!.id,
          buyerEmail: trimmed,
          paymentMethod,
        },
      });

      setOrderResult({
        orderId: res.orderId,
        downloadToken: res.downloadToken,
        hasFile: res.hasFile,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to complete order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDownload() {
    if (!orderResult?.downloadToken) return;
    try {
      setIsDownloading(true);
      setDownloadError(null);
      const res = await downloadProductFile({
        data: { token: orderResult.downloadToken },
      });
      if (res?.downloadUrl) {
        setDownloadUrl(res.downloadUrl);
        setDownloadSuccess(true);
        window.open(res.downloadUrl, "_blank");
      }
    } catch (err: any) {
      setDownloadError(err?.message || "Unable to download file. Link may have expired.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl p-6 sm:p-8">
        {!orderResult ? (
          <div>
            <DialogHeader className="text-left">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <ShoppingBag className="h-4 w-4" />
                Verified Digital Checkout
              </div>
              <DialogTitle className="text-xl font-black text-foreground mt-1">
                {product.title}
              </DialogTitle>
            </DialogHeader>

            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-muted/60 p-3.5">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.title}
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-16 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShoppingBag className="h-8 w-8" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold text-foreground text-sm line-clamp-1">{product.title}</p>
                {product.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                    {product.description}
                  </p>
                )}
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-lg font-black text-primary">₹{product.price_inr}</span>
                  <span className="text-[11px] text-muted-foreground">0% platform fee</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleBuy} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Delivery Email Address
                </label>
                <Input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl text-sm"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Your purchase receipt and instant download token will be linked to this email.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                      paymentMethod === "upi"
                        ? "border-primary bg-primary/10 text-primary shadow-sm"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    UPI (Instant)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                      paymentMethod === "card"
                        ? "border-primary bg-primary/10 text-primary shadow-sm"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    Card / NetBanking
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {errorMessage}
                </div>
              )}

              <div className="pt-2 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="w-1/3 rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl text-xs font-bold shadow-md shadow-primary/20"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Pay ₹${product.price_inr} & Unlock`
                  )}
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center py-2">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <DialogTitle className="text-2xl font-black text-foreground">
              Order Verified & Confirmed!
            </DialogTitle>

            <p className="mt-2 text-xs text-muted-foreground">
              Order <span className="font-mono font-bold">#{orderResult.orderId.slice(0, 8)}</span>{" "}
              has been completed. A receipt was sent to <span className="font-bold">{email}</span>.
            </p>

            <div className="mt-6 rounded-2xl border border-emerald-200/60 bg-emerald-50/50 p-4 text-left dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {product.title}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {orderResult.hasFile
                  ? "Your time-limited cryptographic download token is active."
                  : "Creator has been notified and will fulfill this order."}
              </p>

              {orderResult.hasFile && (
                <div className="mt-4">
                  <Button
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="w-full gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20"
                  >
                    {isDownloading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating secure link...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download Digital Product
                      </>
                    )}
                  </Button>
                  <p className="text-[10px] text-center text-muted-foreground mt-2">
                    🔒 Link signed cryptographically • 15-minute expiration
                  </p>
                </div>
              )}

              {downloadSuccess && (
                <div className="mt-2 text-center">
                  <p className="text-[11px] font-semibold text-emerald-600">
                    ✓ Download launched in new tab.
                  </p>
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                    >
                      Click here if download didn't start automatically
                    </a>
                  )}
                </div>
              )}

              {downloadError && (
                <p className="text-[11px] font-semibold text-destructive text-center mt-2">
                  {downloadError}
                </p>
              )}
            </div>

            <Button
              onClick={onClose}
              variant="outline"
              className="mt-6 w-full rounded-xl text-xs font-semibold"
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
