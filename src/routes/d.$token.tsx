import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Download,
  AlertCircle,
  CheckCircle2,
  FileText,
  Mail,
  Loader2,
  Clock,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serveStoreDownload, resendStoreDownloadReceipt } from "@/lib/store.functions";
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

export function DownloadTokenPage() {
  const { token } = Route.useParams();

  const [loading, setLoading] = useState(true);
  const [downloadData, setDownloadData] = useState<{
    expired: boolean;
    message?: string;
    files?: { fileName: string; signedUrl: string; sizeBytes?: number }[];
    remainingDownloads?: number;
    expiresAt?: string;
  } | null>(null);

  // Resend form state for expired links
  const [resendEmail, setResendEmail] = useState("");
  const [resendBusy, setResendBusy] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void serveStoreDownload({ data: { token } })
      .then((res) => {
        if (active) {
          setDownloadData(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setDownloadData({
            expired: true,
            message:
              err instanceof Error
                ? err.message
                : "This download link has expired. Enter your email below to have the receipt re-sent.",
          });
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleResendReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim() || !resendEmail.includes("@")) {
      setResendError("Please enter a valid email address.");
      return;
    }
    setResendBusy(true);
    setResendError(null);
    try {
      await resendStoreDownloadReceipt({
        data: { email: resendEmail.trim().toLowerCase(), tokenOrOrderId: token },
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
            Back to website <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </header>

      {/* Main Download Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg bg-card rounded-3xl border border-border p-6 sm:p-10 shadow-sm space-y-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <p className="text-sm font-semibold text-muted-foreground">
                Verifying secure download token...
              </p>
            </div>
          ) : downloadData?.expired ? (
            /* Expired Download State & Resend Form */
            <div className="space-y-6 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Clock className="h-6 w-6" />
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold text-ink tracking-tight">
                  Download Link Expired
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  This download link has expired. Enter your email below to have the receipt re-sent.
                </p>
              </div>

              {resendSuccess ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-900 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Receipt Sent!
                  </div>
                  <p className="text-muted-foreground">
                    We've emailed a new download link to <strong>{resendEmail}</strong>. Please check your inbox.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleResendReceipt} className="space-y-4">
                  {resendError && (
                    <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>{resendError}</div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-ink">Purchase Email Address</label>
                    <Input
                      type="email"
                      placeholder="you@domain.com"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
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
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold text-ink tracking-tight">
                    Your Files Are Ready
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Remaining downloads: {downloadData?.remainingDownloads ?? 5} of 5
                  </p>
                </div>
              </div>

              {/* Files List */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Available Files
                </div>
                <div className="space-y-2.5">
                  {downloadData?.files?.map((file, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border border-border bg-pale/50 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <FileText className="h-5 w-5 text-primary shrink-0" />
                        <div className="truncate">
                          <div className="font-semibold text-sm text-ink truncate">{file.fileName}</div>
                          <div className="text-xs text-muted-foreground">
                            Digital File{formatBytes(file.sizeBytes)}
                          </div>
                        </div>
                      </div>

                      <a
                        href={file.signedUrl}
                        download={file.fileName}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold shrink-0 transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Download Expiry Warning */}
              <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/30 text-xs text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span>Secure Expiring Link</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  This download link is cryptographically signed and valid for 30 days. You can download each file up to 5 times.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}