import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { publicUrl } from "@/lib/validation";
import { qrSize } from "@/lib/access";
import { isPaid } from "@/lib/plans";
import { renderCompositeQrPng, QRSLICE_LOGO_URL } from "@/lib/qr-engine";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function useQrDataUrl(username: string, size = 512, dark = "#2E1065") {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    renderCompositeQrPng({
      payload: publicUrl(username),
      width: size,
      margin: 2,
      darkColor: dark,
      lightColor: "#FFFFFF",
      customLogoUrl: QRSLICE_LOGO_URL,
      logoHaloShape: "circle",
      errorCorrectionLevel: "H",
    })
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {
        // Fallback for non-canvas environments / JSDOM test runner
        QRCode.toDataURL(publicUrl(username), {
          width: size,
          margin: 2,
          color: { dark, light: "#FFFFFF" },
          errorCorrectionLevel: "H",
        })
          .then((u) => alive && setUrl(u))
          .catch(() => alive && setUrl(null));
      });
    return () => {
      alive = false;
    };
  }, [username, size, dark]);
  return url;
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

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
            loading="lazy"
            decoding="async"
            className={compact ? "h-28 w-28 rounded-lg" : "h-40 w-40 rounded-lg"}
          />
        ) : (
          <div
            className={`${compact ? "h-28 w-28" : "h-40 w-40"} animate-pulse rounded-lg bg-muted`}
          />
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className={`flex items-center justify-center rounded-full bg-white shadow-md p-1 border border-border/80 ${
              compact ? "h-7 w-7" : "h-9 w-9"
            }`}
          >
            <img
              src={QRSLICE_LOGO_URL}
              alt="QRslice"
              className="h-full w-full object-contain"
            />
          </div>
        </div>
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
