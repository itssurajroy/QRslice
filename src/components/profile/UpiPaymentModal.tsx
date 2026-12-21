import { useState, useEffect } from "react";
import QRCode from "qrcode";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  QrCode,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Info,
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

export function GooglePayLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
      <path
        fill="#4285F4"
        d="M17.64 12.2c0-.63-.06-1.25-.16-1.84H12v3.49h3.17a2.71 2.71 0 0 1-1.18 1.78v1.48h1.91c1.12-1.03 1.74-2.55 1.74-4.91z"
      />
      <path
        fill="#34A853"
        d="M12 18c1.62 0 2.98-.54 3.98-1.45l-1.91-1.48c-.54.36-1.23.58-2.07.58-1.56 0-2.89-1.05-3.36-2.47H6.67v1.53C7.66 16.69 9.68 18 12 18z"
      />
      <path
        fill="#FBBC05"
        d="M8.64 13.18c-.12-.36-.19-.75-.19-1.18 0-.43.07-.82.19-1.18V9.29H6.67A5.99 5.99 0 0 0 6 12c0 .97.24 1.88.67 2.71l1.97-1.53z"
      />
      <path
        fill="#EA4335"
        d="M12 8.35c.88 0 1.67.3 2.3.9l1.72-1.72C14.98 6.56 13.62 6 12 6 9.68 6 7.66 7.31 6.67 9.29l1.97 1.53c.47-1.42 1.8-2.47 3.36-2.47z"
      />
    </svg>
  );
}

export function PhonePeLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#5F259F" />
      <path
        fill="#FFFFFF"
        d="M26.8 10.2c-1.5-3-4.1-4-7.2-3-3.1 1-4.6 3.8-3.8 7l.8 3.2H11c-1.2 0-2.1.9-2.1 2.1 0 1.2.9 2.1 2.1 2.1h4.7l-3.3 16.2c-.2 1.2.5 2.4 1.8 2.6 1.2.2 2.4-.5 2.6-1.8l3.6-17h6.4c7.9 0 13.9-6 13.9-13.7 0-6.2-4.1-11.7-10.5-13.2l-3.3-5.7c-.4-.7-1.3-.9-2-.5-.7.4-.9 1.3-.5 2l2.5 4.7zm-2.3 16.8h-6.8l2-10.1h4.8c3.5 0 6.3 2.8 6.3 6.3 0 3.5-2.8 3.8-6.3 3.8z"
      />
    </svg>
  );
}

export function PaytmLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
      <g transform="translate(4, 14)">
        <text
          x="1"
          y="18"
          fill="#002E6E"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="17"
          letterSpacing="-0.5px"
        >
          Pay
        </text>
        <text
          x="26"
          y="15"
          fill="#00BAF2"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="14"
          letterSpacing="-0.3px"
        >
          tm
        </text>
      </g>
    </svg>
  );
}

export function BhimLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#005B5C" />
      <path fill="#00B276" d="M14 10h10l-4 14h-10z" />
      <path fill="#FFFFFF" d="M24 24h10l-4 14h-10z" />
    </svg>
  );
}

export function UpiGenericLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <path fill="#097939" d="M12 16h24l-6 16H6z" opacity="0.9" />
      <path fill="#ED7523" d="M22 16h14l-6 16H16z" />
    </svg>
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
      <DialogContent className="max-w-md w-full p-6 sm:rounded-3xl border border-border bg-card shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)]">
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
                className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3">
                  <GooglePayLogo className="w-8 h-8 rounded-lg shadow-2xs" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">Google Pay (GPay)</p>
                    <p className="text-[10px] text-muted-foreground">Direct app launch</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* PhonePe */}
              <button
                type="button"
                onClick={() => handleLaunchApp(`phonepe://pay${queryParams}`)}
                className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3">
                  <PhonePeLogo className="w-8 h-8 rounded-lg shadow-2xs" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">PhonePe</p>
                    <p className="text-[10px] text-muted-foreground">Direct app launch</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* Paytm */}
              <button
                type="button"
                onClick={() => handleLaunchApp(`paytmmp://pay${queryParams}`)}
                className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3">
                  <PaytmLogo className="w-8 h-8 rounded-lg shadow-2xs" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">Paytm</p>
                    <p className="text-[10px] text-muted-foreground">UPI & Wallet launch</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* BHIM / Other App */}
              <button
                type="button"
                onClick={() => handleLaunchApp(rawPayload)}
                className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 bg-card hover:bg-slate-50/70 shadow-xs transition group"
              >
                <div className="flex items-center gap-3">
                  <BhimLogo className="w-8 h-8 rounded-lg shadow-2xs" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">BHIM UPI</p>
                    <p className="text-[10px] text-muted-foreground">NPCI official app</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition group-hover:translate-x-0.5" />
              </button>

              {/* Generic / Native OS Resolver Button */}
              <button
                type="button"
                onClick={() => handleLaunchApp(rawPayload)}
                className="w-full mt-1.5 flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-xs shadow-md shadow-primary/20 hover:opacity-95 active:scale-[0.99] transition"
              >
                <UpiGenericLogo className="w-5 h-5 rounded-md" />
                <span>Open Any Installed UPI App</span>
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
                      <img
                        src="/logo-icon.png"
                        alt="QRslice"
                        className="h-full w-full object-contain"
                      />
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
