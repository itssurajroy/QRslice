import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MessageSquareText, Phone } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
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
  defaultDesign,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
  useQrPlan,
  type QrDesign,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/phone-qr-generator")({
  head: () => buildToolHead("phone-qr-generator"),
  component: PhoneQrGeneratorPage,
});

const COUNTRY_CODES = [
  { code: "+91", label: "India (+91)" },
  { code: "+1", label: "US / Canada (+1)" },
  { code: "+44", label: "United Kingdom (+44)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+49", label: "Germany (+49)" },
];

/**
 * Normalizes the phone field: strips formatting, a leading trunk 0, and the
 * country code if the user pasted the full international number. Same rules
 * as the WhatsApp QR tool so both behave identically.
 */
function normalizePhone(raw: string, countryCode: string): string {
  let digits = raw.replace(/[^0-9]/g, "");
  const code = countryCode.replace(/[^0-9]/g, "");
  if (digits.startsWith("00" + code)) digits = digits.slice(2 + code.length);
  else if (digits.length > 10 && digits.startsWith(code)) digits = digits.slice(code.length);
  if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
  return digits;
}

/**
 * Call mode encodes the RFC 3966 tel: URI. SMS mode encodes the widely
 * supported SMSTO:number:message format; the message is kept as plain text
 * because SMSTO payloads are not percent-encoded by scanners.
 */
function buildPhonePayload(
  mode: "call" | "sms",
  countryCode: string,
  nationalNumber: string,
  message: string,
): string {
  const international = `${countryCode}${nationalNumber}`;
  if (mode === "call") return `tel:${international}`;
  const text = message.trim();
  return text ? `SMSTO:${international}:${text}` : `SMSTO:${international}`;
}

function PhoneQrGeneratorPage() {
  useToolOpen("phone-qr-generator");
  const { isPro } = useQrPlan();
  const [mode, setMode] = useState<"call" | "sms">("call");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO CALL"));

  const cleanPhone = normalizePhone(phone, countryCode);
  const totalDigits = countryCode.replace(/[^0-9]/g, "").length + cleanPhone.length;
  const phoneError = !cleanPhone
    ? "Enter the phone number this QR should use."
    : cleanPhone.length < 7 || totalDigits > 15
      ? "Enter a valid phone number without the country code, for example 9876543210."
      : countryCode === "+91" && cleanPhone.length !== 10
        ? "Indian numbers are 10 digits after +91. Check the number and try again."
        : null;
  const messageError =
    mode === "sms" && message.length > 320
      ? "Keep the SMS text to 320 characters or fewer so the QR stays easy to scan."
      : null;
  const valid = !phoneError && !messageError;
  const payload = valid ? buildPhonePayload(mode, countryCode, cleanPhone, message) : "";

  useEffect(() => {
    if (valid) trackToolEvent("phone-qr-generator", "generate");
  }, [valid, payload]);

  const switchMode = (next: "call" | "sms") => {
    setMode(next);
    setDesign((d) => ({ ...d, frameLabel: next === "call" ? "SCAN TO CALL" : "SCAN TO TEXT US" }));
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="phone-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Phone & SMS QR Code Generator"
          subtitle="One scan starts a call, or opens a text message with your words already typed. No sign-up needed."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <span id="phone-mode-label" className={labelCls}>
                    What should scanning do?
                  </span>
                  <div
                    role="group"
                    aria-labelledby="phone-mode-label"
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    {(
                      [
                        { id: "call", name: "Call this number", Icon: Phone },
                        { id: "sms", name: "Send an SMS", Icon: MessageSquareText },
                      ] as const
                    ).map(({ id, name, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => switchMode(id)}
                        aria-pressed={mode === id}
                        className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          mode === id
                            ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
                            : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
                        }`}
                      >
                        <Icon className="h-4 w-4" /> {name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="phone-number" className={`${labelCls} mb-2`}>
                    Country code and phone number *
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="sr-only" htmlFor="phone-country">
                      Country code
                    </label>
                    <select
                      id="phone-country"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-12 shrink-0 rounded-xl border border-[#DDD6FE] bg-white px-4 text-sm font-bold text-[#17142B] outline-none focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15 sm:w-44"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="phone-number"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      aria-invalid={Boolean(phoneError && phone)}
                      aria-describedby={
                        phoneError && phone ? "phone-number-error" : "phone-number-hint"
                      }
                      className={`${pillInputCls} flex-1`}
                    />
                  </div>
                  {phoneError && phone ? (
                    <p id="phone-number-error" role="alert" className={errorCls}>
                      {phoneError}
                    </p>
                  ) : (
                    <p id="phone-number-hint" className={hintCls}>
                      Type the number without the country code. Pasting the full +91 number works
                      too — it is cleaned up automatically.
                    </p>
                  )}
                </div>

                {mode === "sms" ? (
                  <div>
                    <label htmlFor="sms-message" className={labelCls}>
                      Pre-filled SMS text (optional)
                    </label>
                    <Textarea
                      id="sms-message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Hi, I want to book a table for tonight."
                      rows={3}
                      aria-invalid={Boolean(messageError)}
                      aria-describedby={messageError ? "sms-message-error" : "sms-message-hint"}
                      className="mt-2 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                    />
                    {messageError ? (
                      <p id="sms-message-error" role="alert" className={errorCls}>
                        {messageError}
                      </p>
                    ) : (
                      <p id="sms-message-hint" className={hintCls}>
                        {message.length}/320 characters. The sender can edit the text before
                        sending, and their carrier&apos;s normal SMS charges apply.
                      </p>
                    )}
                  </div>
                ) : null}

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="phone-qr-generator"
                  payload={payload}
                  valid={valid}
                  invalidMessage="Enter a valid phone number and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-phone-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Shopfronts and menus",
                  body: "A scan-to-call code on your board or menu saves customers from typing your number by hand.",
                },
                {
                  title: "SMS for bookings",
                  body: "Pre-fill “I want to book…” so enquiries arrive in a format your team can act on quickly.",
                },
                {
                  title: "Works on any phone",
                  body: "tel: and SMSTO: are standard formats understood by built-in camera and dialer apps — no extra app needed.",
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
                    Does scanning call or text automatically?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. Scanning opens the dialer or messaging app with your number (and text)
                    filled in. The visitor still presses call or send themselves.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Which number format should I enter?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Pick the country code, then type the local number — for India, the 10-digit
                    mobile number. Spaces and a leading 0 are cleaned up for you.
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

            <ToolGuide toolId="phone-qr-generator" />
            <RelatedTools currentToolId="phone-qr-generator" />
            <QrSliceConversionCard toolContext="phone QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
