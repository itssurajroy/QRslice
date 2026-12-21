import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Link as LinkIcon } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import type { ToolSlug } from "@/lib/tools-catalog";
import type { LinkParseResult } from "@/lib/qr-link-parsers";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import { faqJsonLd } from "@/lib/seo";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  copyText,
  defaultDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";

/**
 * Shared page for the link-type QR tools (YouTube, Spotify, Google Forms,
 * and the rest of the catalog's platform tools). Each route supplies its
 * own parser, copy and FAQ; this component owns the layout, design panel,
 * preview/downloads (with Free watermark and Pro gating via QrToolKit),
 * and counts-only analytics, exactly like the hand-written tool pages.
 */
export interface LinkQrToolConfig {
  slug: ToolSlug;
  title: string;
  subtitle: string;
  /** Frame caption printed under the QR, e.g. "SCAN TO SUBSCRIBE". */
  frameText: string;
  inputLabel: string;
  placeholder: string;
  /** Shown under the input before anything valid is typed. */
  hint: string;
  /** Message in the preview card while the input is empty or invalid. */
  invalidMessage: string;
  /** Noun for the copy button, e.g. "profile link", "meeting link". */
  copyNoun: string;
  fileNamePrefix: string;
  conversionContext: string;
  /** Platform-specific first FAQ; the shared print/pricing FAQs follow. */
  faq: { q: string; a: string };
  /** Optional second field (pre-filled message, amount, ...). */
  secondary?: {
    label: string;
    placeholder: string;
    hint: string;
    multiline?: boolean;
    inputMode?: "decimal" | "text";
  };
  /** One-tap chips that fill the secondary field (or the main input). */
  presets?: { label: string; value: string }[];
  /** Render the main input as a textarea (secret message). */
  multilineInput?: boolean;
  /** Extra named fields (MeCard contact parts, Pix receiver name/city). */
  extraFields?: { key: string; label: string; placeholder: string; hint: string }[];
  parse: (raw: string, secondary: string, extras: Record<string, string>) => LinkParseResult;
}

export function LinkQrToolPage({ config }: { config: LinkQrToolConfig }) {
  useToolOpen(config.slug);
  const { isPro } = useQrPlan();
  const [input, setInput] = useState("");
  const [secondary, setSecondary] = useState("");
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign(config.frameText));
  const [copied, setCopied] = useState(false);

  const trimmed = input.trim();
  const parsed = trimmed ? config.parse(trimmed, secondary, extras) : null;
  const payload = parsed?.ok ? parsed.payload : null;
  const display = parsed?.ok ? parsed.display : null;
  const inputError = parsed && !parsed.ok ? parsed.error : null;
  const valid = Boolean(payload);
  const isWebLink = Boolean(payload && /^https:\/\//.test(payload));

  useEffect(() => {
    if (valid) trackToolEvent(config.slug, "generate");
  }, [valid, payload, config.slug]);

  const handleCopy = async () => {
    if (!payload) return;
    if (await copyText(payload, `${config.copyNoun} copied to clipboard.`)) {
      trackToolEvent(config.slug, "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const applyPreset = (value: string) => {
    if (config.secondary) setSecondary(value);
    else setInput(value);
  };

  const inputId = `${config.slug}-input`;
  const secondaryId = `${config.slug}-secondary`;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#5738F5] selection:text-white">
      <ToolJsonLd toolId={config.slug} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero title={config.title} subtitle={config.subtitle} />

        <section className="relative z-10 pb-16 pt-2 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor={inputId} className={labelCls}>
                    {config.inputLabel}
                  </label>
                  <div className="relative mt-2">
                    {!config.multilineInput && (
                      <LinkIcon
                        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]"
                        aria-hidden="true"
                      />
                    )}
                    {config.multilineInput ? (
                      <Textarea
                        id={inputId}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={config.placeholder}
                        rows={4}
                        aria-invalid={Boolean(inputError)}
                        aria-describedby={inputError ? `${inputId}-error` : `${inputId}-hint`}
                        className="w-full rounded-xl border border-[#DDD6FE] bg-white px-4 py-3.5 text-base font-medium leading-relaxed text-[#17142B] shadow-none outline-none transition placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20 motion-reduce:transition-none"
                      />
                    ) : (
                      <Input
                        id={inputId}
                        type="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={config.placeholder}
                        aria-invalid={Boolean(inputError)}
                        aria-describedby={inputError ? `${inputId}-error` : `${inputId}-hint`}
                        className={`${pillInputCls} pl-12 ${isWebLink ? "pr-24" : ""}`}
                      />
                    )}
                    {isWebLink && payload && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="absolute right-1 top-1/2 h-11 min-h-11 -translate-y-1/2 gap-1 rounded-xl px-3 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                      >
                        <a href={payload} target="_blank" rel="noopener noreferrer">
                          Test <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  {inputError ? (
                    <p id={`${inputId}-error`} role="alert" className={errorCls}>
                      {inputError}
                    </p>
                  ) : (
                    <p id={`${inputId}-hint`} className={hintCls}>
                      {display ? (
                        <>
                          This QR opens{" "}
                          <span className="font-extrabold text-[#4328D9] [overflow-wrap:anywhere]">
                            {display}
                          </span>
                          . Check it before printing.
                        </>
                      ) : (
                        config.hint
                      )}
                    </p>
                  )}
                </div>

                {config.secondary && (
                  <div>
                    <label htmlFor={secondaryId} className={labelCls}>
                      {config.secondary.label}
                    </label>
                    {config.secondary.multiline ? (
                      <Textarea
                        id={secondaryId}
                        value={secondary}
                        onChange={(e) => setSecondary(e.target.value)}
                        placeholder={config.secondary.placeholder}
                        rows={3}
                        aria-describedby={`${secondaryId}-hint`}
                        className="mt-2 w-full rounded-xl border border-[#DDD6FE] bg-white px-4 py-3.5 text-base font-medium leading-relaxed text-[#17142B] shadow-none outline-none transition placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20 motion-reduce:transition-none"
                      />
                    ) : (
                      <Input
                        id={secondaryId}
                        type="text"
                        inputMode={config.secondary.inputMode ?? "text"}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={secondary}
                        onChange={(e) => setSecondary(e.target.value)}
                        placeholder={config.secondary.placeholder}
                        aria-describedby={`${secondaryId}-hint`}
                        className={`${pillInputCls} mt-2`}
                      />
                    )}
                    <p id={`${secondaryId}-hint`} className={hintCls}>
                      {config.secondary.hint}
                    </p>
                  </div>
                )}

                {config.extraFields?.map((field) => (
                  <div key={field.key}>
                    <label htmlFor={`${config.slug}-${field.key}`} className={labelCls}>
                      {field.label}
                    </label>
                    <Input
                      id={`${config.slug}-${field.key}`}
                      type="text"
                      autoComplete="off"
                      value={extras[field.key] ?? ""}
                      onChange={(e) =>
                        setExtras((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      aria-describedby={`${config.slug}-${field.key}-hint`}
                      className={`${pillInputCls} mt-2`}
                    />
                    <p id={`${config.slug}-${field.key}-hint`} className={hintCls}>
                      {field.hint}
                    </p>
                  </div>
                ))}

                {config.presets && config.presets.length > 0 && (
                  <div className="flex flex-wrap gap-2" aria-label="Quick-fill suggestions">
                    {config.presets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyPreset(preset.value)}
                        className="min-h-11 rounded-full border border-[#C9BFFB] bg-white px-4 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopy}
                  disabled={!valid}
                  aria-label={`Copy your ${config.copyNoun}`}
                  className="min-h-11 w-full gap-2 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50 sm:w-auto sm:px-6"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Copied" : `Copy ${config.copyNoun}`}
                </Button>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={config.slug}
                  payload={payload ?? ""}
                  valid={valid}
                  invalidMessage={config.invalidMessage}
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={config.fileNamePrefix}
                />
                <div className="mt-4 rounded-2xl border border-[#E4DEFF] bg-white p-4 shadow-sm sm:p-5">
                  <p className="text-sm font-extrabold leading-snug text-[#17142B]">
                    Static or dynamic?
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                    This code is static: the destination is baked in, free forever, no account. If
                    the destination may change after printing, create a dynamic QR or hosted page in
                    your dashboard instead and edit where it points anytime. Dynamic and hosted
                    pages need a QRslice account; plan limits apply.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href="/dashboard/dynamic-qr"
                      className="inline-flex min-h-11 items-center rounded-xl bg-[#5738F5] px-4 text-sm font-extrabold text-white outline-none transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                    >
                      Create a dynamic QR
                    </a>
                    <a
                      href="/dashboard/hosted"
                      className="inline-flex min-h-11 items-center rounded-xl border border-[#DDD6FE] bg-white px-4 text-sm font-extrabold text-[#4328D9] outline-none transition-colors duration-200 hover:border-[#5738F5] hover:bg-[#EEEAFE] focus-visible:border-[#5738F5] focus-visible:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                    >
                      Hosted pages
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6 lg:p-8">
              {/* FAQPage schema mirrors the three questions rendered below. */}
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify(
                    faqJsonLd([
                      config.faq,
                      {
                        q: "Can I change where this QR points after printing?",
                        a: "This is a static QR: the destination is encoded in the code itself, with no QRslice redirect, so it keeps working without an account. If the destination may change, print a QRslice page link instead and update the link on that page anytime without reprinting.",
                      },
                      {
                        q: "PNG or SVG for print, and why does the free download carry a caption?",
                        a: "Use SVG for posters, packaging and anything a print shop will scale. Free downloads export at 512px with a small Made with QRslice caption below the code. Pro (₹149/month) and Business (₹299/month) remove the caption, export at 1024px and unlock custom colours, frames and a centre logo.",
                      },
                    ]),
                  ).replace(/</g, "\\u003c"),
                }}
              />
              <h2 className="mb-4 text-xl font-black tracking-tight text-[#17142B]">
                Frequently asked questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    {config.faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    {config.faq.a}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change where this QR points after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    This is a static QR: the destination is encoded in the code itself, with no
                    QRslice redirect, so it keeps working without an account. If the destination may
                    change, print a QRslice page link instead and update the link on that page
                    anytime without reprinting.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    PNG or SVG for print, and why does the free download carry a caption?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Use SVG for posters, packaging and anything a print shop will scale. Free
                    downloads export at 512px with a small &ldquo;Made with QRslice&rdquo; caption
                    below the code. Pro (₹149/month) and Business (₹299/month) remove the caption,
                    export at 1024px and unlock custom colours, frames and a centre logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId={config.slug} />
            <RelatedTools currentToolId={config.slug} />
            <QrSliceConversionCard toolContext={config.conversionContext} />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
