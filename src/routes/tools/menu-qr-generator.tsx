import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link as LinkIcon, ExternalLink, Copy, Check, Printer } from "lucide-react";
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
import { downloadFile } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  QrDesignPanel,
  QrPreviewCard,
  ToolHero,
  buildExportPng,
  copyText,
  defaultDesign,
  effectiveDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";
import { validateQrUrlInput } from "@/lib/validation";
import { StandeeDesigner } from "@/components/qr/StandeeDesigner";
import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/dashboard";
import { hostedUrl, isMissingHostedTable } from "@/lib/hosted";
import { MenuStandeeArt, TableTentArt } from "@/components/illustrations/HostedArt";

// Final analytics slug for this tool. Registration in FREE_TOOLS and the
// tools catalog is handled by the catalog slice; the slug string is fixed.
const TOOL_SLUG = "menu-qr-generator" as const;

export const Route = createFileRoute("/tools/menu-qr-generator")({
  head: () => buildToolHead("menu-qr-generator"),
  component: MenuQrGeneratorPage,
});

/**
 * Printable table-tent PNG: headline band, QR, optional restaurant name and
 * the plan caption. Free exports carry "Made with QRslice" and a 512px QR;
 * Pro/Business exports are 1024px with no caption. All text is drawn with
 * canvas fillText, so user text can never inject markup.
 */
async function buildTableTentPng(opts: {
  payload: string;
  design: QrDesign;
  isPro: boolean;
  restaurantName: string;
}): Promise<string> {
  const qrSize = opts.isPro ? 1024 : 512;
  const qrUrl = await buildExportPng({
    payload: opts.payload,
    design: effectiveDesign(opts.design, opts.isPro),
    watermark: false,
    errorCorrectionLevel: "M",
    qrSize,
  });
  const pad = Math.round(qrSize * 0.12);
  const width = qrSize + pad * 2;
  const headerH = Math.round(qrSize * 0.3);
  const nameH = opts.restaurantName ? Math.round(qrSize * 0.11) : 0;
  const subH = Math.round(qrSize * 0.1);
  const captionH = opts.isPro ? 0 : Math.round(qrSize * 0.075);
  const height = headerH + pad + qrSize + nameH + subH + captionH + pad;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrUrl;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, headerH);
  gradient.addColorStop(0, "#4328D9");
  gradient.addColorStop(1, "#5738F5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, headerH);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EEEAFE";
  ctx.font = `800 ${Math.round(qrSize * 0.04)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("OUR MENU", width / 2, headerH * 0.28, width - pad);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${Math.round(qrSize * 0.085)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("Scan for Menu", width / 2, headerH * 0.68, width - pad);

  const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = qrUrl;
  });
  if (!qrImg) return qrUrl;
  const qrY = headerH + pad;
  ctx.drawImage(qrImg, pad, qrY, qrSize, qrSize);

  let cursorY = qrY + qrSize;
  if (opts.restaurantName) {
    ctx.fillStyle = "#17142B";
    ctx.font = `800 ${Math.round(qrSize * 0.055)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(opts.restaurantName.slice(0, 60), width / 2, cursorY + nameH / 2, width - pad);
    cursorY += nameH;
  }
  ctx.fillStyle = "#4B4566";
  ctx.font = `600 ${Math.round(qrSize * 0.042)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText("Point your camera at the code", width / 2, cursorY + subH / 2, width - pad);
  cursorY += subH;

  if (!opts.isPro) {
    ctx.fillStyle = "#6B6584";
    ctx.font = `700 ${Math.round(qrSize * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("Made with QRslice", width / 2, cursorY + captionH / 2, width - pad);
  }
  return canvas.toDataURL("image/png");
}

function MenuQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [linkInput, setLinkInput] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN FOR MENU"));
  const [copied, setCopied] = useState(false);
  const [tentBusy, setTentBusy] = useState(false);
  const [mode, setMode] = useState<"hosted" | "external">("external");

  // Hosted mode: a signed-in owner can point the QR at the menu hosted on
  // their own QRslice link (/{username}/menu) instead of an external link.
  const profileQuery = useQuery({
    ...myProfileQuery,
    enabled: typeof window !== "undefined",
    retry: false,
  });
  const hostedMenuQuery = useQuery({
    queryKey: ["hosted-menu-for-tool", profileQuery.data?.id],
    enabled: Boolean(profileQuery.data?.id),
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hosted_pages" as never)
        .select("id, title, slug, published")
        .eq("profile_id", profileQuery.data!.id)
        .eq("type", "menu")
        .order("is_primary", { ascending: false })
        .order("created_at");
      if (error) {
        return {
          pages: [] as { id: string; title: string; slug: string; published: boolean }[],
          setupRequired: isMissingHostedTable(error),
        };
      }
      return {
        pages: (data ?? []) as { id: string; title: string; slug: string; published: boolean }[],
        setupRequired: false,
      };
    },
  });
  const hostedPage =
    hostedMenuQuery.data?.pages.find((page) => page.published) ??
    hostedMenuQuery.data?.pages[0] ??
    null;
  const hostedMenuUrl =
    profileQuery.data && hostedPage
      ? hostedUrl(profileQuery.data.username, "menu", hostedPage.slug)
      : null;

  const trimmed = linkInput.trim();
  const validation = trimmed ? validateQrUrlInput(trimmed) : null;
  const externalUrl = validation?.ok ? validation.url : null;
  const verifiedUrl = mode === "hosted" ? hostedMenuUrl : externalUrl;
  const valid = Boolean(verifiedUrl);
  const linkError = mode === "external" && validation && !validation.ok ? validation.error : null;

  useEffect(() => {
    if (valid) trackToolEvent(TOOL_SLUG, "generate");
  }, [valid, verifiedUrl]);

  const handleCopyLink = async () => {
    if (!verifiedUrl) return;
    if (await copyText(verifiedUrl, "Menu link copied to clipboard.")) {
      trackToolEvent(TOOL_SLUG, "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTableTent = async () => {
    if (!verifiedUrl || tentBusy) return;
    setTentBusy(true);
    try {
      const url = await buildTableTentPng({
        payload: verifiedUrl,
        design,
        isPro,
        restaurantName: restaurantName.trim(),
      });
      downloadFile("qrslice-menu-table-tent.png", url, "image/png");
      trackToolEvent(TOOL_SLUG, "download_png");
      toast.success("Printable table-tent PNG downloaded.");
    } catch {
      toast.error("Table-tent download failed. Please try again.");
    } finally {
      setTentBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="menu-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Restaurant Menu QR Code Generator"
          subtitle="Host your menu on your QRslice link, or link a menu you already have. Get a QR code plus a printable standee for every table."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <span className={labelCls}>Where is your menu?</span>
                  <div
                    className="mt-2 grid grid-cols-2 gap-2"
                    role="group"
                    aria-label="Menu source"
                  >
                    <button
                      type="button"
                      aria-pressed={mode === "hosted"}
                      onClick={() => setMode("hosted")}
                      className={`min-h-11 rounded-xl px-3 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                        mode === "hosted"
                          ? "bg-[#5738F5] text-white"
                          : "border border-[#DDD3FF] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
                      }`}
                    >
                      Hosted on QRslice
                    </button>
                    <button
                      type="button"
                      aria-pressed={mode === "external"}
                      onClick={() => setMode("external")}
                      className={`min-h-11 rounded-xl px-3 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                        mode === "external"
                          ? "bg-[#5738F5] text-white"
                          : "border border-[#DDD3FF] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
                      }`}
                    >
                      External menu link
                    </button>
                  </div>
                  {mode === "hosted" && (
                    <div className="mt-3 rounded-xl bg-[#F4F1FF] px-4 py-3 text-sm font-semibold leading-relaxed text-[#4B4566]">
                      {!profileQuery.data ? (
                        <>
                          Build your menu once in QRslice and it lives at your own link, like
                          qrslice.com/yourname/menu — update dishes and prices anytime without
                          reprinting.{" "}
                          <Link
                            to="/sign-up"
                            className="font-extrabold text-[#4328D9] underline underline-offset-2"
                          >
                            Create your free menu
                          </Link>{" "}
                          or{" "}
                          <Link
                            to="/sign-in"
                            className="font-extrabold text-[#4328D9] underline underline-offset-2"
                          >
                            sign in
                          </Link>{" "}
                          if you already have one.
                        </>
                      ) : hostedMenuQuery.data?.setupRequired ? (
                        <>
                          Hosted menus need a one-time database update (migration 0015) before they
                          can be saved. The external link mode below works right now.
                        </>
                      ) : hostedPage ? (
                        <>
                          Your hosted menu:{" "}
                          <span className="font-extrabold text-[#4328D9]">{hostedMenuUrl}</span>
                          {hostedPage.published
                            ? " — published and ready to print."
                            : " — saved as a draft. Publish it before printing so guests can open it."}{" "}
                          <Link
                            to="/dashboard/hosted"
                            className="font-extrabold text-[#4328D9] underline underline-offset-2"
                          >
                            Edit menu
                          </Link>
                        </>
                      ) : (
                        <>
                          You have not built a hosted menu yet.{" "}
                          <Link
                            to="/dashboard/hosted"
                            className="font-extrabold text-[#4328D9] underline underline-offset-2"
                          >
                            Build it in Hosted pages
                          </Link>{" "}
                          — scan your printed menu or add dishes, publish, then come back for the
                          QR.
                        </>
                      )}
                    </div>
                  )}
                </div>

                {mode === "external" && (
                  <div>
                    <label htmlFor="menu-link" className={labelCls}>
                      Your menu link
                    </label>
                    <div className="relative mt-2">
                      <LinkIcon className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                      <Input
                        id="menu-link"
                        type="url"
                        inputMode="url"
                        autoComplete="url"
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        placeholder="https://yourrestaurant.com/menu"
                        aria-invalid={Boolean(linkError)}
                        aria-describedby={linkError ? "menu-link-error" : "menu-link-hint"}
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
                    {linkError ? (
                      <p id="menu-link-error" role="alert" className={errorCls}>
                        {linkError}
                      </p>
                    ) : (
                      <p id="menu-link-hint" className={hintCls}>
                        Paste a menu on your own website, a PDF link, or any public https page you
                        control. Make sure it opens without a login. No menu page yet? Switch to
                        “Hosted on QRslice” above and build one on your QRslice link instead.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="menu-restaurant-name" className={labelCls}>
                    Restaurant name on the table tent{" "}
                    <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id="menu-restaurant-name"
                    type="text"
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value.slice(0, 60))}
                    placeholder="e.g. Sharma Cafe"
                    autoComplete="organization"
                    aria-describedby="menu-restaurant-name-hint"
                    className={`${pillInputCls} mt-2`}
                  />
                  <p id="menu-restaurant-name-hint" className={hintCls}>
                    Printed under the QR on the table-tent download only. It is not encoded in the
                    QR code itself.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Button
                    type="button"
                    onClick={handleTableTent}
                    disabled={!valid || tentBusy}
                    aria-busy={tentBusy}
                    aria-label="Download printable menu table tent PNG"
                    className="min-h-11 gap-2 rounded-xl bg-[#5738F5] text-sm font-extrabold text-white hover:bg-[#4328D9] disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4" />
                    {tentBusy ? "Preparing…" : "Download table tent PNG"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLink}
                    disabled={!valid}
                    aria-label="Copy your menu link"
                    className="min-h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Copied" : "Copy menu link"}
                  </Button>
                </div>
                <p className={hintCls}>
                  Free table tents use a 512px QR with a small &ldquo;Made with QRslice&rdquo;
                  caption. Pro (₹149/month) and Business (₹299/month) use a 1024px QR with no
                  caption. Print, fold or stand it on each table, and test-scan before service.
                </p>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={verifiedUrl ?? ""}
                  valid={valid}
                  invalidMessage="Paste your menu link and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-menu-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Update prices without reprinting",
                  body: "Keep the same menu link and edit the page or PDF behind it. The printed QR keeps working because the link never changes.",
                },
                {
                  title: "Works with any menu page",
                  body: "Your website menu, a PDF, or a page on a service you already use. If the link opens publicly on a phone, the QR will work.",
                },
                {
                  title: "Static and direct",
                  body: "The QR encodes your menu link itself, with no QRslice redirect in between and no expiry added by us.",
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

            <div className="mt-8">
              <StandeeDesigner
                payload={verifiedUrl ?? ""}
                valid={valid}
                headline="Scan for Menu"
                eyebrow="Our menu"
                businessName={restaurantName.trim() || hostedPage?.title || ""}
                subline="Point your camera at the code"
                isPro={isPro}
                fileNamePrefix="qrslice-menu-standee"
                onExport={() => trackToolEvent(TOOL_SLUG, "download_png")}
              />
            </div>

            <section
              aria-label="Menu standee and table tent examples"
              className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 className="text-xl font-black text-[#17142B]">How it looks on the table</h2>
              <p className="mt-2 max-w-3xl text-sm font-medium leading-relaxed text-[#4B4566]">
                Print the standee for the counter or a table tent for each table. Guests scan once
                and your hosted menu opens on their phone, with dishes and prices you can update
                without reprinting.
              </p>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <figure className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]">
                  <MenuStandeeArt className="block h-auto w-full" />
                  <figcaption className="p-4 text-sm font-bold text-[#17142B]">
                    Menu standee{" "}
                    <span className="block pt-1 text-xs font-medium leading-relaxed text-[#4B4566]">
                      Counter or entrance display that opens your hosted menu page.
                    </span>
                  </figcaption>
                </figure>
                <figure className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]">
                  <TableTentArt className="block h-auto w-full" />
                  <figcaption className="p-4 text-sm font-bold text-[#17142B]">
                    Table tent{" "}
                    <span className="block pt-1 text-xs font-medium leading-relaxed text-[#4B4566]">
                      Folded card for each table, visible from the seat.
                    </span>
                  </figcaption>
                </figure>
              </div>
            </section>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does QRslice host or build my menu?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes. With a free QRslice account you can build your menu in Hosted pages — add
                    dishes, categories, veg/non-veg marks and prices, or scan your printed menu —
                    and it lives at your own link, like qrslice.com/yourname/menu. Prefer a menu you
                    already host elsewhere? Use the external link mode on this page instead. Either
                    way you stay in control of your menu and prices.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change my menu after printing the tents?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes, as long as the link stays the same. Update the page or PDF behind the link
                    and every printed tent shows the new menu. If you move to a different link,
                    generate and print a fresh QR.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What makes a good menu link for QR?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    A public https page that loads fast on mobile data, needs no login, and is
                    readable without zooming. Test the link on a phone that is not on your WiFi
                    before printing.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads carry a small caption below the code and export at 512px. Pro
                    (₹149/month) and Business (₹299/month) remove the caption, export at 1024px and
                    unlock custom colours, frames and a centre logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="menu-qr-generator" />
            <RelatedTools currentToolId="menu-qr-generator" />
            <QrSliceConversionCard toolContext="restaurant menu link" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
