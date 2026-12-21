import { useEffect, useState } from "react";
import { publicUrl } from "@/lib/validation";
import {
  buildStyledQrSvg,
  renderCompositeQrPng,
  qrPresetById,
  QRSLICE_LOGO_URL,
} from "@/lib/qr-engine";

/**
 * Synchronous first-paint QR as a styled SVG data URL (rounded modules and
 * eyes in the default Violet Soft design), so the first frame already shows
 * a finished, scannable QR instead of a loading skeleton. The branded
 * composite PNG then swaps in from the effect below.
 */
export function buildSyncQrSvgDataUrl(username: string, dark = "#4328D9"): string | null {
  const safeDark = /^#[0-9a-fA-F]{6}$/.test(dark) ? dark : "#4328D9";
  const svg = buildStyledQrSvg(publicUrl(username), {
    width: 512,
    darkColor: safeDark,
    lightColor: "#FFFFFF",
    moduleStyle: "rounded",
    eyeStyle: "rounded",
    errorCorrectionLevel: "H",
  });
  if (!svg) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function useQrDataUrl(
  username: string,
  size = 512,
  dark = "#4328D9",
  options: { watermark?: boolean; logo?: boolean } = {},
) {
  const watermark = options.watermark ?? true;
  const logo = options.logo ?? false;
  const preset = qrPresetById("violet-soft");
  // Start with the synchronous QR so first paint already shows a real code.
  const [url, setUrl] = useState<string | null>(() => buildSyncQrSvgDataUrl(username, dark));
  useEffect(() => {
    let alive = true;
    const payload = publicUrl(username);

    // If the username or colour changed, refresh the synchronous QR first.
    const syncUrl = buildSyncQrSvgDataUrl(username, dark);
    if (syncUrl) setUrl(syncUrl);

    // Designed composite: Free keeps the Violet Soft preset plus caption;
    // Pro keeps its chosen colour, centre logo and no caption.
    renderCompositeQrPng({
      payload,
      width: size,
      margin: 4,
      darkColor: dark,
      lightColor: "#FFFFFF",
      moduleStyle: preset.moduleStyle,
      eyeStyle: preset.eyeStyle,
      backgroundShape: preset.backgroundShape,
      shapeTint: preset.shapeTint,
      frameStyle: "banner-bottom",
      frameLabel: "SCAN ME",
      watermark,
      customLogoUrl: logo ? QRSLICE_LOGO_URL : null,
      logoHaloShape: "circle",
      errorCorrectionLevel: "H",
    })
      .then((compositeUrl) => {
        if (alive && compositeUrl && compositeUrl.startsWith("data:image/")) {
          setUrl(compositeUrl);
        }
      })
      .catch(() => {
        // Keep the styled synchronous QR already on screen.
      });

    return () => {
      alive = false;
    };
  }, [username, size, dark, watermark, logo, preset]);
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
