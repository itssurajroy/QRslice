import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { publicUrl } from "@/lib/validation";
import { renderCompositeQrPng, QRSLICE_LOGO_URL } from "@/lib/qr-engine";

export function useQrDataUrl(username: string, size = 512, dark = "#17142B") {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const payload = publicUrl(username);

    // Render a guaranteed plain QR matrix immediately so it never hangs or degrades to logo-only
    QRCode.toDataURL(payload, {
      width: size,
      margin: 2,
      color: { dark, light: "#FFFFFF" },
      errorCorrectionLevel: "H",
    })
      .then((plainUrl) => {
        if (alive) setUrl(plainUrl);
      })
      .catch(() => {
        if (alive) setUrl(null);
      });

    // Upgrade to branded composite QR once ready
    renderCompositeQrPng({
      payload,
      width: size,
      margin: 2,
      darkColor: dark,
      lightColor: "#FFFFFF",
      customLogoUrl: QRSLICE_LOGO_URL,
      logoHaloShape: "circle",
      errorCorrectionLevel: "H",
    })
      .then((compositeUrl) => {
        if (alive && compositeUrl && compositeUrl.startsWith("data:image/")) {
          setUrl(compositeUrl);
        }
      })
      .catch(() => {
        // Keep the plain QR matrix already rendered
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
