import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Crown,
  Download,
  FileSpreadsheet,
  Layers,
  Lock,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  ToolHero,
  buildExportPng,
  designFromPreset,
  effectiveDesign,
  copyText,
  errorCls,
  hintCls,
  labelCls,
  toolCardCls,
  useQrPlan,
} from "@/components/tools/QrToolKit";
import {
  downloadFile,
  qrPresetById,
  renderCompositeQrPng,
  QR_DESIGN_PRESETS,
  type QrDesignPreset,
} from "@/lib/qr-engine";
import { validateQrUrlInput } from "@/lib/validation";
import { downloadCsv, toCsv } from "@/lib/csv";

export const Route = createFileRoute("/tools/bulk-qr-generator")({
  head: () => buildToolHead("bulk-qr-generator"),
  component: BulkQrGeneratorPage,
});

const TOOL_SLUG = "bulk-qr-generator" as const;
const FREE_ROW_CAP = 10;
const PRO_ROW_CAP = 100;
const MAX_INPUT_CHARS = 30_000;
const MAX_FILE_BYTES = 64 * 1024;
const MAX_LABEL_CHARS = 60;

interface BulkRow {
  line: number;
  label: string;
  url: string;
}

interface RowError {
  line: number;
  message: string;
}

/** Strip control characters so labels can never break canvas or CSV output. */
function cleanLabel(value: string): string {
  return (
    value
      // eslint-disable-next-line no-control-regex -- intentional: strip control characters from labels
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/**
 * Split one CSV line into fields, honouring double-quoted fields and
 * doubled quotes inside them. Returns null when quotes are unbalanced.
 */
function splitCsvLine(line: string): string[] | null {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (inQuotes) return null;
  fields.push(current);
  return fields;
}

function parseBulkInput(raw: string, rowCap: number): { rows: BulkRow[]; errors: RowError[] } {
  const rows: BulkRow[] = [];
  const errors: RowError[] = [];
  const lines = raw.split(/\r\n|\r|\n/);
  let dataRowsSeen = 0;

  lines.forEach((rawLine, index) => {
    const line = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    // Skip a header row such as "label,url" pasted from a spreadsheet.
    if (/^(label|name|title)\s*,\s*(url|link|website)$/i.test(trimmed)) return;

    dataRowsSeen += 1;
    if (dataRowsSeen > rowCap) {
      errors.push({
        line,
        message: `Over the ${rowCap}-row limit for your plan, so this row was skipped.`,
      });
      return;
    }

    const fields = splitCsvLine(trimmed);
    if (!fields || fields.length > 2) {
      errors.push({
        line,
        message: "Could not read this row. Use one row per code: label,https://example.com",
      });
      return;
    }

    const labelPart = fields.length === 2 ? cleanLabel(fields[0]!) : "";
    const urlPart = (fields.length === 2 ? fields[1]! : fields[0]!).trim();

    if (labelPart.length > MAX_LABEL_CHARS) {
      errors.push({
        line,
        message: `Label is longer than ${MAX_LABEL_CHARS} characters. Shorten it and try again.`,
      });
      return;
    }

    const validation = validateQrUrlInput(urlPart);
    if (!validation.ok) {
      errors.push({ line, message: validation.error });
      return;
    }

    rows.push({
      line,
      label: labelPart || `QR ${rows.length + 1}`,
      url: validation.url,
    });
  });

  return { rows, errors };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Truncate a label to fit a pixel width; canvas fillText never interprets markup. */
function fitLabel(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

async function buildSheetPng(
  rows: BulkRow[],
  watermark: boolean,
  preset: QrDesignPreset,
): Promise<string> {
  const cols = Math.min(5, Math.max(1, Math.ceil(Math.sqrt(rows.length))));
  const cellW = 420;
  const cellH = 500;
  const pad = 48;
  const footerH = watermark ? 72 : 24;
  const sheetRows = Math.ceil(rows.length / cols);
  const canvas = document.createElement("canvas");
  canvas.width = pad * 2 + cols * cellW;
  canvas.height = pad * 2 + sheetRows * cellH + footerH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const col = i % cols;
    const gridRow = Math.floor(i / cols);
    const x = pad + col * cellW;
    const y = pad + gridRow * cellH;

    ctx.strokeStyle = "#DDD6FE";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function")
      ctx.roundRect(x + 10, y + 10, cellW - 20, cellH - 20, 28);
    else ctx.rect(x + 10, y + 10, cellW - 20, cellH - 20);
    ctx.stroke();

    const qrUrl = await renderCompositeQrPng({
      payload: row.url,
      width: 640,
      margin: 4,
      darkColor: preset.darkColor,
      lightColor: preset.lightColor,
      gradientTo: preset.gradientTo,
      moduleStyle: preset.moduleStyle,
      eyeStyle: preset.eyeStyle,
      backgroundShape: preset.backgroundShape,
      shapeTint: preset.shapeTint,
      frameStyle: "none",
      frameLabel: null,
      errorCorrectionLevel: "M",
    });
    const qrImg = await loadImage(qrUrl);
    if (qrImg) ctx.drawImage(qrImg, x + 50, y + 36, cellW - 100, cellW - 100);

    ctx.fillStyle = "#17142B";
    ctx.font = `800 34px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fitLabel(ctx, row.label, cellW - 64), x + cellW / 2, y + cellW + 6, cellW - 64);
  }

  if (watermark) {
    ctx.fillStyle = "#6B6584";
    ctx.font = `700 30px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Made with QRslice", canvas.width / 2, canvas.height - footerH / 2);
  }

  return canvas.toDataURL("image/png");
}

const SAMPLE_INPUT = [
  "Menu,https://example.com/menu",
  "Instagram,https://example.com/instagram",
  "https://example.com/offers",
].join("\n");

function BulkQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const rowCap = isPro ? PRO_ROW_CAP : FREE_ROW_CAP;
  const [input, setInput] = useState("");
  const [presetId, setPresetId] = useState("violet-soft");
  const selectedPreset = qrPresetById(presetId);
  const preset = selectedPreset.pro && !isPro ? qrPresetById("violet-soft") : selectedPreset;
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const inputTooLong = input.length > MAX_INPUT_CHARS;
  const { rows, errors } = useMemo(
    () => (inputTooLong ? { rows: [], errors: [] } : parseBulkInput(input, rowCap)),
    [input, rowCap, inputTooLong],
  );
  const valid = rows.length > 0;
  const rowsKey = `${preset.id}|${rows.map((r) => `${r.line}:${r.url}`).join("|")}`;

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, rowsKey]);

  useEffect(() => {
    let alive = true;
    if (!rows.length) {
      setPreviews({});
      return;
    }
    void (async () => {
      const next: Record<number, string> = {};
      for (const row of rows) {
        try {
          next[row.line] = await renderCompositeQrPng({
            payload: row.url,
            width: 256,
            margin: 4,
            darkColor: preset.darkColor,
            lightColor: preset.lightColor,
            gradientTo: preset.gradientTo,
            moduleStyle: preset.moduleStyle,
            eyeStyle: preset.eyeStyle,
            backgroundShape: preset.backgroundShape,
            shapeTint: preset.shapeTint,
            frameStyle: "none",
            frameLabel: null,
            errorCorrectionLevel: "M",
          });
        } catch {
          // A row that cannot be encoded simply shows no preview; the
          // download actions surface the same failure with a message.
        }
      }
      if (alive) setPreviews(next);
    })();
    return () => {
      alive = false;
    };
    // rowsKey captures every row identity that affects previews.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsKey]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("That file is over 64 KB. Split it into smaller batches.");
      return;
    }
    void file
      .text()
      .then((text) => {
        setInput(text.slice(0, MAX_INPUT_CHARS));
        toast.success("File loaded. Check the row errors, then download your sheet.");
      })
      .catch(() => toast.error("Could not read that file in this browser."));
  };

  const handleSheet = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const url = await buildSheetPng(rows, !isPro, preset);
      downloadFile("qrslice-bulk-qr-sheet.png", url, "image/png");
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success(`Printable sheet downloaded (${rows.length} codes).`);
    } catch {
      toast.error("Sheet download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const downloadOne = async (row: BulkRow) => {
    const url = await buildExportPng({
      payload: row.url,
      design: effectiveDesign(designFromPreset(preset, "SCAN ME"), isPro),
      watermark: !isPro,
      errorCorrectionLevel: "M",
      qrSize: isPro ? 1024 : 512,
    });
    const slug =
      row.label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || `qr-${row.line}`;
    downloadFile(`qrslice-bulk-${slug}.png`, url, "image/png");
  };

  const handleDownloadOne = async (row: BulkRow) => {
    if (busy) return;
    setBusy(true);
    try {
      await downloadOne(row);
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success(`Downloaded "${row.label}" (${isPro ? 1024 : 512}px PNG).`);
    } catch {
      toast.error("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      for (const row of rows) {
        await downloadOne(row);
        // Small gap so the browser treats these as separate downloads.
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success(`${rows.length} individual PNGs downloaded.`);
    } catch {
      toast.error("Some downloads failed. Try the printable sheet instead.");
    } finally {
      setBusy(false);
    }
  };

  const handleCsvExport = () => {
    if (!valid) return;
    // downloadCsv routes every cell through sanitizeCsvCell, which
    // neutralises labels starting with =, +, -, or @ (formula injection).
    downloadCsv("qrslice-bulk-qr.csv", [
      ["label", "url"],
      ...rows.map((row) => [row.label, row.url]),
    ]);
    trackToolEvent(TOOL_SLUG, "download");
    toast.success("CSV list downloaded.");
  };

  const handleCopyList = async () => {
    if (!valid) return;
    // Route through toCsv so a label starting with =, +, - or @ cannot
    // become a spreadsheet formula when the copied list is pasted in.
    const text = toCsv(rows.map((row) => [row.label, row.url]));
    if (await copyText(text, "QR list copied.")) {
      trackToolEvent(TOOL_SLUG, "copy");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId={TOOL_SLUG} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Bulk QR Code Generator"
          subtitle={`Paste up to ${rowCap} links${isPro ? "" : " on Free (100 on Pro)"} and get a labelled, printable QR sheet plus individual PNGs. Everything is generated in your browser.`}
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className={`space-y-6 ${toolCardCls}`}>
              <div>
                <label htmlFor="bulk-input" className={labelCls}>
                  One QR code per line — label,link
                </label>
                <Textarea
                  id="bulk-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    "Menu,https://yourwebsite.com/menu\nOffers,https://yourwebsite.com/offers"
                  }
                  rows={8}
                  maxLength={MAX_INPUT_CHARS}
                  spellCheck={false}
                  aria-invalid={inputTooLong || errors.length > 0}
                  aria-describedby="bulk-input-hint"
                  className="mt-2 min-h-44 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 font-mono text-sm text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                />
                <p id="bulk-input-hint" className={hintCls}>
                  Paste plain lines or CSV with two columns (label, url). A line with only a link
                  gets an automatic label. Your list never leaves this browser tab.
                </p>
                {inputTooLong && (
                  <p role="alert" className={errorCls}>
                    This list is over {MAX_INPUT_CHARS.toLocaleString()} characters. Split it into
                    smaller batches.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInput(SAMPLE_INPUT)}
                  className="h-11 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                >
                  Load sample rows
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  className="h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                >
                  <Upload className="h-4 w-4" /> Load .csv or .txt file
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  aria-label="Load a CSV or text file of QR rows"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {input && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setInput("")}
                    className="h-11 rounded-xl px-5 text-sm font-extrabold text-[#4B4566] hover:bg-[#EEEAFE]"
                  >
                    Clear
                  </Button>
                )}
              </div>

              <fieldset>
                <legend className={labelCls}>Design for every code</legend>
                <p className={hintCls}>
                  One preset applies to the whole sheet and every individual PNG. Four designs are
                  Free; Pro unlocks the full library.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {QR_DESIGN_PRESETS.map((option) => {
                    const locked = option.pro && !isPro;
                    const active = preset.id === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${option.name} QR design${locked ? ", Pro only" : ""}`}
                        onClick={() => {
                          if (locked) {
                            toast.info(`${option.name} is a Pro design.`);
                            return;
                          }
                          setPresetId(option.id);
                        }}
                        className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          active
                            ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] ring-2 ring-[#5738F5]/25"
                            : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                        } ${locked ? "opacity-70" : ""}`}
                      >
                        <span
                          aria-hidden
                          className="h-3.5 w-3.5 rounded-full border border-black/10"
                          style={{
                            background: option.gradientTo
                              ? `linear-gradient(135deg, ${option.darkColor}, ${option.gradientTo})`
                              : option.darkColor,
                          }}
                        />
                        {option.name}
                        {locked && <Lock className="h-3 w-3 text-[#5738F5]" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div
                aria-live="polite"
                className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#EEEAFE] px-4 py-3 text-xs font-bold text-[#4B4566]"
              >
                <span>
                  {rows.length} of {rowCap} rows ready
                  {errors.length > 0
                    ? ` · ${errors.length} row${errors.length === 1 ? "" : "s"} need attention`
                    : ""}
                </span>
                {!isPro && (
                  <span className="inline-flex items-center gap-1.5">
                    <Crown className="h-3.5 w-3.5 text-[#4328D9]" />
                    Free sheets carry a &ldquo;Made with QRslice&rdquo; caption.{" "}
                    <a
                      href="/pricing"
                      className="rounded-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                    >
                      Pro raises the cap to 100 with no caption
                    </a>
                  </span>
                )}
              </div>

              {errors.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                    <TriangleAlert className="h-4 w-4" aria-hidden /> Rows to fix
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-xs font-semibold leading-relaxed text-amber-800">
                    {errors.slice(0, 20).map((err) => (
                      <li key={`${err.line}-${err.message}`}>
                        Line {err.line}: {err.message}
                      </li>
                    ))}
                    {errors.length > 20 && (
                      <li>…and {errors.length - 20} more rows with errors.</li>
                    )}
                  </ul>
                  <p className="mt-2 text-xs font-medium text-amber-800">
                    Valid rows below still generate — fix or remove the listed lines whenever you
                    are ready.
                  </p>
                </div>
              )}

              {valid ? (
                <ul
                  aria-label="Generated QR codes"
                  className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
                >
                  {rows.map((row) => (
                    <li
                      key={row.line}
                      className="flex flex-col items-center rounded-2xl border border-[#DDD6FE] bg-white p-4 text-center shadow-sm"
                    >
                      {previews[row.line] ? (
                        <img
                          src={previews[row.line]}
                          alt={`QR code for ${row.label}`}
                          className="h-28 w-28"
                        />
                      ) : (
                        <div
                          aria-hidden
                          className="flex h-28 w-28 items-center justify-center rounded-2xl bg-[#EEEAFE]/60 text-xs font-bold text-[#6B6584]"
                        >
                          Generating…
                        </div>
                      )}
                      <p className="mt-2 w-full truncate text-sm font-extrabold text-[#17142B]">
                        {row.label}
                      </p>
                      <p className="w-full truncate text-[11px] font-medium text-[#6B6584]">
                        {row.url}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleDownloadOne(row)}
                        disabled={busy}
                        aria-label={`Download PNG for ${row.label}`}
                        className="mt-3 h-11 w-full gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" /> PNG ({isPro ? 1024 : 512}px)
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-2xl bg-[#EEEAFE]/50 p-8 text-center">
                  <Lock className="mx-auto h-6 w-6 text-[#5738F5]" aria-hidden />
                  <p className="mt-2 text-sm font-semibold text-[#4B4566]">
                    Add at least one valid row above and your QR codes will appear here.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  onClick={() => void handleSheet()}
                  disabled={!valid || busy}
                  aria-busy={busy}
                  className="h-14 flex-1 gap-2 rounded-xl bg-[#5738F5] px-6 text-base font-extrabold text-white shadow-sm hover:bg-[#4328D9] disabled:opacity-50"
                >
                  <Download className="h-5 w-5" />
                  {busy ? "Preparing…" : "Download printable sheet PNG"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleDownloadAll()}
                  disabled={!valid || busy}
                  aria-busy={busy}
                  className="h-14 flex-1 gap-2 rounded-xl border-[#C9BFFB] bg-white px-6 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                >
                  <Layers className="h-4 w-4" /> Download all individually
                </Button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCsvExport}
                  disabled={!valid || busy}
                  className="h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Export list as CSV
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleCopyList()}
                  disabled={!valid || busy}
                  className="h-11 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                >
                  Copy list
                </Button>
              </div>
              <p className={hintCls}>
                Individual downloads open one file per code — your browser may ask permission for
                multiple downloads. The printable sheet is a single PNG with every code and label,
                ready to print and cut.
              </p>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Tables, shelves, and rooms",
                  body: "One labelled code per table, product shelf, or room, printed from a single sheet instead of one-by-one exports.",
                },
                {
                  title: "Events and inventory",
                  body: "Badge links, session pages, or stock items: paste the list, check the row errors, and print.",
                },
                {
                  title: "Private by design",
                  body: "Rows are parsed and rendered in your browser. QRslice never receives your list of links.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="h-full rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-black text-[#17142B]">{card.title}</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What format should my list be in?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    One code per line as label,link — for example
                    &ldquo;Menu,https://yourwebsite.com/menu&rdquo;. A line with only a link also
                    works and gets an automatic label. You can paste CSV from a spreadsheet or load
                    a .csv/.txt file; quoted labels containing commas are supported.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    How many codes can I make at once?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free batches hold up to 10 rows and the printable sheet carries a small
                    &ldquo;Made with QRslice&rdquo; caption. Pro and Business raise the batch to 100
                    rows, export individual PNGs at 1024px, and remove the caption.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What happens to rows with errors?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Each problem row is listed by line number with the reason, and it is left out of
                    the sheet. Valid rows still generate, so one bad link never blocks the whole
                    batch.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Is my list uploaded anywhere?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. Parsing, QR generation, and the sheet rendering all happen in your browser.
                    The exported CSV is also created locally, with spreadsheet formula characters in
                    labels neutralised for safety.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="bulk-qr-generator" />
            <RelatedTools currentToolId={TOOL_SLUG} />
            <QrSliceConversionCard toolContext="bulk QR codes" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
