import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Download } from "lucide-react";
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
import { buildCalendarPayload, downloadFile } from "@/lib/qr-engine";

export const Route = createFileRoute("/tools/event-qr-generator")({
  head: () => buildToolHead("event-qr-generator"),
  component: EventQrGeneratorPage,
});

const TOOL_SLUG = "event-qr-generator" as const;
const MAX_EVENT_DAYS = 30;

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDuration(start: Date, end: Date): string {
  const minutes = Math.round((end.getTime() - start.getTime()) / 60_000);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourPart = `${hours} hour${hours === 1 ? "" : "s"}`;
  return rest ? `${hourPart} ${rest} minute${rest === 1 ? "" : "s"}` : hourPart;
}

function EventQrGeneratorPage() {
  useToolOpen(TOOL_SLUG);
  const { isPro } = useQrPlan();
  const [eventName, setEventName] = useState("");
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO ADD EVENT"));

  const nameError = eventName.trim() ? null : "Enter the event name.";
  // datetime-local values carry no timezone, so Date parses them in the
  // visitor's own timezone. buildCalendarPayload then converts to UTC
  // (DTSTART:...Z), which is what makes the event land at the correct
  // moment for guests in other timezones.
  const startDate = startInput ? new Date(startInput) : null;
  const endDate = endInput ? new Date(endInput) : null;
  const startValid = Boolean(startDate && !Number.isNaN(startDate.getTime()));
  const endValid = Boolean(endDate && !Number.isNaN(endDate.getTime()));
  const startError = !startInput
    ? "Choose when the event starts."
    : !startValid
      ? "That start date and time could not be read."
      : null;
  const endError = !endInput
    ? "Choose when the event ends."
    : !endValid
      ? "That end date and time could not be read."
      : startValid && endDate!.getTime() <= startDate!.getTime()
        ? "The end must be after the start."
        : startValid &&
            endDate!.getTime() - startDate!.getTime() > MAX_EVENT_DAYS * 24 * 60 * 60 * 1000
          ? `Events longer than ${MAX_EVENT_DAYS} days are not supported here.`
          : null;

  const valid = !nameError && !startError && !endError;
  const payload = valid
    ? buildCalendarPayload({
        title: eventName.trim(),
        start: startInput,
        end: endInput,
        location: location.trim(),
        description: description.trim(),
      })
    : "";
  const payloadValid = valid && payload.length > 0;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    if (payloadValid) trackToolEvent(TOOL_SLUG, "generate");
  }, [payloadValid, payload]);

  const summaryText = payloadValid
    ? [
        eventName.trim(),
        `Starts: ${formatDateTime(startDate!)}`,
        `Ends: ${formatDateTime(endDate!)}`,
        location.trim() ? `Location: ${location.trim()}` : "",
        description.trim(),
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const handleDownloadIcs = () => {
    if (!payloadValid) return;
    const slug =
      eventName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "event";
    downloadFile(`${slug}.ics`, payload, "text/calendar");
    trackToolEvent(TOOL_SLUG, "download");
  };

  const handleCopySummary = async () => {
    if (!summaryText) return;
    if (await copyText(summaryText, "Event details copied.")) {
      trackToolEvent(TOOL_SLUG, "copy");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId={TOOL_SLUG} />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Event QR Code Generator"
          subtitle="Turn event details into a calendar QR code guests can scan and save, with the correct time in their timezone."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="event-name" className={labelCls}>
                    Event name *
                  </label>
                  <Input
                    id="event-name"
                    type="text"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g. Product launch evening"
                    maxLength={80}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? "event-name-error" : undefined}
                    className={`${pillInputCls} mt-2`}
                  />
                  {nameError && (
                    <p id="event-name-error" role="alert" className={errorCls}>
                      {nameError}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="event-start" className={labelCls}>
                      Starts *
                    </label>
                    <Input
                      id="event-start"
                      type="datetime-local"
                      value={startInput}
                      onChange={(e) => setStartInput(e.target.value)}
                      aria-invalid={Boolean(startError)}
                      aria-describedby={startError ? "event-start-error" : "event-time-hint"}
                      className={`${pillInputCls} mt-2`}
                    />
                    {startError && (
                      <p id="event-start-error" role="alert" className={errorCls}>
                        {startError}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="event-end" className={labelCls}>
                      Ends *
                    </label>
                    <Input
                      id="event-end"
                      type="datetime-local"
                      value={endInput}
                      min={startInput || undefined}
                      onChange={(e) => setEndInput(e.target.value)}
                      aria-invalid={Boolean(endError)}
                      aria-describedby={endError ? "event-end-error" : "event-time-hint"}
                      className={`${pillInputCls} mt-2`}
                    />
                    {endError && (
                      <p id="event-end-error" role="alert" className={errorCls}>
                        {endError}
                      </p>
                    )}
                  </div>
                </div>
                <p id="event-time-hint" className={hintCls}>
                  Enter times in your own timezone{timeZone ? ` (${timeZone})` : ""}. The QR stores
                  them in UTC, so guests elsewhere see the event at the right local time.
                </p>

                <div>
                  <label htmlFor="event-location" className={labelCls}>
                    Location <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Input
                    id="event-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Community Hall, MG Road, Bengaluru"
                    maxLength={160}
                    autoComplete="off"
                    className={`${pillInputCls} mt-2`}
                  />
                </div>

                <div>
                  <label htmlFor="event-description" className={labelCls}>
                    Description <span className="font-semibold text-[#6B6584]">(optional)</span>
                  </label>
                  <Textarea
                    id="event-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What guests should know — agenda, what to bring, dress code…"
                    rows={3}
                    maxLength={500}
                    aria-describedby="event-description-hint"
                    className="mt-2 min-h-24 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                  />
                  <p id="event-description-hint" className={hintCls}>
                    Keep it short: longer descriptions make a denser QR code that is harder to scan
                    from a distance.
                  </p>
                </div>

                <div
                  aria-live="polite"
                  className="rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE]/60 p-5"
                >
                  <h2 className="text-sm font-extrabold text-[#17142B]">Event summary</h2>
                  {payloadValid ? (
                    <dl className="mt-3 space-y-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                      <div>
                        <dt className="sr-only">Event</dt>
                        <dd className="text-base font-black text-[#17142B]">{eventName.trim()}</dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-extrabold text-[#17142B]">Starts</dt>
                        <dd>{formatDateTime(startDate!)}</dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-extrabold text-[#17142B]">Ends</dt>
                        <dd>
                          {formatDateTime(endDate!)} ({formatDuration(startDate!, endDate!)})
                        </dd>
                      </div>
                      {location.trim() && (
                        <div className="flex flex-wrap gap-x-2">
                          <dt className="font-extrabold text-[#17142B]">Location</dt>
                          <dd className="[overflow-wrap:anywhere]">{location.trim()}</dd>
                        </div>
                      )}
                      {description.trim() && (
                        <div>
                          <dt className="sr-only">Description</dt>
                          <dd className="whitespace-pre-line [overflow-wrap:anywhere]">
                            {description.trim()}
                          </dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="mt-2 text-xs font-medium leading-relaxed text-[#4B4566]">
                      Add the event name, start, and end above and a summary of exactly what guests
                      will save appears here.
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadIcs}
                      disabled={!payloadValid}
                      className="h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" /> Download .ics file
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleCopySummary()}
                      disabled={!payloadValid}
                      className="h-11 gap-2 rounded-xl border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                    >
                      <Copy className="h-4 w-4" /> Copy event details
                    </Button>
                  </div>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug={TOOL_SLUG}
                  payload={payload}
                  valid={payloadValid}
                  invalidMessage="Add your event name, start, and end and your calendar QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-event-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Invitations and posters",
                  body: "Print the code on invites, flyers, and venue posters so guests save the date in one scan instead of typing it in.",
                },
                {
                  title: "Correct in every timezone",
                  body: "Times are converted to UTC inside the QR, so a guest travelling in sees the event at the right local moment.",
                },
                {
                  title: "Works with calendar apps",
                  body: "The QR carries a standard iCalendar event that Apple Calendar, Google Calendar, and Outlook can import.",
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
                    How do timezones work with this QR code?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    You enter the start and end in your device timezone. The QR stores those moments
                    in UTC, and each guest&apos;s calendar converts them back to their own timezone
                    — so everyone sees the correct local time for the same event.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What happens when a guest scans the code?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Their phone reads the calendar event and offers to add it, with the name, times,
                    location, and description you entered. Exact prompts vary by calendar app.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change the event after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No — the details are encoded directly in the QR. If the time or venue changes,
                    generate and share a fresh code, and let guests know to replace the saved event.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why does my free download say &ldquo;Made with QRslice&rdquo;?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Free downloads are 512px PNGs with a small caption below the code. Pro and
                    Business export 1024px PNGs and vector SVG with premium designs and no caption.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="event-qr-generator" />
            <RelatedTools currentToolId={TOOL_SLUG} />
            <QrSliceConversionCard toolContext="event calendar QR" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
