import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Download,
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Clock,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getStoreDownloadDetails,
  serveStoreDownload,
  resendStoreDownloadReceipt,
} from "@/lib/store.functions";
import { isValidEmail } from "@/lib/validation";
import { toast } from "sonner";

export const Route = createFileRoute("/d/$token")({
  head: () => ({
    meta: [
      { title: "Download Your Digital Product | QRslice" },
      { name: "description", content: "Secure digital file downloads on QRslice." },
    ],
  }),
  component: DownloadTokenPage,
});

type DownloadDetailsState =
  | {
      expired: true;
      message: string;
    }
  | {
      expired: false;
      files: Array<{ id?: string; fileName: string; sizeBytes?: number }>;
      remainingDownloads: number;
      maxDownloads: number;
      downloadsUsed: number;
      expiresAt: string;
      productTitle?: string;
      orderId?: string;
    };

export function DownloadTokenPage() {
  const { token } = Route.useParams();

  const [loading, setLoading] = useState(true);
  const [downloadData, setDownloadData] = useState<DownloadDetailsState | null>(null);

  // Cache signed URLs per session so multi-file downloads consume only 1 download count
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Resend form state for expired links
  const [resendEmail, setResendEmail] = useState("");
  const [resendBusy, setResendBusy] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSignedUrls({});
    setDownloadError(null);

    void getStoreDownloadDetails({ data: { token } })
      .then((res) => {
        if (!active) return;
        if (res.expired) {
          setDownloadData({
            expired: true,
            message:
              res.message ||
              "This download link has expired. Enter your email below to have the receipt re-sent.",
          });
        } else {
          setDownloadData({
            expired: false,
            files: res.files ?? [],
            remainingDownloads: res.remainingDownloads ?? 5,
            maxDownloads: res.maxDownloads ?? 5,
            downloadsUsed: res.downloadsUsed ?? 0,
            expiresAt: res.expiresAt,
            productTitle: res.productTitle,
            orderId: res.orderId,
          });
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDownloadData({
          expired: true,
          message:
            err instanceof Error
              ? err.message
              : "This download link has expired. Enter your email below to have the receipt re-sent.",
        });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleDownloadFile = async (fileName: string) => {
    setDownloadError(null);

    // Reuse cached signed URL within the same browser session without burning extra download counts
    const cached = signedUrls[fileName];
    if (cached) {
      window.open(cached, "_blank", "noopener,noreferrer");
      toast.success(`Starting download: ${fileName}`);
      return;
    }

    setDownloadingFile(fileName);
    try {
      const res = await serveStoreDownload({ data: { token } });
      if (res.expired) {
        setDownloadData({
          expired: true,
          message:
            res.message ||
            "This download link has expired. Enter your email below to have the receipt re-sent.",
        });
        toast.error(res.message);
        return;
      }

      const returnedFiles = res.files ?? [];
      if (returnedFiles.length === 0) {
        setDownloadError("No downloadable files were found for this order.");
        toast.error("No downloadable files found.");
        return;
      }

      const urlMap: Record<string, string> = {};
      for (const f of returnedFiles) {
        urlMap[f.fileName] = f.signedUrl;
      }
      setSignedUrls(urlMap);

      setDownloadData((prev) => {
        if (!prev || prev.expired) return prev;
        const nextRemaining =
          typeof res.remainingDownloads === "number"
            ? res.remainingDownloads
            : Math.max(0, prev.remainingDownloads - 1);
        return {
          ...prev,
          remainingDownloads: nextRemaining,
          downloadsUsed: Math.max(0, prev.maxDownloads - nextRemaining),
        };
      });

      const target = returnedFiles.find((f) => f.fileName === fileName) || returnedFiles[0];
      if (target?.signedUrl) {
        window.open(target.signedUrl, "_blank", "noopener,noreferrer");
        toast.success(`Starting download: ${target.fileName}`);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Download failed. Please check your email receipt.";
      setDownloadError(msg);
      toast.error(msg);
    } finally {
      setDownloadingFile(null);
    }
  };

  const handleResendReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = resendEmail.trim().toLowerCase();
    if (!isValidEmail(cleaned)) {
      setResendError("Please enter a valid email address.");
      return;
    }
    setResendBusy(true);
    setResendError(null);
    try {
      await resendStoreDownloadReceipt({
        data: { email: cleaned, tokenOrOrderId: token },
      });
      setResendSuccess(true);
      toast.success("Receipt and fresh download link sent to your email!");
    } catch (err: unknown) {
      setResendError(
        err instanceof Error
          ? err.message
          : "Could not find a purchase matching this email. Please check the spelling.",
      );
    } finally {
      setResendBusy(false);
    }
  };

  const formatBytes = (bytes: number | null | undefined) => {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return ` • ${Math.round(bytes / 1024)} KB`;
    return ` • ${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-pale flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-xs">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo size="sm" />
          <Link
            to="/"
            className="text-xs font-semibold text-muted-foreground hover:text-ink transition flex items-center gap-1"
          >
            Back to website <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Main Download Card */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex items-center justify-center p-4 sm:p-8"
      >
        <div className="w-full max-w-lg bg-card rounded-3xl border border-border p-6 sm:p-10 shadow-sm space-y-6">
          {loading ? (
            <div
              className="py-12 flex flex-col items-center justify-center space-y-3"
              role="status"
            >
              <Loader2 className="h-8 w-8 text-primary animate-spin" aria-hidden="true" />
              <p className="text-sm font-semibold text-muted-foreground">
                Verifying secure download token...
              </p>
            </div>
          ) : !downloadData || downloadData.expired ? (
            /* Expired Download State & Resend Form */
            <div className="space-y-6 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Clock className="h-6 w-6" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold text-ink tracking-tight">
                  Download Link Expired
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {downloadData?.message ||
                    "This download link has expired. Enter your email below to have the receipt re-sent."}
                </p>
              </div>

              {resendSuccess ? (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-900 space-y-2"
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Receipt Sent!
                  </div>
                  <p className="text-muted-foreground">
                    We've emailed a new download link to <strong>{resendEmail}</strong>. Please
                    check your inbox.
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setResendSuccess(false)}
                    className="h-8 px-2 text-xs font-semibold text-primary"
                  >
                    Try a different email
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleResendReceipt} noValidate className="space-y-4">
                  {resendError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-start gap-2"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>{resendError}</div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="resend-email" className="text-xs font-semibold text-ink">
                      Purchase Email Address
                    </label>
                    <Input
                      id="resend-email"
                      type="email"
                      placeholder="you@domain.com"
                      value={resendEmail}
                      onChange={(e) => {
                        setResendEmail(e.target.value);
                        if (resendError) setResendError(null);
                      }}
                      required
                      className="h-11 text-sm"
                      disabled={resendBusy}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-11 font-bold text-sm bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                    disabled={resendBusy}
                  >
                    {resendBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Re-sending receipt...
                      </>
                    ) : (
                      "Re-send Download Link"
                    )}
                  </Button>
                </form>
              )}
            </div>
          ) : (
            /* Active Download State */
            <div className="space-y-6 animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 shrink-0 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold text-ink tracking-tight truncate">
                    {downloadData.productTitle || "Your Files Are Ready"}
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Remaining downloads: {downloadData.remainingDownloads} of{" "}
                    {downloadData.maxDownloads}
                  </p>
                </div>
              </div>

              {downloadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>{downloadError}</div>
                </div>
              )}

              {/* Files List */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Available Files ({downloadData.files.length})
                </div>

                {downloadData.files.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-pale/40 p-5 text-center text-xs text-muted-foreground">
                    No downloadable files are attached to this product yet. Please check your email
                    receipt or contact the creator.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {downloadData.files.map((file, idx) => {
                      const isBusy = downloadingFile === file.fileName;
                      const isCached = Boolean(signedUrls[file.fileName]);
                      return (
                        <div
                          key={file.id || idx}
                          className="p-4 rounded-2xl border border-border bg-pale/50 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText
                              className="h-5 w-5 text-primary shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-ink truncate">
                                {file.fileName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Digital File{formatBytes(file.sizeBytes)}
                                {isCached ? " • Ready" : ""}
                              </div>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleDownloadFile(file.fileName)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold shrink-0 transition"
                          >
                            {isBusy ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                Preparing...
                              </>
                            ) : (
                              <>
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                Download
                              </>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Download Expiry Info */}
              <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/30 text-xs text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  <span>Secure Expiring Link</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  This download link is cryptographically signed and valid for 30 days. You can
                  trigger up to {downloadData.maxDownloads} download sessions.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
