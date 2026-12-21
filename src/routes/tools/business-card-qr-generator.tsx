import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Contact, Copy, Crown, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  copyText,
  defaultDesign,
  effectiveDesign,
  normalizeDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { buildVCardPayload, downloadFile, renderCompositeQrPng } from "@/lib/qr-engine";
import { isValidEmail, validateQrUrlInput } from "@/lib/validation";

export const Route = createFileRoute("/tools/business-card-qr-generator")({
  head: () => buildToolHead("business-card-qr-generator"),
  component: BusinessCardQrGeneratorPage,
});

const TOOL_SLUG = "business-card-qr-generator" as const;

interface CardTheme {
  id: string;
  name: string;
  pro: boolean;
  background: string;
  backgroundEnd?: string;
  nameColor: string;
  detailColor: string;
  accent: string;
  swatch: string;
}

const THEMES: CardTheme[] = [
  {
    id: "violet",
    name: "QRslice Violet",
    pro: false,
    background: "#4328D9",
    backgroundEnd: "#5738F5",
    nameColor: "#FFFFFF",
    detailColor: "#EEEAFE",
    accent: "#FFFFFF",
    swatch: "linear-gradient(135deg,#4328D9,#5738F5)",
  },
  {
    id: "clean",
    name: "Clean White",
    pro: false,
    background: "#FFFFFF",
    nameColor: "#17142B",
    detailColor: "#4B4566",
    accent: "#5738F5",
    swatch: "linear-gradient(135deg,#FFFFFF 60%,#EEEAFE 60%)",
  },
  {
    id: "ink",
    name: "Ink Premium",
    pro: true,
    background: "#17142B",
    nameColor: "#FFFFFF",
    detailColor: "#C9BFFB",
    accent: "#5738F5",
    swatch: "linear-gradient(135deg,#17142B 65%,#5738F5 65%)",
  },
  {
    id: "lavender",
    name: "Lavender Gradient",
    pro: true,
    background: "#EEEAFE",
    backgroundEnd: "#C9BFFB",
    nameColor: "#17142B",
    detailColor: "#4328D9",
    accent: "#4328D9",
    swatch: "linear-gradient(135deg,#EEEAFE,#C9BFFB)",
  },
];

/** Strip characters that would corrupt vCard structure or canvas text. */
function cleanField(value: string): string {
  return (
    value
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001F\u007F\\;]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface CardContent {
  name: string;
  title: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  payload: string;
}

async function drawCard(
  theme: CardTheme,
  content: CardContent,
  width: number,
  watermark: boolean,
  design: QrDesign,
): Promise<HTMLCanvasElement> {
  // Standard business-card ratio, 3.5 x 2 inches.
  const height = Math.round((width * 2) / 3.5);
  const s = width / 1050;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  if (theme.backgroundEnd) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, theme.background);
    gradient.addColorStop(1, theme.backgroundEnd);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = theme.background;
  }
  ctx.fillRect(0, 0, width, height);

  // Accent bar down the left edge.
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, 18 * s, height);

  const left = 72 * s;
  const textMaxWidth = width - 400 * s;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  ctx.fillStyle = theme.nameColor;
  ctx.font = `900 ${54 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(cleanField(content.name), left, 128 * s, textMaxWidth);

  let y = 196 * s;
  const roleLine = [cleanField(content.title), cleanField(content.company)]
    .filter(Boolean)
    .join(" · ");
  if (roleLine) {
    ctx.fillStyle = theme.detailColor;
    ctx.font = `700 ${32 * s}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(roleLine, left, y, textMaxWidth);
    y += 76 * s;
  } else {
    y += 24 * s;
  }

  ctx.font = `600 ${30 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = theme.detailColor;
  const contactLines = [
    cleanField(content.phone),
    cleanField(content.email),
    cleanField(content.website).replace(/^https?:\/\//, ""),
  ].filter(Boolean);
  contactLines.slice(0, 3).forEach((line) => {
    ctx.fillText(line, left, y, textMaxWidth);
    y += 48 * s;
  });

  // QR on a white rounded tile so it scans on every theme.
  const tile = 300 * s;
  const tileX = width - tile - 64 * s;
  const tileY = (height - tile) / 2 - 18 * s;
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(23,20,43,0.20)";
  ctx.shadowBlur = 30 * s;
  ctx.shadowOffsetY = 10 * s;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(tileX, tileY, tile, tile, 36 * s);
  else ctx.rect(tileX, tileY, tile, tile);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const qrDesign = normalizeDesign(design);
  const qrUrl = await renderCompositeQrPng({
    payload: content.payload,
    width: 640,
    margin: 4,
    darkColor: qrDesign.darkColor,
    lightColor: qrDesign.lightColor === "#00000000" ? "#FFFFFF" : qrDesign.lightColor,
    gradientTo: qrDesign.gradientTo,
    moduleStyle: qrDesign.moduleStyle,
    eyeStyle: qrDesign.eyeStyle,
    backgroundShape: qrDesign.backgroundShape,
    shapeTint: qrDesign.shapeTint,
    frameStyle: "none",
    frameLabel: null,
    customLogoUrl: qrDesign.logoUrl,
    errorCorrectionLevel: "M",
  });
  const qrImg = await loadImage(qrUrl);
  if (!qrImg) throw new Error("Could not render the QR code for this card.");
  ctx.drawImage(qrImg, tileX + 24 * s, tileY + 24 * s, tile - 48 * s, tile - 48 * s);

  ctx.fillStyle = theme.detailColor;
  ctx.font = `800 ${24 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("SCAN TO SAVE CONTACT", tileX + tile / 2, tileY + tile + 38 * s, tile);

  if (watermark) {
    ctx.fillStyle = theme.detailColor;
    ctx.font = `700 ${22 * s}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Made with QRslice", left, height - 44 * s);
  }

  return canvas;
}

function BusinessCardQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [themeId, setThemeId] = useState(THEMES[0]!.id);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO SAVE CONTACT"));

  const nameError = name.trim() ? null : "Enter your name for the card.";
  const emailError =
    email.trim() && !isValidEmail(email) ? "Enter a valid email address, or leave it blank." : null;
  const phoneDigits = phone.replace(/[^0-9]/g, "");
  const phoneError =
    phone.trim() && (phoneDigits.length < 7 || phoneDigits.length > 15)
      ? "Enter a valid phone number (7 to 15 digits), or leave it blank."
      : null;
  const websiteValidation = website.trim() ? validateQrUrlInput(website) : null;
  const websiteError =
    websiteValidation && !websiteValidation.ok
      ? "Enter a valid public website address, or leave it blank."
      : null;
  const websiteUrl = websiteValidation && websiteValidation.ok ? websiteValidation.url : "";

  const valid = !nameError && !emailError && !phoneError && !websiteError;

  const cleanName = cleanField(name);
  const nameParts = cleanName.split(" ").filter(Boolean);
  const payload = valid
    ? buildVCardPayload({
        firstName: nameParts[0] ?? "",
        lastName: nameParts.slice(1).join(" "),
        organization: cleanField(company),
        title: cleanField(title),
        phone: phone.trim(),
        email: email.trim(),
        website: websiteUrl,
      })
    : "";

  // Default-deny: premium themes fall back to the free theme whenever the
  // plan is Free, signed out, or still loading.
  const selectedTheme = THEMES.find((t) => t.id === themeId) ?? THEMES[0]!;
  const theme = selectedTheme.pro && !isPro ? THEMES[0]! : selectedTheme;
  const cardWidth = isPro ? 1050 : 750;

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, payload]);

  useEffect(() => {
    let alive = true;
    if (!valid || !payload) {
      setQrPreview(null);
      return;
    }
    const eff = normalizeDesign(effectiveDesign(design, isPro));
    renderCompositeQrPng({
      payload,
      width: 384,
      margin: 4,
      darkColor: eff.darkColor,
      lightColor: eff.lightColor === "#00000000" ? "#FFFFFF" : eff.lightColor,
      gradientTo: eff.gradientTo,
      moduleStyle: eff.moduleStyle,
      eyeStyle: eff.eyeStyle,
      backgroundShape: eff.backgroundShape,
      shapeTint: eff.shapeTint,
      frameStyle: "none",
      frameLabel: null,
      customLogoUrl: eff.logoUrl,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (alive) setQrPreview(url);
      })
      .catch(() => {
        if (alive) setQrPreview(null);
      });
    return () => {
      alive = false;
    };
  }, [valid, payload, design, isPro]);

  const content: CardContent = {
    name,
    title,
    company,
    phone,
    email,
    website: websiteUrl,
    payload,
  };

  const handleDownloadCard = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const canvas = await drawCard(
        theme,
        content,
        cardWidth,
        !isPro,
        effectiveDesign(design, isPro),
      );
      const slug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40) || "contact";
      downloadFile(`qrslice-business-card-${slug}.png`, canvas.toDataURL("image/png"), "image/png");
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success(
        `Business card downloaded (${cardWidth}×${Math.round((cardWidth * 2) / 3.5)}px).`,
      );
    } catch {
      toast.error("Card download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadVcf = () => {
    if (!valid) return;
    const slug =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "contact";
    downloadFile(`${slug}-contact.vcf`, payload, "text/vcard");
    trackToolEvent(TOOL_SLUG, "download");
    toast.success("Contact file (.vcf) downloaded.");
  };

  const handleCopyContact = async () => {
    if (!valid) return;
    const lines = [
      cleanName,
      [cleanField(title), cleanField(company)].filter(Boolean).join(" · "),
      cleanField(phone),
      cleanField(email),
      websiteUrl,
    ].filter(Boolean);
    if (await copyText(lines.join("\n"), "Contact details copied.")) {
      trackToolEvent(TOOL_SLUG, "copy");
    }
  };

  const fields: {
    id: string;
    label: string;
    value: string;
    set: (v: string) => void;
    placeholder: string;
    type?: string;
    autoComplete?: string;
    maxLength: number;
    error?: string | null;
  }[] = [
    {
      id: "card-name",
      label: "Full name *",
      value: name,
      set: setName,
      placeholder: "e.g. Aarav Sharma",
      autoComplete: "name",
      maxLength: 60,
      error: nameError,
    },
    {
      id: "card-title",
      label: "Job title",
      value: title,
      set: setTitle,
      placeholder: "e.g. Founder",
      autoComplete: "organization-title",
      maxLength: 60,
    },
    {
      id: "card-company",
      label: "Company",
      value: company,
      set: setCompany,
      placeholder: "e.g. Sharma Studio",
      autoComplete: "organization",
      maxLength: 60,
    },
    {
      id: "card-phone",
      label: "Phone",
      value: phone,
      set: setPhone,
      placeholder: "+91 98765 43210",
      type: "tel",
      autoComplete: "tel",
      maxLength: 24,
      error: phoneError,
    },
    {
      id: "card-email",
      label: "Email",
      value: email,
      set: setEmail,
      placeholder: "you@company.com",
      type: "email",
      autoComplete: "email",
      maxLength: 120,
      error: emailError,
    },
    {
      id: "card-website",
      label: "Website",
      value: website,
      set: setWebsite,
      placeholder: "yourwebsite.com",
      type: "url",
      autoComplete: "url",
      maxLength: 2048,
      error: websiteError,
    },
  ];

  const roleLine = [cleanField(title), cleanField(company)].filter(Boolean).join(" · ");

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId={TOOL_SLUG} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Business Card QR Generator"
          subtitle="Design a business card with a vCard QR code. People scan it and save your contact details; you download the card as a PNG."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {fields.map((field) => (
                    <div key={field.id}>
                      <label htmlFor={field.id} className={`${labelCls} mb-2`}>
                        {field.label}
                      </label>
                      <Input
                        id={field.id}
                        type={field.type ?? "text"}
                        autoComplete={field.autoComplete}
                        value={field.value}
                        onChange={(e) => field.set(e.target.value)}
                        placeholder={field.placeholder}
                        maxLength={field.maxLength}
                        aria-invalid={Boolean(field.error)}
                        aria-describedby={field.error ? `${field.id}-error` : undefined}
                        className={pillInputCls}
                      />
                      {field.error && (
                        <p id={`${field.id}-error`} role="alert" className={errorCls}>
                          {field.error}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <fieldset>
                  <legend className={labelCls}>Card theme</legend>
                  <p className={hintCls}>
                    QRslice Violet and Clean White are free. Ink Premium and Lavender Gradient come
                    with Pro, along with a print-resolution card and no caption.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {THEMES.map((option) => {
                      const locked = option.pro && !isPro;
                      const active = theme.id === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          aria-disabled={locked}
                          aria-label={
                            locked ? `${option.name} theme, Pro only` : `${option.name} theme`
                          }
                          onClick={() => {
                            if (locked) {
                              toast.error(
                                `${option.name} is a Pro theme. Upgrade to unlock it and remove the caption.`,
                              );
                              return;
                            }
                            setThemeId(option.id);
                          }}
                          className={`flex min-h-11 flex-col items-start gap-2 rounded-2xl border p-3 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            active
                              ? "border-[#5738F5] bg-[#EEEAFE] ring-2 ring-[#5738F5]/25"
                              : "border-[#DDD6FE] bg-white hover:bg-[#EEEAFE]/60"
                          } ${locked ? "opacity-70" : ""}`}
                        >
                          <span
                            aria-hidden
                            className="h-9 w-full rounded-2xl border border-black/5"
                            style={{ background: option.swatch }}
                          />
                          <span className="flex w-full items-center justify-between gap-1 text-xs font-extrabold text-[#17142B]">
                            {option.name}
                            {option.pro &&
                              (locked ? (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-[#5738F5]" aria-hidden />
                              ) : (
                                <Crown
                                  className="h-3.5 w-3.5 shrink-0 text-[#5738F5]"
                                  aria-hidden
                                />
                              ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div aria-live="polite">
                  <span className={labelCls}>Card preview</span>
                  <div
                    className="relative mt-2 aspect-[3.5/2] w-full overflow-hidden rounded-2xl shadow-sm"
                    style={{
                      background: theme.backgroundEnd
                        ? `linear-gradient(135deg, ${theme.background}, ${theme.backgroundEnd})`
                        : theme.background,
                    }}
                  >
                    <div
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-2"
                      style={{ background: theme.accent }}
                    />
                    <div className="flex h-full items-center justify-between gap-3 px-6 py-5 sm:px-8">
                      <div className="min-w-0">
                        <p
                          className="truncate text-xl font-black tracking-tight sm:text-2xl"
                          style={{ color: theme.nameColor }}
                        >
                          {cleanName || "Your name"}
                        </p>
                        {roleLine && (
                          <p
                            className="mt-1 truncate text-xs font-bold sm:text-sm"
                            style={{ color: theme.detailColor }}
                          >
                            {roleLine}
                          </p>
                        )}
                        <div
                          className="mt-3 space-y-0.5 text-[11px] font-semibold sm:text-xs"
                          style={{ color: theme.detailColor }}
                        >
                          {cleanField(phone) && <p className="truncate">{cleanField(phone)}</p>}
                          {cleanField(email) && <p className="truncate">{cleanField(email)}</p>}
                          {websiteUrl && (
                            <p className="truncate">{websiteUrl.replace(/^https?:\/\//, "")}</p>
                          )}
                        </div>
                        {!isPro && (
                          <p
                            className="mt-3 text-[10px] font-bold"
                            style={{ color: theme.detailColor }}
                          >
                            Made with QRslice
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-center">
                        <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white p-1.5 shadow-sm sm:h-32 sm:w-32">
                          {qrPreview ? (
                            <img
                              src={qrPreview}
                              alt="vCard QR code on your business card"
                              className="h-full w-full"
                            />
                          ) : (
                            <span className="px-2 text-center text-[10px] font-bold text-[#6B6584]">
                              QR appears here
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-1.5 text-[9px] font-black uppercase tracking-widest"
                          style={{ color: theme.detailColor }}
                        >
                          Scan to save contact
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  <Button
                    type="button"
                    onClick={() => void handleDownloadCard()}
                    disabled={!valid || busy}
                    aria-busy={busy}
                    className="h-14 flex-1 gap-2 rounded-xl bg-[#5738F5] px-6 text-base font-extrabold text-white shadow-sm hover:bg-[#4328D9] disabled:opacity-50"
                  >
                    <Download className="h-5 w-5" />
                    {busy ? "Preparing…" : `Download card PNG (${cardWidth}px)`}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDownloadVcf}
                    disabled={!valid || busy}
                    className="h-14 gap-2 rounded-xl border-[#C9BFFB] bg-white px-6 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" /> Contact file (.vcf)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopyContact()}
                    disabled={!valid || busy}
                    className="h-14 gap-2 rounded-xl border-[#C9BFFB] bg-white px-6 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    <Copy className="h-4 w-4" /> Copy details
                  </Button>
                </div>
                <p className={hintCls}>
                  {isPro
                    ? "Pro card export is 1050×600px (300 dpi at 3.5×2 inches) with no caption."
                    : "Free card export is 750px wide with a small caption. Pro exports at 1050×600px with premium themes and no caption."}{" "}
                  The QR encodes a standard vCard 3.0 contact.
                </p>
              </div>

              <div className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-5">
                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={payload}
                  valid={valid}
                  invalidMessage="Add your name and valid contact details and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-business-card-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Card plus code, one download",
                  body: "Unlike a plain vCard QR, you get the finished designed card as a PNG — ready to share on WhatsApp, email, or print.",
                },
                {
                  title: "Saved in one scan",
                  body: "The QR carries a standard vCard 3.0 contact, so phones offer to save your name, phone, email, and website immediately.",
                },
                {
                  title: "Nothing stored",
                  body: "Your details are encoded in your browser. QRslice never receives or stores your contact information.",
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
                    How is this different from the vCard QR generator?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Both encode the same vCard 3.0 contact. This tool adds designed card themes and
                    a finished business-card PNG download, while the vCard tool focuses on the QR
                    code itself with address fields and design options.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What happens when someone scans the card?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Their phone reads the vCard and offers to save you as a contact with the name,
                    title, company, phone, email, and website you entered. No app or sign-up is
                    needed on their side.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I update my details after sharing the card?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The details are encoded directly in the QR, so a changed number means generating
                    a fresh card. If your details change often, link the website field to a page you
                    can keep current.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free card say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free cards export at 750px wide with a small caption. Pro and Business export at
                    1050×600px with premium themes and no caption, and the QR-only PNG rises from
                    512px to 1024px.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="business-card-qr-generator" />
            <RelatedTools currentToolId={TOOL_SLUG} />
            <QrSliceConversionCard toolContext="digital business card" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
