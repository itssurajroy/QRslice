import { useState, useEffect } from "react";
import QRCode from "qrcode";
import { siGooglepay, siPhonepe, siPaytm } from "simple-icons";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  QrCode,
  Smartphone,
  Copy,
  Check,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { buildUpiPayload } from "@/lib/qr-engine";

export interface UpiPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  upiId: string;
  creatorName: string;
  amount: number;
  note?: string;
  preview?: boolean;
  initialTab?: "apps" | "scan";
}

function SimpleIconTile({
  path,
  hex,
  title,
  className = "w-11 h-11",
}: {
  path: string;
  hex: string;
  title: string;
  className?: string;
}) {
  return (
    <span
      className={`${className} rounded-xl bg-white border border-border/80 flex items-center justify-center shrink-0 p-2 shadow-2xs`}
    >
      <svg
        role="img"
        aria-label={title}
        viewBox="0 0 24 24"
        className="w-full h-full object-contain"
        fill={`#${hex}`}
      >
        <path d={path} />
      </svg>
    </span>
  );
}

export function GooglePayLogo({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <SimpleIconTile
      path={siGooglepay.path}
      hex={siGooglepay.hex}
      title="Google Pay"
      className={className}
    />
  );
}

export function PhonePeLogo({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <SimpleIconTile
      path={siPhonepe.path}
      hex={siPhonepe.hex}
      title="PhonePe"
      className={className}
    />
  );
}

export function PaytmLogo({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <SimpleIconTile path={siPaytm.path} hex={siPaytm.hex} title="Paytm" className={className} />
  );
}

export function BhimLogo({ className = "w-11 h-11" }: { className?: string }) {
  // Clean text wordmark fallback: BHIM is not included in simple-icons
  return (
    <span
      role="img"
      aria-label="BHIM UPI"
      className={`${className} rounded-xl bg-white border border-border/80 flex items-center justify-center shrink-0 shadow-2xs select-none`}
    >
      <span className="text-[11px] font-black tracking-tight text-[#005B5C]">BHIM</span>
    </span>
  );
}

export function UpiGenericLogo({ className = "w-6 h-6" }: { className?: string }) {
  // Clean text wordmark fallback: UPI is not included in simple-icons
  return (
    <span
      role="img"
      aria-label="UPI"
      className={`${className} rounded-md bg-white/95 text-[#2E1065] text-[9px] font-black tracking-tight flex items-center justify-center shrink-0 px-1 select-none`}
    >
      UPI
    </span>
  );
}

export function UpiPaymentModal({
  open,
  onOpenChange,
  upiId,
  creatorName,
  amount,
  note,
  preview = false,
  initialTab,
}: UpiPaymentModalProps) {
  const [tab, setTab] = useState<"apps" | "scan">("apps");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-detect if user is on mobile or use initialTab if provided
  useEffect(() => {
    if (open && typeof window !== "undefined") {
      if (initialTab) {
        setTab(initialTab);
      } else {
        const isMobile =
          /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
            navigator.userAgent,
          ) || window.innerWidth < 768;
        setTab(isMobile ? "apps" : "scan");
      }
    }
  }, [open, initialTab]);

  // Generate dynamic QR Code whenever upiId or amount changes
  useEffect(() => {
    if (!upiId) return;

    const payload = buildUpiPayload({
      upiId: upiId.trim(),
      name: creatorName.trim() || upiId.trim(),
      amount: amount > 0 ? amount : undefined,
      note: note || `Payment to ${creatorName || upiId}`,
    });

    QRCode.toDataURL(payload, {
      width: 480,
      margin: 1.5,
      color: {
        dark: "#2E1065",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "H",
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch(() => setQrCodeDataUrl(null));
  }, [upiId, creatorName, amount, note]);

  const rawPayload = buildUpiPayload({
    upiId: upiId.trim(),
    name: creatorName.trim() || upiId.trim(),
    amount: amount > 0 ? amount : undefined,
    note: note || `Payment to ${creatorName || upiId}`,
  });

  const queryParams = new URL(rawPayload.replace("upi://pay?", "https://upi.org/?")).search;

  const handleCopyUpiId = () => {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId.trim());
    setCopied(true);
    toast.success("UPI ID copied to clipboard!");
    setTimeout(() => setCopied(false), 2200);
  };

  const handleLaunchApp = (scheme: string) => {
    if (preview) {
      toast.info("Preview mode: payment app launch simulated.");
      return;
    }
    // Deep link invocation for target app
    window.location.href = scheme;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md w-full p-5 sm:p-6 rounded-3xl border border-border bg-card shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)]">
        <DialogHeader className="text-left space-y-1">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" /> 0% Platform Fee
            </span>
            <div className="text-right">
              <span className="text-xl font-extrabold text-violet-ink dark:text-violet-300">
                ₹{amount}
              </span>
            </div>
          </div>
          <DialogTitle className="text-lg font-bold text-ink">
            Pay {creatorName || `@${upiId.split("@")[0]}`}
          </DialogTitle>
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
            <span className="truncate font-mono">UPI ID: {upiId}</span>
            <button
              type="button"
              onClick={handleCopyUpiId}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline ml-2 flex-shrink-0"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copied ? "Copied" : "Copy ID"}
            </button>
          </div>
        </DialogHeader>

        {/* Tab Switcher: Phone Apps vs QR Scanner */}
        <div className="grid grid-cols-2 p-1 bg-muted/70 rounded-xl mt-3 text-xs font-bold text-center border border-border/60">
          <button
            type="button"
            onClick={() => setTab("apps")}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              tab === "apps"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Smartphone className="h-4 w-4" />
            <span>Pay on Phone</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("scan")}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              tab === "scan"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>Scan QR Code</span>
          </button>
        </div>

        {tab === "apps" ? (
          /* View 1: Available Payment Apps on Phone */
          <div className="space-y-4 pt-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tap any app below to open it directly on your phone with ₹{amount} prefilled:
            </p>

            <div className="grid grid-cols-1 gap-2.5">
              {/* Google Pay */}
              <button
                type="button"
                onClick={() => handleLaunchApp(`tez://upi/pay${queryParams}`)}
                className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GooglePayLogo className="w-11 h-11" />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">Google Pay (GPay)</p>
                    <p className="text-[11px] text-muted-foreground">Direct app launch</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* PhonePe */}
              <button
                type="button"
                onClick={() => handleLaunchApp(`phonepe://pay${queryParams}`)}
                className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PhonePeLogo className="w-11 h-11" />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">PhonePe</p>
                    <p className="text-[11px] text-muted-foreground">Direct app launch</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* Paytm */}
              <button
                type="button"
                onClick={() => handleLaunchApp(`paytmmp://pay${queryParams}`)}
                className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PaytmLogo className="w-11 h-11" />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">Paytm</p>
                    <p className="text-[11px] text-muted-foreground">UPI &amp; Wallet launch</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* BHIM / Other App */}
              <button
                type="button"
                onClick={() => handleLaunchApp(rawPayload)}
                className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BhimLogo className="w-11 h-11" />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">BHIM UPI</p>
                    <p className="text-[11px] text-muted-foreground">NPCI official app</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* Generic / Native OS Resolver Button */}
              <button
                type="button"
                onClick={() => handleLaunchApp(rawPayload)}
                className="w-full min-h-[48px] mt-1.5 flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-xs shadow-md shadow-primary/20 hover:opacity-95 active:scale-[0.99] transition"
              >
                <UpiGenericLogo className="h-5 w-auto" />
                <span>Open Any Installed UPI App</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>

            <p className="text-[10px] text-center text-muted-foreground pt-1">
              Selecting "Any Installed UPI App" scans your phone and opens your device's native app
              chooser dialog.
            </p>
          </div>
        ) : (
          /* View 2: Scan with Phone (Dynamic QR Code) */
          <div className="space-y-4 pt-3 text-center">
            <div className="relative mx-auto w-64 h-64 p-3 bg-white rounded-3xl border border-border shadow-md flex items-center justify-center">
              {qrCodeDataUrl ? (
                <>
                  <img
                    src={qrCodeDataUrl}
                    alt={`UPI QR code to pay ₹${amount} to ${creatorName || upiId}`}
                    className="w-full h-full object-contain"
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md p-1.5 border border-border/80">
                      <img src="/icon.png" alt="QRslice" className="h-full w-full object-contain" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground text-xs">
                  <QrCode className="h-10 w-10 mb-2 animate-pulse" />
                  <span>Generating QR Code...</span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-foreground">
                Point your phone camera or any UPI app at this code
              </p>
              <p className="text-[11px] text-muted-foreground">
                Works instantly with Google Pay, PhonePe, Paytm, CRED, BHIM, and bank apps.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-muted/40 rounded-2xl border border-border/60 text-left space-y-1 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span className="text-muted-foreground">Recipient</span>
                <span className="text-foreground font-bold">{creatorName || upiId}</span>
              </div>
              <div className="flex items-center justify-between font-semibold">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-emerald-600 font-extrabold">₹{amount}.00</span>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
