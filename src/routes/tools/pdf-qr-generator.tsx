import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, ExternalLink, FileText, TriangleAlert } from "lucide-react";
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
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { validateQrUrlInput } from "@/lib/validation";

export const Route = createFileRoute("/tools/pdf-qr-generator")({
  head: () => buildToolHead("pdf-qr-generator"),
  component: PdfQrGeneratorPage,
});

const TOOL_SLUG = "pdf-qr-generator" as const;

/**
 * Link-only PDF QR tool. QRslice does not upload or host the document:
 * the QR encodes the public https link to a PDF that already lives on the
 * user's own hosting (website, Drive share link, menu host, and so on).
 * Copy on this page says exactly that, so nobody prints a code expecting
 * QRslice to store the file.
 */
function PdfQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [urlInput, setUrlInput] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO OPEN PDF"));

  const validation = validateQrUrlInput(urlInput);
  // A hosted document link must be https so scanners are not sent to an
  // insecure page. Bare domains are normalised to https by the validator;
  // an explicit http:// link is rejected here with a specific message.
  const isHttps = validation.ok && validation.url.startsWith("https://");
  const verifiedUrl = validation.ok && isHttps ? validation.url : null;
  const valid = verifiedUrl !== null;
  const urlError = !urlInput.trim()
    ? null
    : !validation.ok
      ? validation.error
      : !isHttps
        ? "Use the https version of your document link. Insecure http links are not encoded."
        : null;

  // Soft hint only: many hosted PDFs are served from extensionless URLs
  // (share links, signed URLs, query strings), so a missing ".pdf" never
  // blocks generation. It just asks the user to double-check the link.
  const looksLikePdf = verifiedUrl ? /\.pdf$/i.test(new URL(verifiedUrl).pathname) : true;
  const showPdfHint = valid && !looksLikePdf;

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, verifiedUrl]);

  const fileNamePrefix = (() => {
    const slug = docTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    return slug ? `qrslice-pdf-qr-${slug}` : "qrslice-pdf-qr";
  })();

  const handleCopyLink = async () => {
    if (!verifiedUrl) return;
    if (await copyText(verifiedUrl, "Document link copied.")) {
      trackToolEvent(TOOL_SLUG, "copy");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId={TOOL_SLUG} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="PDF QR Code Generator"
          subtitle="Turn a link to your hosted PDF into a QR code. You keep hosting the file; the QR opens its link."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="pdf-url-input" className={labelCls}>
                    Link to your hosted PDF
                  </label>
                  <div className="relative mt-2">
                    <FileText className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="pdf-url-input"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://yourwebsite.com/menu.pdf"
                      maxLength={2048}
                      aria-invalid={Boolean(urlError)}
                      aria-describedby={
                        urlError
                          ? "pdf-url-error"
                          : showPdfHint
                            ? "pdf-url-hint pdf-url-warning"
                            : "pdf-url-hint"
                      }
                      className={`${pillInputCls} pl-12 ${verifiedUrl ? "pr-24" : ""}`}
                    />
                    {verifiedUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="absolute right-2 top-1/2 h-9 -translate-y-1/2 gap-1 rounded-xl px-3 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
                      >
                        <a href={verifiedUrl} target="_blank" rel="noopener noreferrer">
                          Test <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                  {urlError ? (
                    <p id="pdf-url-error" role="alert" className={errorCls}>
                      {urlError}
                    </p>
                  ) : (
                    <p id="pdf-url-hint" className={hintCls}>
                      Paste the public https link where your PDF already lives. QRslice does not
                      upload or host your file — the QR encodes this exact link, with no redirect.
                    </p>
                  )}
                  {showPdfHint && (
                    <p
                      id="pdf-url-warning"
                      className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs font-bold leading-relaxed text-amber-800"
                    >
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      This link does not end in .pdf. That is fine for share links and signed URLs —
                      just open the Test link once and confirm it shows your document without asking
                      anyone to sign in.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="pdf-title-input" className={labelCls}>
                    Document title <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id="pdf-title-input"
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g. Spring menu"
                    maxLength={80}
                    aria-describedby="pdf-title-hint"
                    className={`${pillInputCls} mt-2`}
                  />
                  <p id="pdf-title-hint" className={hintCls}>
                    Used only to name your download file. It is not encoded in the QR code.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE]/60 p-5">
                  <h2 className="text-sm font-extrabold text-[#17142B]">Before you print</h2>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs font-medium leading-relaxed text-[#4B4566]">
                    <li>
                      Anyone who scans the code can open the link, so keep private documents off
                      public links.
                    </li>
                    <li>
                      If you replace the PDF at the same link, printed codes keep working. If the
                      link itself changes, you will need a new QR code.
                    </li>
                    <li>Scan the preview with your own phone once before printing in bulk.</li>
                  </ul>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLink}
                    disabled={!verifiedUrl}
                    className="mt-4 h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    <Copy className="h-4 w-4" /> Copy document link
                  </Button>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={verifiedUrl ?? ""}
                  valid={valid}
                  invalidMessage="Paste the https link to your hosted PDF and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={fileNamePrefix}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Menus and price lists",
                  body: "Put one code on every table or counter. Update the PDF at the same link and every printed code shows the new version.",
                },
                {
                  title: "Brochures and manuals",
                  body: "Link packaging, flyers, and product boxes to the full PDF instead of squeezing everything into print.",
                },
                {
                  title: "No hosting lock-in",
                  body: "Your file stays on your hosting and the QR points straight at it. There is no QRslice redirect in between.",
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
                    Does QRslice upload or host my PDF?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. This tool is link-only: your PDF stays wherever you already host it, and the
                    QR code encodes that public https link. If the file moves to a new link,
                    generate a new code.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    My link does not end in .pdf. Can I still use it?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes. Share links and signed URLs often hide the file extension, so we warn
                    instead of blocking. Use the Test link to confirm the document opens publicly,
                    then download the QR.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I update the PDF after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes, as long as the link stays the same. Replace the file at that address and
                    every printed code opens the updated document. The QR itself never expires.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads are 512px PNGs with a small caption below the code. Pro and
                    Business plans export 1024px PNGs and vector SVG with premium designs and no
                    caption.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="pdf-qr-generator" />
            <RelatedTools currentToolId={TOOL_SLUG} />
            <QrSliceConversionCard toolContext="PDF document link" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
