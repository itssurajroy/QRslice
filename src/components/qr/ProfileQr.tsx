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
  const paid = isPaid(plan);
  const qrColor = paid && color && /^#[0-9a-f]{6}$/i.test(color) ? color : "#4328D9";
  // Preview is exactly what downloads: Free carries the caption in the
  // image, Pro/Business gets the centre logo and no caption.
  const img = useQrDataUrl(username, qrSize(plan), qrColor, {
    watermark: !paid,
    logo: paid,
  });
  return (
    <div className="mt-2 flex flex-col items-center gap-3 rounded-3xl border border-page-fg/10 bg-page-card/95 p-5 text-center shadow-sm backdrop-blur-lg sm:p-6">
      <div className="max-w-full">
        <p className="text-sm font-extrabold text-page-fg">Scan to open this page</p>
        <p className="mt-0.5 break-all px-2 text-xs font-semibold leading-relaxed text-page-muted">
          {publicUrl(username)}
        </p>
      </div>
      <div className="relative inline-flex items-center justify-center">
        {img ? (
          <img
            src={img}
            alt={`QR code for ${publicUrl(username)}`}
            loading="eager"
            decoding="sync"
            className={`${compact ? "w-28" : "w-40"} h-auto max-w-full rounded-lg bg-white object-contain`}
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
      {!paid && (
        <p className="-mt-1 text-[11px] font-medium text-page-muted">
          Made with <span className="font-bold text-page-fg">QRslice</span>
        </p>
      )}
      <Button
        type="button"
        disabled={!img}
        onClick={async () => {
          if (!img) return;
          // The first-paint QR is an SVG; convert it so the saved file is
          // always a real PNG, even if clicked before the PNG upgrade lands.
          let png = img;
          if (img.startsWith("data:image/svg")) {
            const { renderCompositeQrPng, QRSLICE_LOGO_URL } = await import("@/lib/qr-engine");
            png = await renderCompositeQrPng({
              payload: publicUrl(username),
              width: qrSize(plan),
              margin: 4,
              darkColor: qrColor,
              lightColor: "#FFFFFF",
              moduleStyle: "rounded",
              eyeStyle: "rounded",
              backgroundShape: "rounded-card",
              shapeTint: "#EEEAFE",
              frameStyle: "banner-bottom",
              frameLabel: "SCAN ME",
              watermark: !paid,
              customLogoUrl: paid ? QRSLICE_LOGO_URL : null,
              errorCorrectionLevel: "H",
            });
          }
          downloadDataUrl(png, `qrslice-${username}.png`);
          toast.success("QR code downloaded");
        }}
        className="min-h-11 w-full rounded-full bg-page-btn px-5 py-2.5 text-sm font-semibold text-page-btn-fg transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        Download QR code (PNG)
      </Button>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(publicUrl(username));
            toast.success("Page link copied");
          } catch {
            toast.error("Could not copy the link");
          }
        }}
        className="min-h-11 rounded-full px-4 py-2 text-xs font-bold text-page-btn underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn"
      >
        Copy page link
      </button>
    </div>
  );
}
