import { publicUrl } from "@/lib/validation";
import { qrSize } from "@/lib/access";
import { isPaid } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { downloadDataUrl, useQrDataUrl } from "./qr-utils";

export function ProfileQr({
  username,
  compact,
  plan = "free",
  color,
}: {
  username: string;
  compact?: boolean;
  plan?: string;
  color?: string | null;
}) {
  const img = useQrDataUrl(
    username,
    qrSize(plan),
    isPaid(plan) && color && /^#[0-9a-f]{6}$/i.test(color) ? color : "#2E1065",
  );
  return (
    <div className="mt-2 flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-page-card p-6 text-center">
      <div className="relative inline-flex items-center justify-center">
        {img ? (
          <img
            src={img}
            alt={`QR code for ${publicUrl(username)}`}
            loading="eager"
            decoding="sync"
            className={compact ? "h-28 w-28 rounded-lg bg-white" : "h-40 w-40 rounded-lg bg-white"}
          />
        ) : (
          <div
            role="status"
            aria-label="Generating QR code"
            className={`${compact ? "h-28 w-28" : "h-40 w-40"} animate-pulse rounded-lg bg-muted flex items-center justify-center text-xs text-muted-foreground`}
          >
            Loading QR…
          </div>
        )}
      </div>
      <Button
        type="button"
        disabled={!img}
        onClick={() => {
          if (img) {
            downloadDataUrl(img, `qrslice-${username}.png`);
            toast.success("QR code downloaded");
          }
        }}
        className="rounded-xl bg-page-btn px-5 py-2.5 text-sm font-semibold text-page-btn-fg transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        Download QR code (PNG)
      </Button>
      <p className="text-xs text-page-muted">Scan to open this page</p>
    </div>
  );
}
