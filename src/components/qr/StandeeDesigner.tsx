import { useEffect, useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { checkColorContrast, downloadFile } from "@/lib/qr-engine";
import {
  STANDEE_SIZES,
  STANDEE_TEMPLATES,
  printStandee,
  renderStandeePng,
  type StandeeSize,
  type StandeeTemplate,
  type StandeeTheme,
} from "@/lib/standee";

const selectCls =
  "h-11 w-full rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm font-bold text-[#17142B] focus-visible:border-[#5738F5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/20";
const labelCls = "block text-sm font-extrabold text-[#17142B]";

/**
 * Printable standee/sticker designer shared by the menu builder and the
 * menu, Google Review and UPI QR tools. Free exports are 150 DPI with a
 * small "Made with QRslice" line; Pro/Business exports are 300 DPI with
 * no branding. The QR is always dark-on-white with a 4-module quiet zone.
 */
export function StandeeDesigner({
  payload,
  valid,
  headline,
  eyebrow,
  businessName,
  subline,
  isPro,
  fileNamePrefix,
  onExport,
}: {
  payload: string;
  valid: boolean;
  headline: string;
  eyebrow?: string;
  businessName?: string;
  subline?: string;
  isPro: boolean;
  fileNamePrefix: string;
  onExport?: (kind: "download" | "print") => void;
}) {
  const [template, setTemplate] = useState<StandeeTemplate>("table-tent");
  const [theme, setTheme] = useState<StandeeTheme>("violet");
  const [size, setSize] = useState<StandeeSize>("tent");
  const [cropMarks, setCropMarks] = useState(true);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);

  const sizes = useMemo(
    () => STANDEE_TEMPLATES.find((t) => t.id === template)?.sizes ?? ["a6" as StandeeSize],
    [template],
  );
  const contrast = checkColorContrast("#17142B", "#FFFFFF");

  useEffect(() => {
    if (!sizes.includes(size)) setSize(sizes[0]!);
  }, [sizes, size]);

  useEffect(() => {
    let alive = true;
    if (!valid || !payload) {
      setPreview("");
      return;
    }
    const timer = setTimeout(() => {
      renderStandeePng({
        payload,
        headline,
        eyebrow,
        businessName,
        subline,
        template,
        theme,
        size,
        showBranding: !isPro,
        dpi: 96,
        cropMarks,
      })
        .then((url) => {
          if (alive) setPreview(url);
        })
        .catch(() => {
          if (alive) setPreview("");
        });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    payload,
    valid,
    headline,
    eyebrow,
    businessName,
    subline,
    template,
    theme,
    size,
    isPro,
    cropMarks,
  ]);

  async function exportPng(kind: "download" | "print") {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const url = await renderStandeePng({
        payload,
        headline,
        eyebrow,
        businessName,
        subline,
        template,
        theme,
        size,
        showBranding: !isPro,
        dpi: isPro ? 300 : 150,
        cropMarks,
      });
      if (kind === "download") {
        downloadFile(`${fileNamePrefix}-${template}-${size}.png`, url, "image/png");
        toast.success("Standee PNG downloaded. Print at 100% scale and test-scan before use.");
      } else if (printStandee(url, size, cropMarks)) {
        toast.success("Print dialog opened at true size. Choose 100% scale, not fit-to-page.");
      } else {
        toast.error(
          "Printing is blocked in this browser. Download the PNG and print that instead.",
        );
      }
      onExport?.(kind);
    } catch {
      toast.error("Standee export failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Printable standee and sticker designer"
      className="rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="text-lg font-black tracking-tight text-[#17142B]">
        Printable standee &amp; sticker
      </h2>
      <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
        Table tent, counter stand or wall sticker with a large scannable QR.{" "}
        {isPro
          ? "Your plan exports at 300 DPI with no QRslice branding."
          : "Free exports at 150 DPI with a small “Made with QRslice” line. Pro (₹149/month) exports at 300 DPI with no branding."}
      </p>

      <div className="mt-5 grid items-start gap-5 md:grid-cols-[1fr_auto]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="standee-template" className={labelCls}>
              Template
            </label>
            <select
              id="standee-template"
              value={template}
              onChange={(e) => setTemplate(e.target.value as StandeeTemplate)}
              className={`${selectCls} mt-2`}
            >
              {STANDEE_TEMPLATES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="standee-size" className={labelCls}>
              Print size
            </label>
            <select
              id="standee-size"
              value={size}
              onChange={(e) => setSize(e.target.value as StandeeSize)}
              className={`${selectCls} mt-2`}
            >
              {sizes.map((option) => (
                <option key={option} value={option}>
                  {STANDEE_SIZES[option].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="standee-theme" className={labelCls}>
              Theme
            </label>
            <select
              id="standee-theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as StandeeTheme)}
              className={`${selectCls} mt-2`}
            >
              <option value="violet">Violet</option>
              <option value="neutral">Neutral ink</option>
              <option value="warm">Warm</option>
            </select>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-end text-sm font-bold text-[#17142B]">
            <input
              type="checkbox"
              checked={cropMarks}
              onChange={(e) => setCropMarks(e.target.checked)}
              className="h-5 w-5 rounded accent-[#5738F5]"
            />
            Crop marks for trimming
          </label>
        </div>

        <div className="mx-auto w-full max-w-[240px]">
          {preview ? (
            <img
              src={preview}
              alt={`${headline} standee preview`}
              className="w-full rounded-xl border border-[#E4DEFF] bg-white shadow-sm"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center rounded-xl border border-dashed border-[#C9BFFB] bg-[#FBFAFF] p-4 text-center text-xs font-bold text-[#6B6584]">
              {valid ? "Preparing preview…" : "Add a valid link or code to preview the standee."}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() => void exportPng("download")}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 disabled:opacity-50 motion-safe:hover:-translate-y-px"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {busy ? "Preparing…" : `Download PNG (${isPro ? "300" : "150"} DPI)`}
        </button>
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() => void exportPng("print")}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:opacity-50 motion-safe:hover:-translate-y-px"
        >
          <Printer className="h-4 w-4" aria-hidden="true" /> Print at true size
        </button>
      </div>
      <p className="mt-3 text-xs font-medium leading-relaxed text-[#6B6584]">
        Print at 100% scale (not fit-to-page), trim on the crop marks
        {template === "table-tent"
          ? ", fold along the dashed line or mount the panel on a tent stand"
          : ""}
        , and test-scan with a phone before putting it out. QR contrast is{" "}
        {contrast.ratio ? `${contrast.ratio.toFixed(1)}:1` : "checked"} dark-on-white with a quiet
        zone around the code, and nothing is drawn over it.
      </p>
    </section>
  );
}
