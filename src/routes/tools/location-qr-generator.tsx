import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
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
  defaultDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/location-qr-generator")({
  head: () => buildToolHead("location-qr-generator"),
  component: LocationQrGeneratorPage,
});

interface Coordinates {
  lat: number;
  lng: number;
}

function inRange(c: Coordinates): boolean {
  return c.lat >= -90 && c.lat <= 90 && c.lng >= -180 && c.lng <= 180;
}

/**
 * Extracts coordinates from a pasted Google Maps link, entirely on the
 * client. Handles the common shapes: /@lat,lng,zoom, ?q=lat,lng,
 * ?query=lat,lng, !3dlat!4dlng place pins, and a pasted geo: URI.
 * Short links (maps.app.goo.gl) hide the coordinates behind a redirect we
 * deliberately do not follow, so they return null with guidance in the UI.
 */
function parseMapsLink(raw: string): Coordinates | null {
  const text = raw.trim();
  if (!text) return null;
  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i,
  ];
  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) {
      const coords = { lat: Number(m[1]), lng: Number(m[2]) };
      if (Number.isFinite(coords.lat) && Number.isFinite(coords.lng) && inRange(coords)) {
        return coords;
      }
    }
  }
  return null;
}

/** Rounds to 6 decimals (~0.1 m) and drops trailing zeros for a compact payload. */
function formatCoord(value: number): string {
  return String(Number(value.toFixed(6)));
}

function buildLocationPayload(format: "geo" | "maps", coords: Coordinates, label: string): string {
  const pair = `${formatCoord(coords.lat)},${formatCoord(coords.lng)}`;
  if (format === "maps") {
    const query = label.trim() ? `${pair} (${label.trim()})` : pair;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return label.trim()
    ? `geo:${pair}?q=${pair}(${encodeURIComponent(label.trim())})`
    : `geo:${pair}`;
}

function LocationQrGeneratorPage() {
  useToolOpen("location-qr-generator");
  const { isPro } = useQrPlan();
  const [inputMode, setInputMode] = useState<"coords" | "link">("coords");
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [mapsLink, setMapsLink] = useState("");
  const [label, setLabel] = useState("");
  const [format, setFormat] = useState<"geo" | "maps">("geo");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN FOR DIRECTIONS"));

  const lat = Number(latInput);
  const lng = Number(lngInput);
  const latError =
    inputMode !== "coords" || latInput.trim() === ""
      ? latInput.trim() === "" && inputMode === "coords"
        ? "Enter the latitude."
        : null
      : !Number.isFinite(lat) || lat < -90 || lat > 90
        ? "Latitude must be a number between -90 and 90."
        : null;
  const lngError =
    inputMode !== "coords" || lngInput.trim() === ""
      ? lngInput.trim() === "" && inputMode === "coords"
        ? "Enter the longitude."
        : null
      : !Number.isFinite(lng) || lng < -180 || lng > 180
        ? "Longitude must be a number between -180 and 180."
        : null;

  const linkCoords = inputMode === "link" ? parseMapsLink(mapsLink) : null;
  const isShortLink = /maps\.app\.goo\.gl|goo\.gl\/maps/i.test(mapsLink);
  const linkError =
    inputMode !== "link" || !mapsLink.trim()
      ? inputMode === "link" && !mapsLink.trim()
        ? "Paste a Google Maps link."
        : null
      : linkCoords
        ? null
        : isShortLink
          ? "Short Maps links hide the coordinates, and this tool does not follow redirects. Open the link, copy the full address-bar URL (it contains @latitude,longitude), and paste that instead."
          : "No coordinates found in that link. Paste a full Google Maps URL containing @latitude,longitude, or switch to entering coordinates directly.";

  const labelError = label.length > 80 ? "Keep the place label to 80 characters or fewer." : null;

  const coords: Coordinates | null =
    inputMode === "coords" ? (!latError && !lngError ? { lat, lng } : null) : linkCoords;
  const valid = Boolean(coords) && !labelError;
  const payload = valid && coords ? buildLocationPayload(format, coords, label) : "";

  useEffect(() => {
    if (valid) trackToolEvent("location-qr-generator", "generate");
  }, [valid, payload]);

  const toggleCls = (active: boolean) =>
    `flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
      active
        ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
        : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
    }`;

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="location-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Location QR Code Generator"
          subtitle="One scan opens your shop, venue, or meeting point in the visitor's maps app, ready for directions."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <span id="location-input-label" className={labelCls}>
                    How do you want to add the place?
                  </span>
                  <div
                    role="group"
                    aria-labelledby="location-input-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setInputMode("coords")}
                      aria-pressed={inputMode === "coords"}
                      className={toggleCls(inputMode === "coords")}
                    >
                      Latitude &amp; longitude
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode("link")}
                      aria-pressed={inputMode === "link"}
                      className={toggleCls(inputMode === "link")}
                    >
                      Paste a Maps link
                    </button>
                  </div>
                </div>

                {inputMode === "coords" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="location-lat" className={labelCls}>
                        Latitude *
                      </label>
                      <Input
                        id="location-lat"
                        type="text"
                        inputMode="decimal"
                        value={latInput}
                        onChange={(e) => setLatInput(e.target.value)}
                        placeholder="28.6139"
                        aria-invalid={Boolean(latError && latInput)}
                        aria-describedby={
                          latError && latInput ? "location-lat-error" : "location-lat-hint"
                        }
                        className={`${pillInputCls} mt-2`}
                      />
                      {latError && latInput ? (
                        <p id="location-lat-error" role="alert" className={errorCls}>
                          {latError}
                        </p>
                      ) : (
                        <p id="location-lat-hint" className={hintCls}>
                          Between -90 and 90. Delhi is about 28.61.
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="location-lng" className={labelCls}>
                        Longitude *
                      </label>
                      <Input
                        id="location-lng"
                        type="text"
                        inputMode="decimal"
                        value={lngInput}
                        onChange={(e) => setLngInput(e.target.value)}
                        placeholder="77.2090"
                        aria-invalid={Boolean(lngError && lngInput)}
                        aria-describedby={
                          lngError && lngInput ? "location-lng-error" : "location-lng-hint"
                        }
                        className={`${pillInputCls} mt-2`}
                      />
                      {lngError && lngInput ? (
                        <p id="location-lng-error" role="alert" className={errorCls}>
                          {lngError}
                        </p>
                      ) : (
                        <p id="location-lng-hint" className={hintCls}>
                          Between -180 and 180. Delhi is about 77.21.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="location-link" className={labelCls}>
                      Google Maps link *
                    </label>
                    <div className="relative mt-2">
                      <MapPin className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                      <Input
                        id="location-link"
                        type="url"
                        inputMode="url"
                        value={mapsLink}
                        onChange={(e) => setMapsLink(e.target.value)}
                        placeholder="https://www.google.com/maps/place/…/@28.6139,77.2090,17z"
                        aria-invalid={Boolean(linkError && mapsLink)}
                        aria-describedby={
                          linkError && mapsLink ? "location-link-error" : "location-link-hint"
                        }
                        className={`${pillInputCls} pl-12`}
                      />
                    </div>
                    {linkError && mapsLink ? (
                      <p id="location-link-error" role="alert" className={errorCls}>
                        {linkError}
                      </p>
                    ) : (
                      <p id="location-link-hint" className={hintCls}>
                        {linkCoords
                          ? `Coordinates found: ${formatCoord(linkCoords.lat)}, ${formatCoord(linkCoords.lng)}.`
                          : "Open your place in Google Maps and copy the full address-bar URL. The link is read on your device only — nothing is fetched."}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="location-label" className={labelCls}>
                    Place label (optional)
                  </label>
                  <Input
                    id="location-label"
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="QRslice Studio, Connaught Place"
                    aria-invalid={Boolean(labelError)}
                    aria-describedby={labelError ? "location-label-error" : "location-label-hint"}
                    className={`${pillInputCls} mt-2`}
                  />
                  {labelError ? (
                    <p id="location-label-error" role="alert" className={errorCls}>
                      {labelError}
                    </p>
                  ) : (
                    <p id="location-label-hint" className={hintCls}>
                      Shown as the pin name in most maps apps.
                    </p>
                  )}
                </div>

                <div>
                  <span id="location-format-label" className={labelCls}>
                    QR format
                  </span>
                  <div
                    role="group"
                    aria-labelledby="location-format-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setFormat("geo")}
                      aria-pressed={format === "geo"}
                      className={toggleCls(format === "geo")}
                    >
                      geo: (any maps app)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormat("maps")}
                      aria-pressed={format === "maps"}
                      className={toggleCls(format === "maps")}
                    >
                      Google Maps link
                    </button>
                  </div>
                  <p className={hintCls}>
                    geo: lets the phone offer its installed maps apps. The Google Maps link opens
                    Google Maps specifically and also works in a browser.
                  </p>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="location-qr-generator"
                  payload={payload}
                  valid={valid}
                  invalidMessage="Add valid coordinates or a Maps link and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-location-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Invitations and venues",
                  body: "Print directions on wedding cards, event passes, and flyers so guests navigate straight to the venue.",
                },
                {
                  title: "Storefronts and listings",
                  body: "Add a scan-for-directions code to banners, packaging, and property boards.",
                },
                {
                  title: "No tracking redirect",
                  body: "Coordinates sit directly in the code. Scanning opens the maps app without passing through our servers.",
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
                    How do I find my coordinates?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    In Google Maps, right-click (or long-press) your spot — the coordinates appear
                    at the top of the menu. Or open the place, copy the full address-bar URL, and
                    paste it into the Maps link option here.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    geo: or Google Maps link — which should I pick?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Choose geo: if your audience uses different maps apps; the phone asks which one
                    to open. Choose the Google Maps link if you want Google Maps every time,
                    including on desktop browsers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads (512px PNG) carry a small caption below the code. Pro and
                    Business remove the caption, export 1024px PNG, and unlock custom colors,
                    frames, and a center logo.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="location-qr-generator" />
            <RelatedTools currentToolId="location-qr-generator" />
            <QrSliceConversionCard toolContext="location QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
