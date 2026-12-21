import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink, Phone, Copy, Check } from "lucide-react";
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
import { buildWhatsAppPayload } from "@/lib/qr-engine";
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

export const Route = createFileRoute("/tools/whatsapp-qr-generator")({
  head: () => buildToolHead("whatsapp-qr-generator"),
  component: WhatsAppQrGeneratorPage,
});

const COUNTRY_CODES = [
  { code: "+91", label: "India (+91)" },
  { code: "+1", label: "US / Canada (+1)" },
  { code: "+44", label: "United Kingdom (+44)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+966", label: "Saudi Arabia (+966)" },
  { code: "+974", label: "Qatar (+974)" },
  { code: "+965", label: "Kuwait (+965)" },
  { code: "+968", label: "Oman (+968)" },
  { code: "+973", label: "Bahrain (+973)" },
  { code: "+92", label: "Pakistan (+92)" },
  { code: "+880", label: "Bangladesh (+880)" },
  { code: "+94", label: "Sri Lanka (+94)" },
  { code: "+977", label: "Nepal (+977)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+60", label: "Malaysia (+60)" },
  { code: "+62", label: "Indonesia (+62)" },
  { code: "+63", label: "Philippines (+63)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+64", label: "New Zealand (+64)" },
  { code: "+49", label: "Germany (+49)" },
  { code: "+33", label: "France (+33)" },
  { code: "+39", label: "Italy (+39)" },
  { code: "+34", label: "Spain (+34)" },
  { code: "+31", label: "Netherlands (+31)" },
  { code: "+353", label: "Ireland (+353)" },
  { code: "+27", label: "South Africa (+27)" },
  { code: "+234", label: "Nigeria (+234)" },
  { code: "+254", label: "Kenya (+254)" },
  { code: "+55", label: "Brazil (+55)" },
  { code: "+52", label: "Mexico (+52)" },
];

/**
 * Normalizes the phone field: strips formatting, a leading trunk 0, and the
 * country code if the user pasted the full international number.
 */
function normalizePhone(raw: string, countryCode: string): string {
  let digits = raw.replace(/[^0-9]/g, "");
  const code = countryCode.replace(/[^0-9]/g, "");
  if (digits.startsWith("00" + code)) digits = digits.slice(2 + code.length);
  else if (digits.length > 10 && digits.startsWith(code)) digits = digits.slice(code.length);
  if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
  return digits;
}

function WhatsAppQrGeneratorPage() {
  useToolOpen("whatsapp-qr-generator");
  const { isPro } = useQrPlan();
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("Hi! I would like to inquire about your services.");
  const [copiedLink, setCopiedLink] = useState(false);
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO CHAT ON WHATSAPP"));

  const cleanPhone = normalizePhone(phone, countryCode);
  const totalDigits = countryCode.replace(/[^0-9]/g, "").length + cleanPhone.length;
  const phoneError = /[A-Za-z]/.test(phone)
    ? "Enter only the phone number, without letters."
    : !cleanPhone
      ? "Enter the WhatsApp phone number."
      : cleanPhone.length < 7 || totalDigits > 15
        ? "Enter a valid phone number without the country code, for example 9876543210."
        : countryCode === "+91" && cleanPhone.length !== 10
          ? "Indian mobile numbers are 10 digits. Check the number and try again."
          : null;
  const valid = !phoneError;
  const waUrl = valid ? buildWhatsAppPayload({ countryCode, phone: cleanPhone, message }) : "";

  const handleCopyLink = async () => {
    if (!valid) return;
    if (await copyText(waUrl, "WhatsApp link copied to clipboard.")) {
      trackToolEvent("whatsapp-qr-generator", "copy");
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="whatsapp-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="WhatsApp QR Code Generator"
          subtitle="Let customers and followers start a WhatsApp conversation with one scan — no need to save your number first."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-5 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="wa-phone" className={`${labelCls} mb-2`}>
                    Country code and WhatsApp number *
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      id="wa-country-code"
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-12 w-full shrink-0 rounded-xl border border-[#DDD6FE] bg-white px-4 text-sm font-bold text-[#17142B] outline-none focus:border-[#5738F5] focus:ring-4 focus:ring-[#5738F5]/20 sm:w-auto"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="relative min-w-0 flex-1">
                      <Phone className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                      <Input
                        id="wa-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        aria-invalid={Boolean(phone && phoneError)}
                        aria-describedby={phone && phoneError ? "wa-phone-error" : "wa-phone-hint"}
                        className={`${pillInputCls} pl-12 font-mono`}
                      />
                    </div>
                  </div>
                  {phone && phoneError ? (
                    <p id="wa-phone-error" role="alert" className={errorCls}>
                      {phoneError}
                    </p>
                  ) : (
                    <p id="wa-phone-hint" className={`${hintCls} break-all`}>
                      Link preview: wa.me/{countryCode.replace(/[^0-9]/g, "")}
                      {cleanPhone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="wa-msg" className={`${labelCls} mb-2`}>
                    Pre-filled message (optional)
                  </label>
                  <Textarea
                    id="wa-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Hello! I am reaching out about your services."
                    maxLength={500}
                    className="rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                  />
                  <p className={hintCls}>
                    This text is pre-filled in the scanner&rsquo;s WhatsApp chat box. They still
                    press send themselves. {message.length}/500
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <Button
                    variant="outline"
                    asChild={valid}
                    disabled={!valid}
                    className="h-11 w-full justify-center gap-1.5 rounded-xl border-[#C9BFFB] bg-white px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {valid ? (
                      <a href={waUrl} target="_blank" rel="noopener noreferrer">
                        Open WhatsApp test link
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span>
                        Open WhatsApp test link
                        <ExternalLink className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleCopyLink}
                    disabled={!valid}
                    className="h-11 w-full justify-center gap-1.5 rounded-xl px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedLink ? "Copied wa.me link" : "Copy wa.me link"}
                  </Button>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="whatsapp-qr-generator"
                  payload={waUrl}
                  valid={valid}
                  invalidMessage="Enter a valid WhatsApp number and your QR will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={`whatsapp-qr-${countryCode.replace(/[^0-9]/g, "")}-${cleanPhone || "chat"}`}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Customer support",
                  body: "Put a WhatsApp QR on packaging inserts or receipts so buyers can start a support chat in one tap.",
                },
                {
                  title: "Leads and bookings",
                  body: "Pre-fill an inquiry message on slides, booth banners, and shop windows to start the conversation for them.",
                },
                {
                  title: "No contact saving",
                  body: "The wa.me link opens a chat directly, so people do not have to save your number to their contacts first.",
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
              <h2 className="mb-4 text-xl font-black text-[#17142B]">WhatsApp QR code questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does the scanner have to save my number first?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. The QR uses WhatsApp&rsquo;s wa.me link format, which opens a chat window
                    without saving a contact.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does this support WhatsApp Business?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Yes. wa.me links work with both standard WhatsApp and WhatsApp Business numbers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change the message after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The number and message are encoded directly in the static QR, so print a new
                    code if either changes. Free downloads carry a small &ldquo;Made with
                    QRslice&rdquo; caption; Pro removes it.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="whatsapp-qr-generator" />
            <RelatedTools currentToolId="whatsapp-qr-generator" />
            <QrSliceConversionCard toolContext="WhatsApp chat" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
