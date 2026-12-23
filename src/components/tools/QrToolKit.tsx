import { QR_FRAMED_PRESETS } from "@/lib/qr-framed-presets";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImagePlus,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToolPlan } from "@/components/tools/qr-tool-kit";
import { trackToolEvent, type ToolSlug } from "@/lib/tool-analytics";
import {
  assessQrScannability,
  checkColorContrast,
  copyQrImageToClipboard,
  downloadFile,
  qrPresetById,
  renderCompositeQrPdf,
  renderCompositeQrPng,
  renderCompositeQrSvg,
  QR_DESIGN_PRESETS,
  QRSLICE_LOGO_URL,
  type QrBackgroundShape,
  type QrDesignPreset,
  type QrErrorCorrectionLevel,
  type QrEyeStyle,
  type QrModuleStyle,
} from "@/lib/qr-engine";

/**
 * Shared building blocks for the free QR generator tools (URL, UPI, WiFi,
 * WhatsApp, vCard).
 *
 * Plan gating (Suraj, 20 Dec 2026): Free and signed-out visitors get four
 * finished design presets (styled modules/eyes, colour themes, backdrop
 * shapes, fixed call-to-action frame). Pro/Business unlocks every preset
 * plus custom colours, gradient fill, centre logo, custom frame text and
 * transparent background. Free exported PNG/SVG/PDF/copy carries a small
 * "Made with QRslice" caption strip below the code (outside the quiet zone,
 * so scannability is unaffected). Pro/Business exports have no watermark.
 *
 * Plan source is the shared useToolPlan helper (myProfileQuery ->
 * profile.plan, admins resolve to "business", gated on a live auth
 * session); there is no parallel plan system. While the session or
 * profile is loading, or signed out, the visitor is treated as Free,
 * which is the safe default.
 */

export function useQrPlan(): { plan: string; isPro: boolean; loading: boolean } {
  const { plan, premium, planLoading } = useToolPlan();
  return { plan, isPro: premium, loading: planLoading };
}

export type QrFrameStyle = "none" | "banner-top" | "banner-bottom" | "card";

export interface QrDesign {
  darkColor: string;
  lightColor: string;
  frameStyle: QrFrameStyle;
  frameLabel: string;
  logoUrl: string | null;
  // Design-system fields. Optional so older stored designs still type-check;
  // normalizeDesign fills them from the preset before rendering.
  presetId?: string;
  gradientTo?: string | null;
  moduleStyle?: QrModuleStyle;
  eyeStyle?: QrEyeStyle;
  backgroundShape?: QrBackgroundShape;
  shapeTint?: string;
  /** Quiet-zone margin in modules. The renderer enforces a minimum of 4. */
  margin?: number;
}

/** Fill any missing design-system fields from the design's preset. */
export function normalizeDesign(design: QrDesign): Required<QrDesign> {
  const preset = qrPresetById(design.presetId);
  return {
    presetId: design.presetId ?? preset.id,
    darkColor: design.darkColor,
    lightColor: design.lightColor,
    gradientTo: design.gradientTo ?? null,
    moduleStyle: design.moduleStyle ?? preset.moduleStyle,
    eyeStyle: design.eyeStyle ?? preset.eyeStyle,
    backgroundShape: design.backgroundShape ?? preset.backgroundShape,
    shapeTint: design.shapeTint ?? preset.shapeTint,
    frameStyle: design.frameStyle,
    frameLabel: design.frameLabel,
    logoUrl: design.logoUrl,
    margin: Math.max(4, design.margin ?? 4),
  };
}

/** Apply a preset's look, keeping the tool's call-to-action label and logo. */
export function designFromPreset(
  preset: QrDesignPreset,
  frameLabel: string,
  logoUrl: string | null = null,
): QrDesign {
  return {
    presetId: preset.id,
    darkColor: preset.darkColor,
    lightColor: preset.lightColor,
    gradientTo: preset.gradientTo,
    moduleStyle: preset.moduleStyle,
    eyeStyle: preset.eyeStyle,
    backgroundShape: preset.backgroundShape,
    shapeTint: preset.shapeTint,
    frameStyle: preset.frameStyle,
    frameLabel,
    logoUrl,
    margin: 4,
  };
}

/** Default design is a finished free preset, never plain black squares. */
export const BASIC_DESIGN: QrDesign = designFromPreset(qrPresetById("violet-soft"), "SCAN ME");

export function defaultDesign(frameLabel: string): QrDesign {
  return designFromPreset(qrPresetById("violet-soft"), frameLabel);
}

/**
 * Default-deny gating: Free always exports one of the four free presets
 * exactly as designed (no custom colours, gradient, logo or transparent
 * background, whatever state holds). The tool's fixed frame label is kept;
 * editing frame text is Pro. Pro exports the design as chosen.
 */
export function effectiveDesign(design: QrDesign, isPro: boolean): QrDesign {
  if (isPro) return normalizeDesign(design);
  const preset = qrPresetById(design.presetId);
  const freePreset = preset.pro ? qrPresetById("violet-soft") : preset;
  return designFromPreset(freePreset, design.frameLabel || "SCAN ME");
}

export const toolCardCls =
  "min-w-0 rounded-2xl border border-[#E4DEFF] bg-white p-4 shadow-sm sm:p-6";
export const pillInputCls =
  "h-12 rounded-xl border-[#DDD6FE] bg-white px-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20";
export const labelCls = "block text-sm font-extrabold leading-snug text-[#17142B]";
export const hintCls = "mt-1.5 text-xs font-medium leading-relaxed text-[#6B6584]";
export const errorCls = "mt-1.5 text-xs font-bold leading-relaxed text-red-700";

export async function copyText(text: string, successMessage: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(successMessage);
    return true;
  } catch {
    toast.error("Copy failed in this browser. Please copy it manually.");
    return false;
  }
}

export function ToolHero({
  title,
  subtitle,
  badge,
  chips,
}: {
  title: string;
  subtitle: string;
  /** Short factual label above the title, e.g. "Free GST calculator for India". */
  badge?: ReactNode;
  /** Short factual facts under the subtitle, e.g. ["PNG + SVG", "No sign-up"]. */
  chips?: string[];
}) {
  return (
    <section className="border-b-2 border-[#DDD3FF] bg-[#FBFAFF] pb-8 pt-10 text-center md:pb-12 md:pt-14">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {badge && (
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border-2 border-[#17142B] bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4328D9] shadow-[2px_2px_0_#5738F5]">
            {badge}
          </p>
        )}
        <h1 className="mx-auto max-w-4xl text-balance text-[2rem] font-black leading-[1.06] tracking-[-0.03em] text-[#17142B] sm:text-4xl md:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#4B4763] md:text-lg">
          {subtitle}
        </p>
        {chips && chips.length > 0 && (
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {chips.map((chip) => (
              <li
                key={chip}
                className="rounded-xl border-2 border-[#DDD3FF] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#4328D9] shadow-[2px_2px_0_#E4DEFF]"
              >
                {chip}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

const COLOR_PRESETS = [
  { name: "Deep Violet", hex: "#4328D9" },
  { name: "QRslice Violet", hex: "#5738F5" },
  { name: "Ink", hex: "#17142B" },
  { name: "Teal", hex: "#0F766E" },
  { name: "Emerald", hex: "#065F46" },
  { name: "Warm Clay", hex: "#9A3412" },
  { name: "Crimson", hex: "#BE123C" },
  { name: "Navy", hex: "#1E3A8A" },
];

const BG_PRESETS = [
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Soft Lavender", hex: "#EEEAFE" },
  { name: "Warm Cream", hex: "#FFF7ED" },
  { name: "Mint", hex: "#ECFDF5" },
  { name: "Transparent", hex: "#00000000" },
];

const FRAME_STYLES: { id: QrFrameStyle; label: string }[] = [
  { id: "none", label: "No frame" },
  { id: "banner-top", label: "Banner top" },
  { id: "banner-bottom", label: "Banner bottom" },
  { id: "card", label: "Card border" },
];

const MODULE_STYLES: { id: QrModuleStyle; label: string }[] = [
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "square", label: "Square" },
];

const EYE_STYLES: { id: QrEyeStyle; label: string }[] = [
  { id: "rounded", label: "Rounded eyes" },
  { id: "dot", label: "Dot eyes" },
  { id: "square", label: "Square eyes" },
];

const BACKGROUND_SHAPES: { id: QrBackgroundShape; label: string }[] = [
  { id: "rounded-card", label: "Rounded card" },
  { id: "circle", label: "Circle" },
  { id: "heart", label: "Heart" },
  { id: "square", label: "Square" },
];

function ProBadge() {
  return (
    <span className="inline-flex items-center rounded-md bg-[#5738F5] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
      Pro
    </span>
  );
}

/** Live preset thumbnails rendered by the real engine with a sample payload. */
export function usePresetPreviews(payload = "https://qrslice.com", size = 220) {
  const [previews, setPreviews] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    void (async () => {
      const next: Record<string, string> = {};
      for (const preset of QR_DESIGN_PRESETS) {
        try {
          next[preset.id] = await renderCompositeQrPng({
            payload,
            width: size,
            darkColor: preset.darkColor,
            lightColor: preset.lightColor,
            gradientTo: preset.gradientTo,
            moduleStyle: preset.moduleStyle,
            eyeStyle: preset.eyeStyle,
            backgroundShape: preset.backgroundShape,
            shapeTint: preset.shapeTint,
            frameStyle: preset.frameStyle,
            frameLabel: preset.frameStyle === "none" ? null : "SCAN ME",
            errorCorrectionLevel: "M",
          });
        } catch {
          // A missing thumbnail falls back to a colour tile in the picker.
        }
      }
      if (alive) setPreviews(next);
    })();
    return () => {
      alive = false;
    };
  }, [payload, size]);
  return previews;
}

function PresetGrid({
  isPro,
  activePresetId,
  onPick,
}: {
  isPro: boolean;
  activePresetId?: string;
  onPick: (preset: QrDesignPreset) => void;
}) {
  const previews = usePresetPreviews();
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
      {QR_DESIGN_PRESETS.map((preset) => {
        const locked = preset.pro && !isPro;
        const active = activePresetId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            aria-pressed={active}
            aria-label={`${preset.name} design${locked ? " (Pro)" : " (Free)"}`}
            onClick={() => onPick(preset)}
            className={`group rounded-2xl border-2 p-2 text-center outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
              active
                ? "border-[#5738F5] bg-[#EEEAFE] shadow-sm"
                : "border-[#E4DEFF] bg-white hover:border-[#C9BFFB]"
            } ${locked ? "opacity-80" : ""}`}
          >
            <span className="relative block overflow-hidden rounded-xl bg-[#F4F1FF]">
              {previews[preset.id] ? (
                <img
                  src={previews[preset.id]}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-contain"
                />
              ) : (
                <span
                  className="block aspect-square w-full"
                  style={{
                    background: preset.gradientTo
                      ? `linear-gradient(135deg, ${preset.darkColor}, ${preset.gradientTo})`
                      : preset.shapeTint,
                  }}
                />
              )}
              {locked && (
                <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-[#5738F5] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-white">
                  <Lock className="h-2.5 w-2.5" /> Pro
                </span>
              )}
            </span>
            <span className="mt-1.5 block truncate text-[11px] font-extrabold text-[#17142B]">
              {preset.name}
            </span>
            <span className="block text-[10px] font-bold text-[#6B6584]">
              {preset.pro ? "Pro" : "Free"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Examples library: every preset rendered live by the real engine with a
 * labelled sample payload. Clicking a design opens the custom designer.
 */
export function QrDesignGallery({ compact = false }: { compact?: boolean }) {
  const previews = usePresetPreviews("https://qrslice.com", 320);
  const shown = compact ? QR_DESIGN_PRESETS.slice(0, 8) : QR_DESIGN_PRESETS;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {shown.map((preset) => (
          <a
            key={preset.id}
            href="/tools/custom-qr-generator"
            className="rounded-2xl border border-[#E4DEFF] bg-white p-3 shadow-sm outline-none transition hover:border-[#5738F5] hover:shadow-md focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
          >
            {previews[preset.id] ? (
              <img
                src={previews[preset.id]}
                alt={`Sample ${preset.name} QR code`}
                loading="lazy"
                className="aspect-square w-full rounded-xl object-contain"
              />
            ) : (
              <span
                className="block aspect-square w-full rounded-xl"
                style={{ background: preset.shapeTint }}
              />
            )}
            <span className="mt-2.5 flex min-h-6 items-center justify-between gap-2 px-1">
              <span className="truncate text-sm font-extrabold text-[#17142B]">{preset.name}</span>
              {preset.pro ? (
                <ProBadge />
              ) : (
                <span className="text-[10px] font-black uppercase tracking-widest text-[#0F766E]">
                  Free
                </span>
              )}
            </span>
          </a>
        ))}
      </div>
      <p className="mt-3 text-xs font-medium text-[#6B6584]">
        Samples are generated live by the QRslice designer and encode the sample link qrslice.com.
        Pick a design in the custom designer and replace it with your own content.
      </p>
    </div>
  );
}

/**
 * Scannability checker shown before download: contrast (weaker gradient
 * stop), quiet zone, logo coverage, backdrop shape, plus a real decode test
 * of the preview pixels with jsQR when available.
 */
export function QrScannabilityCheck({
  design,
  previewUrl,
  payload,
}: {
  design: QrDesign;
  previewUrl: string | null;
  payload?: string;
}) {
  const normalized = normalizeDesign(design);
  const assessment = assessQrScannability({
    darkColor: normalized.darkColor,
    lightColor: normalized.lightColor,
    gradientTo: normalized.gradientTo,
    margin: normalized.margin,
    hasLogo: Boolean(normalized.logoUrl),
    backgroundShape: normalized.backgroundShape,
  });
  const [decode, setDecode] = useState<"idle" | "pass" | "warn">("idle");

  useEffect(() => {
    if (!previewUrl || typeof document === "undefined") {
      setDecode("idle");
      return;
    }
    let alive = true;
    const img = new Image();
    img.onload = () => {
      void (async () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const { default: jsQR } = await import("jsqr");
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(imageData.data, canvas.width, canvas.height);
          if (!alive) return;
          const matches = result && (!payload || result.data === payload.trim());
          setDecode(matches ? "pass" : "warn");
        } catch {
          if (alive) setDecode("idle");
        }
      })();
    };
    img.src = previewUrl;
    return () => {
      alive = false;
    };
  }, [previewUrl, payload]);

  const overall =
    assessment.status === "fail" || decode === "warn"
      ? "Check before printing"
      : assessment.status === "warn"
        ? "Scannable, with a caution"
        : "Ready to scan";
  return (
    <div
      className={`mt-4 rounded-2xl border p-4 text-left ${
        assessment.status === "fail"
          ? "border-red-200 bg-red-50"
          : assessment.status === "warn" || decode === "warn"
            ? "border-amber-200 bg-amber-50"
            : "border-emerald-200 bg-emerald-50"
      }`}
      aria-live="polite"
    >
      <p className="flex items-center gap-2 text-sm font-extrabold text-[#17142B]">
        <ShieldCheck className="h-4 w-4 text-[#4328D9]" /> Scannability check: {overall}
      </p>
      <ul className="mt-2 space-y-1.5">
        {assessment.checks.map((check) => (
          <li
            key={check.id}
            className="flex items-start gap-2 text-xs font-medium leading-relaxed text-[#4B4566]"
          >
            {check.status === "pass" ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${check.status === "fail" ? "text-red-600" : "text-amber-600"}`}
              />
            )}
            <span>
              <span className="font-extrabold text-[#17142B]">{check.label}:</span> {check.detail}
            </span>
          </li>
        ))}
        <li className="flex items-start gap-2 text-xs font-medium leading-relaxed text-[#4B4566]">
          {decode === "pass" ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          )}
          <span>
            <span className="font-extrabold text-[#17142B]">Decode test:</span>{" "}
            {decode === "pass"
              ? "the preview was decoded back to your exact content in this browser."
              : decode === "warn"
                ? "the preview did not decode in this browser. Increase contrast or size and test-scan before printing."
                : "runs on the preview once it renders."}
          </span>
        </li>
      </ul>
    </div>
  );
}

function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={`min-h-11 rounded-xl border px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
              value === option.id
                ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function QrDesignPanel({
  isPro,
  design,
  onChange,
}: {
  isPro: boolean;
  design: QrDesign;
  onChange: (next: QrDesign) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const current = normalizeDesign(design);
  const contrast = checkColorContrast(current.darkColor, current.lightColor);
  const gradientContrast = current.gradientTo
    ? checkColorContrast(current.gradientTo, current.lightColor)
    : null;
  const hexValid = /^#[0-9a-fA-F]{6}$/.test(current.darkColor);
  const transparent = current.lightColor === "#00000000";

  const handleLogoFile = (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      toast.error("Logo must be a PNG, JPG, WebP, or SVG image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo file must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange({ ...current, logoUrl: String(reader.result) });
      toast.success("Center logo added. High error correction is now active.");
    };
    reader.onerror = () => toast.error("Could not read that logo file.");
    reader.readAsDataURL(file);
  };

  const pickPreset = (preset: QrDesignPreset) => {
    if (preset.pro && !isPro) {
      toast.info(`${preset.name} is a Pro design. The four Free designs are ready to use now.`);
      return;
    }
    onChange(
      designFromPreset(preset, current.frameLabel || "SCAN ME", isPro ? current.logoUrl : null),
    );
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[#E4DEFF] bg-white p-4 sm:p-5">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-extrabold leading-snug text-[#17142B]">QR design</span>
        {isPro ? (
          <ProBadge />
        ) : (
          <span className="text-[11px] font-bold text-[#6B6584]">4 Free designs included</span>
        )}
      </div>

      <div>
        <span className={labelCls}>Design presets</span>
        <p className={hintCls}>
          {isPro
            ? "Every preset is unlocked. Customise colours, gradient, shape, logo and frame below."
            : "Beautiful Free designs with a small QRslice caption on downloads. Pro unlocks every preset, custom colours, gradient, logo and no caption."}
        </p>
        <div className="mt-3">
          <PresetGrid isPro={isPro} activePresetId={current.presetId} onPick={pickPreset} />
        </div>
        {!isPro && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              asChild
              className="h-11 rounded-xl bg-[#5738F5] px-6 text-sm font-extrabold text-white shadow-sm hover:bg-[#4328D9]"
            >
              <a href="/pricing">Upgrade to Pro</a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-xl border-[#C9BFFB] bg-white px-6 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
            >
              <a href="/sign-in">Sign in</a>
            </Button>
          </div>
        )}
      </div>

      {isPro && (
        <>
          <ChoiceRow
            label="Module style"
            options={MODULE_STYLES}
            value={current.moduleStyle}
            onChange={(moduleStyle) => onChange({ ...current, moduleStyle })}
          />
          <ChoiceRow
            label="Finder eyes"
            options={EYE_STYLES}
            value={current.eyeStyle}
            onChange={(eyeStyle) => onChange({ ...current, eyeStyle })}
          />
          <div>
            <ChoiceRow
              label="Background shape"
              options={BACKGROUND_SHAPES}
              value={current.backgroundShape}
              onChange={(backgroundShape) => onChange({ ...current, backgroundShape })}
            />
            <p className={hintCls}>
              Circle and heart are backdrop shapes only. The square QR and its quiet zone stay
              untouched inside, so scanning is not affected.
            </p>
          </div>

          <div>
            <span className={labelCls}>QR colour</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => onChange({ ...current, darkColor: p.hex })}
                  aria-pressed={current.darkColor.toLowerCase() === p.hex.toLowerCase()}
                  className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                    current.darkColor.toLowerCase() === p.hex.toLowerCase()
                      ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] ring-2 ring-[#5738F5]/25"
                      : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: p.hex }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label htmlFor="qr-custom-color" className="text-xs font-bold text-[#4B4566]">
                Custom colour
              </label>
              <input
                id="qr-custom-color"
                type="color"
                aria-label="Custom QR colour picker"
                value={hexValid ? current.darkColor : "#4328D9"}
                onChange={(e) => onChange({ ...current, darkColor: e.target.value })}
                className="h-11 w-14 cursor-pointer rounded-xl border border-[#DDD6FE] bg-white p-1 outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
              />
              <Input
                aria-label="Custom QR colour hex value"
                value={current.darkColor}
                onChange={(e) => onChange({ ...current, darkColor: e.target.value.trim() })}
                className="h-11 w-32 rounded-xl border-[#DDD6FE] px-4 font-mono text-xs uppercase focus-visible:ring-4 focus-visible:ring-[#5738F5]/25"
                maxLength={7}
              />
            </div>
            {!hexValid && (
              <p className={errorCls}>Enter a 6-digit hex colour, for example #5738F5.</p>
            )}
            {hexValid && !contrast.isSafe && (
              <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-[#EEEAFE] p-3 text-xs font-bold text-[#4328D9]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                This colour is too light against the background and may not scan. Downloads are
                paused until you pick a darker colour.
              </p>
            )}
          </div>

          <div>
            <span className={labelCls}>Gradient fill</span>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                aria-pressed={Boolean(current.gradientTo)}
                onClick={() =>
                  onChange({ ...current, gradientTo: current.gradientTo ? null : "#7C3AED" })
                }
                className={`min-h-11 rounded-xl border px-4 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                  current.gradientTo
                    ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                    : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                }`}
              >
                {current.gradientTo ? "Gradient on" : "Gradient off"}
              </button>
              {current.gradientTo && (
                <>
                  <input
                    type="color"
                    aria-label="Gradient end colour picker"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(current.gradientTo) ? current.gradientTo : "#7C3AED"
                    }
                    onChange={(e) => onChange({ ...current, gradientTo: e.target.value })}
                    className="h-11 w-14 cursor-pointer rounded-xl border border-[#DDD6FE] bg-white p-1 outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                  />
                  <span className="font-mono text-xs font-bold uppercase text-[#4B4566]">
                    {current.gradientTo}
                  </span>
                </>
              )}
            </div>
            {gradientContrast && !gradientContrast.isSafe && (
              <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-[#EEEAFE] p-3 text-xs font-bold text-[#4328D9]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                The gradient end colour is too light to scan reliably. Downloads are paused until it
                is darker.
              </p>
            )}
          </div>

          <div>
            <span className={labelCls}>Background</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {BG_PRESETS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => onChange({ ...current, lightColor: p.hex })}
                  aria-pressed={current.lightColor === p.hex}
                  className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                    current.lightColor === p.hex
                      ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9] ring-2 ring-[#5738F5]/25"
                      : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                    style={{
                      backgroundColor: p.hex === "#00000000" ? "transparent" : p.hex,
                      backgroundImage:
                        p.hex === "#00000000"
                          ? "repeating-conic-gradient(#DDD6FE 0% 25%, #FFFFFF 0% 50%)"
                          : undefined,
                      backgroundSize: "8px 8px",
                    }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
            {transparent && (
              <p className={hintCls}>
                Transparent PNG keeps real alpha (no backdrop shape). Place it only on a plain light
                surface and test-scan it there. PDF prints on white.
              </p>
            )}
          </div>

          <div>
            <span className={labelCls}>Framed QR Presets (Pro / Business)</span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {QR_FRAMED_PRESETS.map((preset) => {
                const active =
                  current.frameStyle === preset.frameStyle &&
                  current.frameLabel === preset.frameLabel &&
                  current.darkColor === preset.fg;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...current,
                        frameStyle: preset.frameStyle,
                        frameLabel: preset.frameLabel,
                        darkColor: preset.fg,
                        lightColor: preset.bg,
                      })
                    }
                    className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                      active
                        ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]"
                        : "border-[#DDD3FF] bg-white text-[#17142B] hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60"
                        style={{
                          background: preset.secondaryAccent
                            ? `linear-gradient(135deg, ${preset.accent} 50%, ${preset.secondaryAccent} 50%)`
                            : preset.accent,
                        }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className={labelCls}>Frame</span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FRAME_STYLES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChange({ ...current, frameStyle: f.id })}
                  aria-pressed={current.frameStyle === f.id}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                    current.frameStyle === f.id
                      ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                      : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {current.frameStyle !== "none" && (
              <Input
                aria-label="Frame label text"
                value={current.frameLabel}
                onChange={(e) => onChange({ ...current, frameLabel: e.target.value })}
                placeholder="Frame label, for example SCAN ME"
                maxLength={32}
                className={`${pillInputCls} mt-3`}
              />
            )}
          </div>

          <div>
            <span className={labelCls}>Quiet-zone margin</span>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quiet-zone margin">
              {[4, 6, 8].map((margin) => (
                <button
                  key={margin}
                  type="button"
                  aria-pressed={current.margin === margin}
                  onClick={() => onChange({ ...current, margin })}
                  className={`min-h-11 rounded-xl border px-4 py-2 text-xs font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                    current.margin === margin
                      ? "border-[#5738F5] bg-[#5738F5] text-white shadow-sm"
                      : "border-[#DDD6FE] bg-white text-[#4B4566] hover:bg-[#EEEAFE]/60"
                  }`}
                >
                  {margin} modules
                </button>
              ))}
            </div>
            <p className={hintCls}>
              Four modules is the scanning standard and the minimum allowed.
            </p>
          </div>

          <div>
            <span className={labelCls}>Centre logo</span>
            <p className={hintCls}>
              A small logo sits in the middle with a white backing, capped at 20% of the QR width.
              Error correction switches to High automatically so the code still scans.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onChange({ ...current, logoUrl: QRSLICE_LOGO_URL })}
                className="h-11 rounded-xl border-[#C9BFFB] bg-white px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
              >
                Use QRslice logo
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                className="h-11 gap-1.5 rounded-xl border-[#C9BFFB] bg-white px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
              >
                <ImagePlus className="h-4 w-4" /> Upload your logo
              </Button>
              {current.logoUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onChange({ ...current, logoUrl: null })}
                  className="h-11 gap-1 rounded-xl px-4 text-xs font-extrabold text-red-600 hover:bg-red-50"
                >
                  <X className="h-4 w-4" /> Remove
                </Button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                aria-label="Upload center logo"
                className="hidden"
                onChange={(e) => {
                  handleLogoFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Export: one renderer (qr-engine composite) for preview, PNG, SVG    */
/* and PDF, so what you see is exactly what downloads.                 */
/* ------------------------------------------------------------------ */

interface ExportOptions {
  payload: string;
  design: QrDesign;
  watermark: boolean;
  errorCorrectionLevel: QrErrorCorrectionLevel;
  qrSize: number;
}

function compositeOptions(opts: ExportOptions) {
  const design = normalizeDesign(opts.design);
  return {
    payload: opts.payload,
    width: opts.qrSize,
    margin: design.margin,
    darkColor: design.darkColor,
    lightColor: design.lightColor,
    gradientTo: design.gradientTo,
    moduleStyle: design.moduleStyle,
    eyeStyle: design.eyeStyle,
    backgroundShape: design.backgroundShape,
    shapeTint: design.shapeTint,
    frameStyle: design.frameStyle,
    frameLabel: design.frameStyle === "none" ? null : design.frameLabel,
    customLogoUrl: design.logoUrl,
    // A centre logo forces High inside the engine as well.
    errorCorrectionLevel: design.logoUrl ? ("H" as const) : opts.errorCorrectionLevel,
    watermark: opts.watermark,
  };
}

export async function buildExportPng(opts: ExportOptions): Promise<string> {
  return renderCompositeQrPng(compositeOptions(opts));
}

export async function buildExportSvg(opts: ExportOptions): Promise<string> {
  return renderCompositeQrSvg(compositeOptions(opts));
}

/** Print-ready A5 PDF with the same composite embedded (see qr-engine). */
export async function buildExportPdf(opts: ExportOptions): Promise<Blob> {
  return renderCompositeQrPdf(compositeOptions(opts));
}

/* ------------------------------------------------------------------ */

export function QrPreviewCard({
  payload,
  valid,
  invalidMessage,
  design,
  isPro,
  errorCorrectionLevel = "M",
  fileNamePrefix,
  toolSlug,
}: {
  payload: string;
  valid: boolean;
  invalidMessage: string;
  design: QrDesign;
  isPro: boolean;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  fileNamePrefix: string;
  /** When set, successful download/copy counts in Free Tools analytics (signed-in only, counts only). */
  toolSlug?: ToolSlug;
}) {
  const eff = normalizeDesign(effectiveDesign(design, isPro));
  const watermark = !isPro;
  const contrast = checkColorContrast(eff.darkColor, eff.lightColor);
  const gradientContrast = eff.gradientTo
    ? checkColorContrast(eff.gradientTo, eff.lightColor)
    : null;
  const contrastSafe = contrast.isSafe && (gradientContrast?.isSafe ?? true);
  const hexValid = /^#[0-9a-fA-F]{6}$/.test(eff.darkColor);
  const canExport = valid && contrastSafe && hexValid;
  const transparent = eff.lightColor === "#00000000";
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const exportSize = isPro ? 1024 : 512;

  const designKey = JSON.stringify(eff);
  useEffect(() => {
    if (!valid || !payload.trim() || !contrastSafe || !hexValid) {
      setPreviewUrl(null);
      setGenerationError(null);
      return;
    }
    let alive = true;
    buildExportPng({
      payload,
      design: eff,
      watermark,
      errorCorrectionLevel,
      qrSize: 640,
    })
      .then((url) => {
        if (!alive) return;
        setPreviewUrl(url);
        setGenerationError(null);
      })
      .catch(() => {
        if (!alive) return;
        setPreviewUrl(null);
        setGenerationError(
          "This content could not be encoded as a QR code. Shorten it or lower the error correction level, then try again.",
        );
      });
    return () => {
      alive = false;
    };
    // designKey captures every effective-design field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, valid, designKey, watermark, errorCorrectionLevel, contrastSafe, hexValid]);

  const exportOpts = (qrSize: number): ExportOptions => ({
    payload,
    design: eff,
    watermark,
    errorCorrectionLevel,
    qrSize,
  });

  const handlePng = async () => {
    if (!canExport || busy) return;
    setBusy(true);
    try {
      const url = await buildExportPng(exportOpts(exportSize));
      downloadFile(`${fileNamePrefix}.png`, url, "image/png");
      if (toolSlug) trackToolEvent(toolSlug, "download_png");
      toast.success(`PNG downloaded (${exportSize}px).`);
    } catch {
      toast.error("PNG download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSvg = async () => {
    if (!canExport || busy) return;
    setBusy(true);
    try {
      const svg = await buildExportSvg(exportOpts(512));
      downloadFile(`${fileNamePrefix}.svg`, svg, "image/svg+xml");
      if (toolSlug) trackToolEvent(toolSlug, "download_svg");
      toast.success("Vector SVG downloaded.");
    } catch {
      toast.error("SVG download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = async () => {
    if (!canExport || busy) return;
    setBusy(true);
    try {
      const blob = await buildExportPdf(exportOpts(exportSize));
      const url = URL.createObjectURL(blob);
      downloadFile(`${fileNamePrefix}.pdf`, url, "application/pdf");
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (toolSlug) trackToolEvent(toolSlug, "download");
      toast.success("Print-ready PDF downloaded (A5).");
    } catch {
      toast.error("PDF download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!canExport || busy) return;
    setBusy(true);
    try {
      const url = await buildExportPng(exportOpts(exportSize));
      const ok = await copyQrImageToClipboard(url);
      if (ok) {
        setCopied(true);
        if (toolSlug) trackToolEvent(toolSlug, "copy");
        toast.success("QR image copied to clipboard.");
        setTimeout(() => setCopied(false), 2000);
      } else {
        toast.error("Copying images is not supported in this browser. Download the PNG instead.");
      }
    } catch {
      toast.error("Copy failed. Download the PNG instead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="rounded-2xl border border-[#DDD6FE] bg-white p-4 shadow-[0_18px_45px_rgba(67,40,217,0.12)] sm:p-6">
        <h2 className="mb-4 text-center text-lg font-black tracking-tight text-[#17142B]">
          Your QR code
        </h2>

        <div
          aria-live="polite"
          className="mx-auto flex min-h-[15rem] w-full max-w-sm items-center justify-center rounded-2xl border border-[#E4DEFF] bg-[#F4F1FF] p-4 sm:min-h-[22rem] sm:p-5"
          style={
            transparent
              ? {
                  backgroundImage: "repeating-conic-gradient(#E4DEFF 0% 25%, #FFFFFF 0% 50%)",
                  backgroundSize: "24px 24px",
                }
              : undefined
          }
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Generated QR code preview"
              className={`max-h-[15rem] w-auto max-w-full rounded-2xl shadow-sm sm:max-h-[22rem] ${transparent ? "" : "bg-white"}`}
            />
          ) : (
            <p className="px-4 text-center text-sm font-semibold text-[#6B6584]">
              {generationError ?? (valid ? "Generating your QR code…" : invalidMessage)}
            </p>
          )}
        </div>

        {watermark ? (
          <p className="mt-3 text-center text-xs font-semibold text-[#6B6584]">
            Free download is a {exportSize}px PNG in your chosen Free design, with a small
            &ldquo;Made with QRslice&rdquo; caption.{" "}
            <a
              href="/pricing"
              className="rounded-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
            >
              Go Pro
            </a>{" "}
            for every design and no caption.
          </p>
        ) : (
          <p className="mt-3 text-center text-xs font-semibold text-[#6B6584]">
            Pro design active — {exportSize}px PNG exports have no QRslice caption.
          </p>
        )}

        {!contrastSafe && valid && (
          <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#EEEAFE] p-3 text-xs font-bold text-[#4328D9]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Low contrast: this QR may not scan reliably, so downloads are paused.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <Button
            type="button"
            onClick={handlePng}
            disabled={!canExport || busy || !previewUrl}
            aria-busy={busy}
            className="h-12 w-full gap-2 rounded-xl bg-[#5738F5] text-base font-extrabold text-white shadow-sm hover:bg-[#4328D9] disabled:opacity-50"
          >
            <Download className="h-5 w-5" />{" "}
            {busy ? "Preparing…" : `Download PNG (${exportSize}px)`}
          </Button>
          <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleSvg}
              disabled={!canExport || busy || !previewUrl}
              aria-busy={busy}
              className="h-12 gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Vector SVG
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCopy}
              disabled={!canExport || busy || !previewUrl}
              aria-busy={busy}
              className="h-12 gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
            >
              {copied ? <Check className="h-4 w-4 text-[#5738F5]" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy image"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handlePdf}
              disabled={!canExport || busy || !previewUrl}
              aria-busy={busy}
              className="h-12 gap-1.5 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Print PDF
            </Button>
          </div>
        </div>
        {valid && previewUrl && (
          <QrScannabilityCheck design={eff} previewUrl={previewUrl} payload={payload} />
        )}
        {/* Mobile download bar: the preview stacks below the designer on
          phones, so keep the primary download reachable without a long
          scroll back. The in-flow spacer below reserves room at the end
          of the page so the fixed bar never covers final content. */}
        <div
          className={`qs-sticky-cta fixed inset-x-3 z-40 lg:hidden ${valid && previewUrl ? "" : "hidden"}`}
        >
          <Button
            type="button"
            onClick={handlePng}
            disabled={!canExport || busy || !previewUrl}
            aria-busy={busy}
            className="h-12 w-full gap-2 rounded-2xl bg-[#5738F5] text-base font-extrabold text-white shadow-[0_12px_32px_-12px_rgba(67,40,217,0.55)] hover:bg-[#4328D9] disabled:opacity-50"
          >
            <Download className="h-5 w-5" /> {busy ? "Preparing…" : "Download PNG"}
          </Button>
        </div>
      </div>
      {valid && previewUrl ? <div aria-hidden="true" className="h-16 lg:hidden" /> : null}
    </>
  );
}
