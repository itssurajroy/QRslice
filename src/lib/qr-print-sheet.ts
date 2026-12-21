// Printable sheets for assignable QR inventory. One A4 sheet holds a
// grid of mini standee cards: product headline band, a large QR on
// white with a 4-module quiet zone, the code label under it, and (only
// on this admin sheet, never on the customer-facing standee) the
// one-time claim PIN for the back label.
//
// Outputs: PNG pages (300 DPI), a real multi-page PDF assembled from
// those pages, and a print iframe at true A4 size. The full-size
// standee/card/sticker for a single code is rendered by standee.ts.

import { downloadFile, generateQrPng } from "./qr-engine";
import { QR_PRODUCT_META, qrCodeDisplay, qrCodeUrl, type QrProductType } from "./qr-assignments";

export interface PrintSheetItem {
  code: string;
  productType: QrProductType;
  label?: string;
  batchLabel?: string;
  /** Shown once after generation/rotation; omit on reprints. */
  claimPin?: string;
}

const A4_W = 2480; // 210mm at 300 DPI
const A4_H = 3508; // 297mm at 300 DPI
const QR_DARK = "#17142B";
const QR_LIGHT = "#FFFFFF";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  startPx: number,
  maxWidth: number,
): number {
  let px = startPx;
  while (px > 12) {
    ctx.font = `${weight} ${px}px "Plus Jakarta Sans", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= Math.max(1, Math.round(startPx * 0.04));
  }
  return px;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("QR image could not be generated."));
    img.src = src;
  });
}

async function drawCell(
  ctx: CanvasRenderingContext2D,
  item: PrintSheetItem,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const meta = QR_PRODUCT_META[item.productType];
  const radius = Math.round(w * 0.045);

  // Card + cut guide.
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.clip();

  // Headline band (violet identity, same tokens as standee.ts).
  const bandH = Math.round(h * 0.17);
  const gradient = ctx.createLinearGradient(x, y, x + w, y + bandH);
  gradient.addColorStop(0, "#4328D9");
  gradient.addColorStop(1, "#5738F5");
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, bandH);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#DDD3FF";
  const eyebrowPx = fitFont(ctx, meta.eyebrow.toUpperCase(), 800, w * 0.04, w * 0.86);
  ctx.font = `800 ${eyebrowPx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(meta.eyebrow.toUpperCase(), x + w / 2, y + bandH * 0.3, w * 0.86);
  ctx.fillStyle = "#FFFFFF";
  const headlinePx = fitFont(ctx, meta.headline, 900, w * 0.082, w * 0.9);
  ctx.font = `900 ${headlinePx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(meta.headline, x + w / 2, y + bandH * 0.68, w * 0.9);

  // QR on plain white with quiet zone; nothing overlaps it.
  const qrSize = Math.min(w * 0.78, h * 0.52);
  const qrX = x + (w - qrSize) / 2;
  const qrY = y + bandH + h * 0.035;
  const qrUrl = await generateQrPng(qrCodeUrl(item.code), {
    width: Math.max(512, Math.round(qrSize)),
    margin: 4,
    color: { dark: QR_DARK, light: QR_LIGHT },
    errorCorrectionLevel: "M",
  });
  const qrImg = await loadImage(qrUrl);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Code label under the QR: the human-readable inventory key.
  let cursor = qrY + qrSize + h * 0.045;
  ctx.fillStyle = "#17142B";
  const codePx = fitFont(ctx, qrCodeDisplay(item.code), 800, w * 0.052, w * 0.9);
  ctx.font = `800 ${codePx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(qrCodeDisplay(item.code), x + w / 2, cursor, w * 0.9);
  cursor += h * 0.05;

  const sub = [meta.label, item.label, item.batchLabel].filter(Boolean).join("  ·  ");
  if (sub) {
    ctx.fillStyle = "#4B4566";
    const subPx = fitFont(ctx, sub, 600, w * 0.038, w * 0.88);
    ctx.font = `600 ${subPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(sub, x + w / 2, cursor, w * 0.88);
    cursor += h * 0.048;
  }

  if (item.claimPin) {
    // Back-label PIN, visually fenced so it is never mistaken for the
    // customer-facing design. Cut/fold guidance is in the sheet footer.
    const pinText = `Claim PIN ${item.claimPin}`;
    const boxW = w * 0.62;
    const boxH = h * 0.062;
    const boxX = x + (w - boxW) / 2;
    const boxY = Math.min(cursor, y + h - boxH - h * 0.025);
    ctx.strokeStyle = "#C9BFFB";
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.setLineDash([w * 0.016, w * 0.012]);
    roundRect(ctx, boxX, boxY, boxW, boxH, boxH * 0.35);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#4328D9";
    const pinPx = fitFont(ctx, pinText, 800, w * 0.044, boxW * 0.9);
    ctx.font = `800 ${pinPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(pinText, x + w / 2, boxY + boxH / 2, boxW * 0.9);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(23,20,43,0.28)";
  ctx.lineWidth = Math.max(2, w * 0.0035);
  ctx.setLineDash([w * 0.02, w * 0.014]);
  roundRect(ctx, x, y, w, h, radius);
  ctx.stroke();
  ctx.setLineDash([]);
}

export interface PrintSheetOptions {
  columns?: number;
  rows?: number;
  title?: string;
}

/** Render A4 pages (300 DPI PNG data URLs), 12 cards per page by default. */
export async function renderPrintSheetPages(
  items: PrintSheetItem[],
  options: PrintSheetOptions = {},
): Promise<string[]> {
  if (items.length === 0) throw new Error("Select at least one code to print.");
  const columns = Math.min(4, Math.max(1, options.columns ?? 3));
  const rows = Math.min(6, Math.max(1, options.rows ?? 4));
  const perPage = columns * rows;
  const pages: string[] = [];

  for (let start = 0; start < items.length; start += perPage) {
    const pageItems = items.slice(start, start + perPage);
    const canvas = document.createElement("canvas");
    canvas.width = A4_W;
    canvas.height = A4_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available in this browser.");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, A4_W, A4_H);

    const margin = 140;
    const headerH = 170;
    const footerH = 130;
    const gap = 56;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#17142B";
    ctx.font = `900 64px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(options.title ?? "QRslice printed QR stock", margin, margin + 40);
    ctx.fillStyle = "#4B4566";
    ctx.font = `600 40px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `Page ${pages.length + 1} · ${pageItems.length} codes · print at 100% scale, cut on the dashed lines`,
      margin,
      margin + 112,
    );

    const gridW = A4_W - margin * 2;
    const gridH = A4_H - margin * 2 - headerH - footerH;
    const cellW = (gridW - gap * (columns - 1)) / columns;
    const cellH = (gridH - gap * (rows - 1)) / rows;
    for (let i = 0; i < pageItems.length; i++) {
      const col = i % columns;
      const row = Math.floor(i / columns);
      await drawCell(
        ctx,
        pageItems[i]!,
        margin + col * (cellW + gap),
        margin + headerH + row * (cellH + gap),
        cellW,
        cellH,
      );
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#6B6584";
    ctx.font = `600 36px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      "Claim PINs belong on the back label only. Test-scan one code before selling the batch.",
      A4_W / 2,
      A4_H - margin + 30,
    );
    pages.push(canvas.toDataURL("image/png"));
  }
  return pages;
}

export async function downloadPrintSheetPng(
  items: PrintSheetItem[],
  options: PrintSheetOptions = {},
): Promise<number> {
  const pages = await renderPrintSheetPages(items, options);
  pages.forEach((page, i) => {
    downloadFile(
      `qrslice-qr-sheet${pages.length > 1 ? `-page-${i + 1}` : ""}.png`,
      page,
      "image/png",
    );
  });
  return pages.length;
}

/**
 * Assemble a real multi-page A4 PDF from the rendered pages. Each page
 * is a JPEG XObject; no PDF library needed for image-only sheets.
 */
export async function downloadPrintSheetPdf(
  items: PrintSheetItem[],
  options: PrintSheetOptions = {},
): Promise<number> {
  const pages = await renderPrintSheetPages(items, options);
  const jpegPages: Uint8Array[] = [];
  for (const page of pages) {
    const img = await loadImage(page);
    const canvas = document.createElement("canvas");
    canvas.width = A4_W;
    canvas.height = A4_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available in this browser.");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, A4_W, A4_H);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) throw new Error("PDF page could not be rendered.");
    jpegPages.push(new Uint8Array(await blob.arrayBuffer()));
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: Uint8Array | string) => {
    const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\nendobj\n`);
  };

  // Object layout: 1 catalog, 2 pages, then per page: page, content, image.
  const pageIds = jpegPages.map((_, i) => 3 + i * 3);
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`,
  );
  jpegPages.forEach((jpeg, i) => {
    const pageId = pageIds[i]!;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    // A4 in points: 595.28 x 841.89.
    object(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] ` +
        `/Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    const content = `q 595.28 0 0 841.89 0 0 cm /Im${i} Do Q`;
    object(contentId, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    offsets[imageId] = length;
    push(
      `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${A4_W} /Height ${A4_H} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    );
    push(jpeg);
    push("\nendstream\nendobj\n");
  });
  const xrefAt = length;
  const objectCount = 3 + jpegPages.length * 3;
  push(`xref\n0 ${objectCount}\n0000000000 65535 f \n`);
  for (let id = 1; id < objectCount; id++) {
    push(`${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`);
  }
  push(`trailer\n<< /Size ${objectCount} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const blob = new Blob(chunks as BlobPart[], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "qrslice-qr-sheet.pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return pages.length;
}

/** Print the sheet at true A4 size through a hidden iframe. */
export async function printPrintSheet(
  items: PrintSheetItem[],
  options: PrintSheetOptions = {},
): Promise<boolean> {
  const pages = await renderPrintSheetPages(items, options);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return false;
  }
  doc.open();
  doc.write(
    `<!doctype html><html><head><title>QRslice QR sheet</title><style>` +
      `@page { size: A4; margin: 0; } html,body{margin:0;padding:0}` +
      `img{display:block;width:210mm;height:297mm;page-break-after:always}` +
      `</style></head><body>${pages.map((p) => `<img src="${p}" alt="" />`).join("")}</body></html>`,
  );
  doc.close();
  const win = iframe.contentWindow;
  if (!win) {
    iframe.remove();
    return false;
  }
  const cleanup = () => setTimeout(() => iframe.remove(), 1000);
  win.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    win.focus();
    win.print();
    cleanup();
  }, 300);
  return true;
}
