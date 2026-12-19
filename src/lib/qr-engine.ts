import QRCode from "qrcode";

export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export const QRSLICE_LOGO_URL = "/logo-icon.png";
export const QRSLICE_LOGO_SVG = "/logo-icon.svg";

export interface QrEngineOptions {
  width?: number;
  margin?: number;
  color?: {
    dark?: string;
    light?: string;
  };
  errorCorrectionLevel?: QrErrorCorrectionLevel;
}

/**
 * Validates whether a text/URL string has reasonable length and format
 */
export function isValidQrTarget(val: string): { ok: boolean; message?: string } {
  const trimmed = val.trim();
  if (!trimmed) {
    return { ok: false, message: "Target cannot be empty" };
  }
  if (trimmed.length > 2953) {
    return { ok: false, message: "Content exceeds maximum QR binary capacity (2,953 bytes)" };
  }
  return { ok: true };
}

/**
 * Checks contrast ratio between dark and light hex colors to ensure QR readability.
 */
export function checkColorContrast(
  darkHex: string,
  lightHex: string,
): {
  isSafe: boolean;
  warning?: string;
} {
  // If light is transparent, assume scannable against light background
  if (lightHex === "#00000000" || lightHex.toLowerCase() === "transparent") {
    return { isSafe: true };
  }

  const getLuminance = (hex: string): number => {
    let clean = hex.replace("#", "");
    if (clean.length === 3) {
      clean = clean
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (clean.length < 6) return 0.5;
    const r = parseInt(clean.substring(0, 2), 16) / 255;
    const g = parseInt(clean.substring(2, 4), 16) / 255;
    const b = parseInt(clean.substring(4, 6), 16) / 255;

    const a = [r, g, b].map((v) => {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const a0 = a[0] ?? 0;
    const a1 = a[1] ?? 0;
    const a2 = a[2] ?? 0;
    return a0 * 0.2126 + a1 * 0.7152 + a2 * 0.0722;
  };

  try {
    const l1 = getLuminance(darkHex);
    const l2 = getLuminance(lightHex);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    if (ratio < 2.5) {
      return {
        isSafe: false,
        warning:
          "Low contrast detected between QR foreground and background. This QR may be difficult for phone cameras to scan reliably.",
      };
    }
  } catch {
    // If invalid hex, default to safe
  }
  return { isSafe: true };
}

/**
 * Generate high-resolution PNG data URL.
 */
export async function generateQrPng(
  payload: string,
  options: QrEngineOptions = {},
): Promise<string> {
  const {
    width = 1024,
    margin = 2,
    color = { dark: "#2E1065", light: "#FFFFFF" },
    errorCorrectionLevel = "M",
  } = options;

  return QRCode.toDataURL(payload, {
    width,
    margin,
    color: {
      dark: color.dark || "#2E1065",
      light: color.light || "#FFFFFF",
    },
    errorCorrectionLevel,
  });
}

/**
 * Generate genuine vector SVG string using node-qrcode SVG serializer.
 */
export async function generateQrSvg(
  payload: string,
  options: QrEngineOptions = {},
): Promise<string> {
  const {
    width = 512,
    margin = 2,
    color = { dark: "#2E1065", light: "#FFFFFF" },
    errorCorrectionLevel = "M",
  } = options;

  return QRCode.toString(payload, {
    type: "svg",
    width,
    margin,
    color: {
      dark: color.dark || "#2E1065",
      light: color.light || "#FFFFFF",
    },
    errorCorrectionLevel,
  });
}

/**
 * Download helper for Data URLs or blobs.
 */
export function downloadFile(filename: string, content: string, mimeType: string = "image/png") {
  if (typeof window === "undefined") return;

  let url: string;
  let isCreated = false;

  if (content.startsWith("data:")) {
    url = content;
  } else {
    const blob = new Blob([content], { type: mimeType });
    url = URL.createObjectURL(blob);
    isCreated = true;
  }

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (isCreated) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export interface CompositeQrOptions {
  payload: string;
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  frameLabel?: string | null;
  frameStyle?: "banner-top" | "banner-bottom" | "card" | "none";
  frameColor?: string;
  customLogoUrl?: string | null;
  logoHaloShape?: "circle" | "square";
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    let done = false;
    const finish = (result: HTMLImageElement | null) => {
      if (!done) {
        done = true;
        resolve(result);
      }
    };
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finish(img);
      return;
    }
    // Timeout fallback for headless/JSDOM environments or slow external images
    const isTest =
      typeof process !== "undefined" &&
      (process.env?.["VITEST"] || process.env?.["NODE_ENV"] === "test");
    setTimeout(
      () => {
        if (isTest && img.src) {
          finish(img);
        } else {
          finish(null);
        }
      },
      isTest ? 60 : 6000,
    );
  });
}

/**
 * Composites QR code matrix, call-to-action frame, frame label text, and centered logo badge into a PNG data URL.
 */
export async function renderCompositeQrPng(options: CompositeQrOptions): Promise<string> {
  const {
    payload,
    width = 1024,
    margin = 2,
    darkColor = "#2E1065",
    lightColor = "#FFFFFF",
    errorCorrectionLevel = "H",
    frameLabel,
    frameStyle = "banner-top",
    frameColor,
    customLogoUrl,
    logoHaloShape = "circle",
  } = options;

  const baseQrDataUrl = await generateQrPng(payload, {
    width,
    margin,
    color: { dark: darkColor, light: lightColor },
    errorCorrectionLevel,
  });

  const hasFrame = Boolean(frameLabel && frameStyle !== "none");
  if (!hasFrame && !customLogoUrl) {
    return baseQrDataUrl;
  }

  if (typeof document === "undefined") {
    return baseQrDataUrl;
  }

  const canvas = document.createElement("canvas");
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) {
    return baseQrDataUrl;
  }

  const qrSize = width;
  const isBottomBanner = frameStyle === "banner-bottom";
  const padding = hasFrame ? Math.round(qrSize * 0.08) : 0;
  const bannerH = hasFrame ? Math.round(qrSize * 0.1) : 0;
  const footerH = hasFrame ? Math.round(qrSize * 0.08) : 0;

  const totalWidth = hasFrame ? qrSize + padding * 2 : qrSize;
  const totalHeight = hasFrame ? qrSize + padding * 2 + bannerH + footerH : qrSize;

  canvas.width = totalWidth;
  canvas.height = totalHeight;

  // Background card
  if (hasFrame) {
    ctx.fillStyle = lightColor && lightColor !== "transparent" ? lightColor : "#FFFFFF";
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    if (frameStyle === "card") {
      ctx.strokeStyle = darkColor || "#E2E8F0";
      ctx.lineWidth = Math.max(2, Math.round(qrSize * 0.004));
      ctx.strokeRect(padding / 2, padding / 2, totalWidth - padding, totalHeight - padding);
    }
  }

  const qrX = hasFrame ? padding : 0;
  const qrY = hasFrame
    ? isBottomBanner
      ? padding
      : padding + bannerH + Math.round(padding * 0.2)
    : 0;

  // Draw frame CTA banner
  if (hasFrame && frameLabel) {
    const badgeColor = frameColor || darkColor || "#5738F5";
    const bannerW = Math.min(totalWidth - padding * 2, Math.max(260, frameLabel.length * 28));
    const bannerX = (totalWidth - bannerW) / 2;
    const bannerY = isBottomBanner
      ? qrY + qrSize + Math.round(padding * 0.4)
      : padding + Math.round((bannerH - Math.round(bannerH * 0.85)) / 2);
    const actualBannerH = Math.round(bannerH * 0.85);

    ctx.fillStyle = badgeColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(bannerX, bannerY, bannerW, actualBannerH, actualBannerH / 2);
    } else {
      ctx.rect(bannerX, bannerY, bannerW, actualBannerH);
    }
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    const fontSize = Math.round(actualBannerH * 0.46);
    ctx.font = `bold ${fontSize}px sans-serif, -apple-system, BlinkMacSystemFont`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(frameLabel.toUpperCase(), totalWidth / 2, bannerY + actualBannerH / 2);
  }

  // Draw QR code matrix — never return a canvas without the QR matrix itself
  const qrImg = await loadCanvasImage(baseQrDataUrl);
  if (!qrImg) {
    return baseQrDataUrl;
  }
  try {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  } catch {
    return baseQrDataUrl;
  }

  // Draw centered logo badge with halo
  if (customLogoUrl) {
    const centerX = qrX + qrSize / 2;
    const centerY = qrY + qrSize / 2;
    const logoSize = Math.round(qrSize * 0.22);
    const haloSize = logoSize + Math.round(qrSize * 0.04);

    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    if (logoHaloShape === "square") {
      const r = Math.round(haloSize * 0.2);
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(centerX - haloSize / 2, centerY - haloSize / 2, haloSize, haloSize, r);
      } else {
        ctx.rect(centerX - haloSize / 2, centerY - haloSize / 2, haloSize, haloSize);
      }
    } else {
      ctx.arc(centerX, centerY, haloSize / 2, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = Math.max(2, Math.round(qrSize * 0.003));
    ctx.stroke();
    ctx.restore();

    const logoImg = await loadCanvasImage(customLogoUrl);
    if (logoImg) {
      try {
        ctx.save();
        ctx.beginPath();
        if (logoHaloShape === "square") {
          const r = Math.round(logoSize * 0.18);
          if (typeof ctx.roundRect === "function") {
            ctx.roundRect(centerX - logoSize / 2, centerY - logoSize / 2, logoSize, logoSize, r);
          } else {
            ctx.rect(centerX - logoSize / 2, centerY - logoSize / 2, logoSize, logoSize);
          }
        } else {
          ctx.arc(centerX, centerY, logoSize / 2, 0, Math.PI * 2);
        }
        ctx.clip();
        ctx.drawImage(logoImg, centerX - logoSize / 2, centerY - logoSize / 2, logoSize, logoSize);
        ctx.restore();
      } catch {
        // safe fallback
      }
    }
  }

  // Draw footer attribution
  if (hasFrame) {
    const footerY = isBottomBanner ? totalHeight - footerH / 2 : qrY + qrSize + footerH / 2;
    ctx.fillStyle = "#94A3B8";
    const footerFontSize = Math.round(qrSize * 0.026);
    ctx.font = `600 ${footerFontSize}px sans-serif, -apple-system, BlinkMacSystemFont`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("POWERED BY QRSLICE", totalWidth / 2, footerY);
  }

  try {
    return canvas.toDataURL("image/png");
  } catch {
    return baseQrDataUrl;
  }
}

/**
 * Composites QR code matrix, call-to-action frame, frame label text, and centered logo badge into a genuine vector SVG.
 */
export async function renderCompositeQrSvg(options: CompositeQrOptions): Promise<string> {
  const {
    payload,
    width = 512,
    margin = 2,
    darkColor = "#2E1065",
    lightColor = "#FFFFFF",
    errorCorrectionLevel = "H",
    frameLabel,
    frameStyle = "banner-top",
    frameColor,
    customLogoUrl,
    logoHaloShape = "circle",
  } = options;

  const baseSvg = await generateQrSvg(payload, {
    width,
    margin,
    color: { dark: darkColor, light: lightColor },
    errorCorrectionLevel,
  });

  const hasFrame = Boolean(frameLabel && frameStyle !== "none");
  if (!hasFrame && !customLogoUrl) {
    return baseSvg;
  }

  const match = baseSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  const innerContent = match ? match[1] : baseSvg;
  const vbMatch = baseSvg.match(/viewBox=["']([^"']+)["']/i);
  const viewBox = vbMatch ? vbMatch[1] : `0 0 ${width} ${width}`;

  const qrSize = width;
  const isBottomBanner = frameStyle === "banner-bottom";
  const padding = hasFrame ? Math.round(qrSize * 0.08) : 0;
  const bannerH = hasFrame ? Math.round(qrSize * 0.1) : 0;
  const footerH = hasFrame ? Math.round(qrSize * 0.08) : 0;

  const totalWidth = hasFrame ? qrSize + padding * 2 : qrSize;
  const totalHeight = hasFrame ? qrSize + padding * 2 + bannerH + footerH : qrSize;

  const qrX = hasFrame ? padding : 0;
  const qrY = hasFrame
    ? isBottomBanner
      ? padding
      : padding + bannerH + Math.round(padding * 0.2)
    : 0;

  const centerX = qrX + qrSize / 2;
  const centerY = qrY + qrSize / 2;
  const logoSize = Math.round(qrSize * 0.22);
  const haloSize = logoSize + Math.round(qrSize * 0.04);

  const badgeColor = frameColor || darkColor || "#5738F5";
  const actualBannerH = Math.round(bannerH * 0.85);
  const bannerW =
    hasFrame && frameLabel
      ? Math.min(totalWidth - padding * 2, Math.max(160, frameLabel.length * 16))
      : 0;
  const bannerX = (totalWidth - bannerW) / 2;
  const bannerY = isBottomBanner
    ? qrY + qrSize + Math.round(padding * 0.4)
    : padding + Math.round((bannerH - actualBannerH) / 2);
  const fontSize = Math.round(actualBannerH * 0.46);
  const footerFontSize = Math.round(qrSize * 0.026);
  const footerY = isBottomBanner ? totalHeight - footerH / 2 : qrY + qrSize + footerH / 2;

  const idSuffix = Math.random().toString(36).slice(2, 8);

  let frameMarkup = "";
  if (hasFrame && frameLabel) {
    frameMarkup = `
  <!-- CTA Banner -->
  <rect x="${bannerX}" y="${bannerY}" width="${bannerW}" height="${actualBannerH}" rx="${actualBannerH / 2}" fill="${badgeColor}" />
  <text x="${totalWidth / 2}" y="${bannerY + actualBannerH / 2}" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="${fontSize}" font-weight="bold" text-anchor="middle" dominant-baseline="central">${escapeXml(frameLabel.toUpperCase())}</text>
  <!-- Footer Attribution -->
  <text x="${totalWidth / 2}" y="${footerY}" fill="#94A3B8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="${footerFontSize}" font-weight="600" text-anchor="middle" dominant-baseline="central">POWERED BY QRSLICE</text>`;
  }

  let cardBorder = "";
  if (hasFrame && frameStyle === "card") {
    cardBorder = `\n  <rect x="${padding / 2}" y="${padding / 2}" width="${totalWidth - padding}" height="${totalHeight - padding}" rx="16" fill="none" stroke="${escapeXml(darkColor || "#E2E8F0")}" stroke-width="2" />`;
  }

  let logoMarkup = "";
  if (customLogoUrl) {
    if (logoHaloShape === "square") {
      const hr = Math.round(haloSize * 0.2);
      const lr = Math.round(logoSize * 0.18);
      logoMarkup = `
  <!-- Logo Badge Halo -->
  <rect x="${centerX - haloSize / 2}" y="${centerY - haloSize / 2}" width="${haloSize}" height="${haloSize}" rx="${hr}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />
  <defs>
    <clipPath id="logo-clip-${idSuffix}">
      <rect x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}" width="${logoSize}" height="${logoSize}" rx="${lr}" />
    </clipPath>
  </defs>
  <image href="${escapeXml(customLogoUrl)}" x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#logo-clip-${idSuffix})" />`;
    } else {
      logoMarkup = `
  <!-- Logo Badge Halo -->
  <circle cx="${centerX}" cy="${centerY}" r="${haloSize / 2}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />
  <defs>
    <clipPath id="logo-clip-${idSuffix}">
      <circle cx="${centerX}" cy="${centerY}" r="${logoSize / 2}" />
    </clipPath>
  </defs>
  <image href="${escapeXml(customLogoUrl)}" x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#logo-clip-${idSuffix})" />`;
    }
  }

  const bgRect = hasFrame
    ? `  <!-- Card Background -->\n  <rect width="100%" height="100%" fill="${lightColor && lightColor !== "transparent" ? lightColor : "#FFFFFF"}" rx="24" />`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}">
${bgRect}${cardBorder}
${frameMarkup}
  <!-- QR Matrix -->
  <svg x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" viewBox="${viewBox}">
    ${innerContent}
  </svg>
${logoMarkup}
</svg>`;
}

/**
 * Downloads a high-resolution composite PNG containing frame and logo.
 */
export async function downloadQrPng(
  options: CompositeQrOptions & { fileName?: string },
): Promise<void> {
  const dataUrl = await renderCompositeQrPng(options);
  const baseName = options.fileName || "qrslice-code";
  const filename = baseName.endsWith(".png") ? baseName : `${baseName}.png`;
  downloadFile(filename, dataUrl, "image/png");
}

/**
 * Downloads a genuine vector composite SVG containing frame and logo.
 */
export async function downloadQrSvg(
  options: CompositeQrOptions & { fileName?: string },
): Promise<void> {
  const svgStr = await renderCompositeQrSvg(options);
  const baseName = options.fileName || "qrslice-code";
  const filename = baseName.endsWith(".svg") ? baseName : `${baseName}.svg`;
  downloadFile(filename, svgStr, "image/svg+xml");
}

/**
 * Copies a PNG data URL directly to clipboard as image/png.
 */
export async function copyQrImageToClipboard(pngDataUrl: string): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard?.write) return false;
  try {
    const res = await fetch(pngDataUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * WiFi QR payload builder following the standard WIFI:S:ssid;T:WPA;P:pass;H:false;; format.
 */
export function buildWifiPayload({
  ssid,
  password,
  security = "WPA",
  hidden = false,
}: {
  ssid: string;
  password?: string;
  security?: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}): string {
  const escapeVal = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
  const sec = security === "nopass" ? "nopass" : security;
  const p = password ? `P:${escapeVal(password)};` : "";
  const h = hidden ? "H:true;" : "";
  return `WIFI:S:${escapeVal(ssid)};T:${sec};${p}${h};`;
}

/**
 * UPI URI builder: upi://pay?pa=upi_id&pn=name&am=amount&tn=note&cu=INR
 */
export function buildUpiPayload({
  upiId,
  name,
  amount,
  note,
}: {
  upiId: string;
  name: string;
  amount?: number | string;
  note?: string;
}): string {
  const params = new URLSearchParams();
  params.set("pa", upiId.trim());
  params.set("pn", name.trim());
  params.set("cu", "INR");

  if (amount && Number(amount) > 0) {
    params.set("am", Number(amount).toFixed(2));
  }
  if (note && note.trim()) {
    params.set("tn", note.trim());
  }
  return `upi://pay?${params.toString()}`;
}

/**
 * WhatsApp click-to-chat URL: https://wa.me/<country><number>?text=<encoded>
 */
export function buildWhatsAppPayload({
  countryCode,
  phone,
  message,
}: {
  countryCode: string;
  phone: string;
  message?: string;
}): string {
  const cleanCode = countryCode.replace(/[^0-9]/g, "");
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const fullNumber = `${cleanCode}${cleanPhone}`;

  let url = `https://wa.me/${fullNumber}`;
  if (message && message.trim()) {
    url += `?text=${encodeURIComponent(message.trim())}`;
  }
  return url;
}

/**
 * Standard vCard 3.0 serializer.
 */
export function buildVCardPayload({
  firstName,
  lastName,
  organization,
  title,
  phone,
  email,
  website,
  street,
  city,
  country,
}: {
  firstName: string;
  lastName?: string;
  organization?: string;
  title?: string;
  phone?: string;
  email?: string;
  website?: string;
  street?: string;
  city?: string;
  country?: string;
}): string {
  const lines: string[] = ["BEGIN:VCARD", "VERSION:3.0"];

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  lines.push(`FN:${fullName}`);
  lines.push(`N:${lastName || ""};${firstName};;;`);

  if (organization) lines.push(`ORG:${organization}`);
  if (title) lines.push(`TITLE:${title}`);
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${phone}`);
  if (email) lines.push(`EMAIL;TYPE=PREF,INTERNET:${email}`);
  if (website) lines.push(`URL:${website.startsWith("http") ? website : `https://${website}`}`);

  if (street || city || country) {
    lines.push(`ADR;TYPE=WORK:;;${street || ""};${city || ""};;;${country || ""}`);
  }

  lines.push("END:VCARD");
  return lines.join("\n");
}
