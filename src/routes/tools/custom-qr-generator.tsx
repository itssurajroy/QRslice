import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Copy,
  Check,
  Link2,
  Type,
  Mail,
  Phone,
  MessageSquare,
  MessageCircle,
  Wifi,
  Contact,
  IndianRupee,
  MapPin,
  CalendarDays,
  AtSign,
} from "lucide-react";
import { toast } from "sonner";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import {
  buildCalendarPayload,
  buildEmailPayload,
  buildGeoPayload,
  buildPhonePayload,
  buildSmsPayload,
  buildSocialPayload,
  buildUpiPayload,
  buildVCardPayload,
  buildWhatsAppPayload,
  buildWifiPayload,
  isValidHexColor,
  isValidQrTarget,
  SOCIAL_PRESETS,
  type QrErrorCorrectionLevel,
} from "@/lib/qr-engine";
import { isSafeUrl, isValidEmail, isValidUpiId, validateQrUrlInput } from "@/lib/validation";
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  cardCls,
  FieldError,
  InfoCard,
  inputCls,
  labelCls,
  PlanNote,
  ToolHero,
  toolFont,
  useToolPlan,
} from "@/components/tools/qr-tool-kit";
import {
  defaultDesign,
  effectiveDesign,
  normalizeDesign,
  QrDesignGallery,
  QrDesignPanel,
  type QrDesign,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/custom-qr-generator")({
  head: () => buildToolHead("custom-qr-generator"),
  component: CustomQrDesignerPage,
});

type QrType =
  | "url"
  | "text"
  | "email"
  | "phone"
  | "sms"
  | "whatsapp"
  | "wifi"
  | "vcard"
  | "upi"
  | "location"
  | "calendar"
  | "social";

const QR_TYPES: { id: QrType; label: string; icon: typeof Link2; hint: string }[] = [
  { id: "url", label: "Website URL", icon: Link2, hint: "Opens a web page" },
  { id: "text", label: "Plain text", icon: Type, hint: "Shows a message" },
  { id: "email", label: "Email", icon: Mail, hint: "Pre-filled email draft" },
  { id: "phone", label: "Phone call", icon: Phone, hint: "Tap to call" },
  { id: "sms", label: "SMS", icon: MessageSquare, hint: "Pre-filled text message" },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle, hint: "Chat with a number" },
  { id: "wifi", label: "WiFi", icon: Wifi, hint: "Join a network" },
  { id: "vcard", label: "Contact card", icon: Contact, hint: "Save a contact" },
  { id: "upi", label: "UPI payment", icon: IndianRupee, hint: "Pay by UPI" },
  { id: "location", label: "Location", icon: MapPin, hint: "Open in maps" },
  { id: "calendar", label: "Calendar event", icon: CalendarDays, hint: "Add an event" },
  { id: "social", label: "Social profile", icon: AtSign, hint: "Instagram, YouTube…" },
];

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  maxLength = 200,
  inputMode,
  autoComplete,
  invalid,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  maxLength?: number;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  invalid?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <Input
        id={id}
        type={type}
        value={value}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "custom-qr-error" : undefined}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputCls} mt-2`}
      />
    </div>
  );
}

const INITIAL_QR_FIELDS = {
  url: "https://qrslice.com",
  text: "",
  email: "",
  emailSubject: "",
  emailBody: "",
  phone: "",
  smsPhone: "",
  smsMessage: "",
  waCountry: "91",
  waPhone: "",
  waMessage: "",
  wifiSsid: "",
  wifiPassword: "",
  wifiSecurity: "WPA",
  wifiHidden: "no",
  firstName: "",
  lastName: "",
  org: "",
  jobTitle: "",
  vPhone: "",
  vEmail: "",
  vWebsite: "",
  vCity: "",
  vCountry: "",
  upiId: "",
  upiName: "",
  upiAmount: "",
  upiNote: "",
  lat: "",
  lng: "",
  placeLabel: "",
  mapsUrl: "",
  eventTitle: "",
  eventStart: "",
  eventEnd: "",
  eventLocation: "",
  eventDescription: "",
  socialPreset: "instagram",
  socialHandle: "",
};

type QrFields = typeof INITIAL_QR_FIELDS;

function CustomQrDesignerPage() {
  useToolOpen("custom-qr-generator");
  const { premium, signedIn, watermark } = useToolPlan();
  const [qrType, setQrType] = useState<QrType>("url");
  const [fields, setFields] = useState<QrFields>(INITIAL_QR_FIELDS);
  const set = (key: keyof QrFields) => (value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN ME"));
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>("M");
  const [exportSize, setExportSize] = useState<512 | 1024 | 2048>(512);
  const [payloadCopied, setPayloadCopied] = useState(false);

  const { payload, error } = useMemo((): { payload: string; error: string | null } => {
    const f = fields;
    const phoneOk = (v: string) => /^\+?[0-9]{7,15}$/.test(v.replace(/[\s()-]/g, ""));
    switch (qrType) {
      case "url": {
        const validation = validateQrUrlInput(f.url);
        if (!validation.ok) return { payload: "", error: validation.error };
        return { payload: validation.url, error: null };
      }
      case "text": {
        if (!f.text.trim()) return { payload: "", error: "Type the message this QR should show." };
        return { payload: f.text.trim(), error: null };
      }
      case "email": {
        if (!isValidEmail(f.email))
          return {
            payload: "",
            error: "Enter a valid email address, for example hello@yourbrand.com.",
          };
        return {
          payload: buildEmailPayload({
            email: f.email,
            subject: f.emailSubject,
            body: f.emailBody,
          }),
          error: null,
        };
      }
      case "phone": {
        if (!phoneOk(f.phone))
          return {
            payload: "",
            error: "Enter a phone number with country code, for example +91 98765 43210.",
          };
        return { payload: buildPhonePayload(f.phone), error: null };
      }
      case "sms": {
        if (!phoneOk(f.smsPhone))
          return {
            payload: "",
            error: "Enter the mobile number that should receive the SMS, with country code.",
          };
        return {
          payload: buildSmsPayload({ phone: f.smsPhone, message: f.smsMessage }),
          error: null,
        };
      }
      case "whatsapp": {
        const digits = f.waPhone.replace(/[^0-9]/g, "");
        if (!/^[0-9]{1,4}$/.test(f.waCountry.replace(/[^0-9]/g, "")) || digits.length < 7)
          return {
            payload: "",
            error: "Enter a country code and WhatsApp number, for example 91 and 9876543210.",
          };
        return {
          payload: buildWhatsAppPayload({
            countryCode: f.waCountry,
            phone: f.waPhone,
            message: f.waMessage,
          }),
          error: null,
        };
      }
      case "wifi": {
        if (!f.wifiSsid.trim())
          return {
            payload: "",
            error: "Enter the WiFi network name (SSID) exactly as it appears on devices.",
          };
        if (f.wifiSecurity !== "nopass" && f.wifiPassword.length > 0 && f.wifiPassword.length < 8)
          return {
            payload: "",
            error:
              "WiFi passwords are at least 8 characters. Check the password or choose “No password”.",
          };
        if (f.wifiSecurity !== "nopass" && !f.wifiPassword)
          return {
            payload: "",
            error: "Enter the WiFi password, or choose “No password” for an open network.",
          };
        return {
          payload: buildWifiPayload({
            ssid: f.wifiSsid.trim(),
            password: f.wifiPassword,
            security: f.wifiSecurity as "WPA" | "WEP" | "nopass",
            hidden: f.wifiHidden === "yes",
          }),
          error: null,
        };
      }
      case "vcard": {
        if (!f.firstName.trim())
          return { payload: "", error: "Enter at least a first name for the contact card." };
        if (f.vEmail && !isValidEmail(f.vEmail))
          return { payload: "", error: "The contact email does not look valid." };
        return {
          payload: buildVCardPayload({
            firstName: f.firstName.trim(),
            lastName: f.lastName.trim() || undefined,
            organization: f.org.trim() || undefined,
            title: f.jobTitle.trim() || undefined,
            phone: f.vPhone.trim() || undefined,
            email: f.vEmail.trim() || undefined,
            website: f.vWebsite.trim() || undefined,
            city: f.vCity.trim() || undefined,
            country: f.vCountry.trim() || undefined,
          }),
          error: null,
        };
      }
      case "upi": {
        if (!isValidUpiId(f.upiId))
          return { payload: "", error: "Enter a valid UPI ID, for example yourname@okhdfcbank." };
        if (!f.upiName.trim())
          return { payload: "", error: "Enter the payee name shown in the payment app." };
        const amount = f.upiAmount.trim();
        if (amount && !(Number(amount) > 0))
          return {
            payload: "",
            error: "Amount must be more than ₹0, or leave it blank so the payer enters it.",
          };
        return {
          payload: buildUpiPayload({
            upiId: f.upiId,
            name: f.upiName,
            amount: amount || undefined,
            note: f.upiNote,
          }),
          error: null,
        };
      }
      case "location": {
        if (f.mapsUrl.trim()) {
          const validation = validateQrUrlInput(f.mapsUrl);
          if (!validation.ok)
            return {
              payload: "",
              error: "That maps link does not look like a valid https address.",
            };
          return { payload: validation.url, error: null };
        }
        const lat = Number(f.lat);
        const lng = Number(f.lng);
        if (!f.lat.trim() || !f.lng.trim() || Number.isNaN(lat) || Number.isNaN(lng))
          return {
            payload: "",
            error: "Enter latitude and longitude, or paste a Google Maps link instead.",
          };
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180)
          return {
            payload: "",
            error: "Latitude must be between -90 and 90, longitude between -180 and 180.",
          };
        return {
          payload: buildGeoPayload({ latitude: lat, longitude: lng, label: f.placeLabel }),
          error: null,
        };
      }
      case "calendar": {
        if (!f.eventTitle.trim()) return { payload: "", error: "Give the event a title." };
        if (!f.eventStart || !f.eventEnd)
          return { payload: "", error: "Pick the event start and end date and time." };
        if (new Date(f.eventEnd) <= new Date(f.eventStart))
          return { payload: "", error: "The event must end after it starts." };
        const built = buildCalendarPayload({
          title: f.eventTitle,
          start: f.eventStart,
          end: f.eventEnd,
          location: f.eventLocation,
          description: f.eventDescription,
        });
        return built
          ? { payload: built, error: null }
          : { payload: "", error: "Those dates could not be read. Pick them again." };
      }
      case "social": {
        if (!f.socialHandle.trim())
          return { payload: "", error: "Enter the profile handle, for example yourname." };
        const built = buildSocialPayload(f.socialPreset, f.socialHandle);
        if (!isSafeUrl(built))
          return { payload: "", error: "That handle does not form a valid profile link." };
        return { payload: built, error: null };
      }
      default:
        return { payload: "", error: "Choose a QR type to continue." };
    }
  }, [qrType, fields]);

  const capacity: { ok: boolean; message?: string } = payload
    ? isValidQrTarget(payload)
    : { ok: true };
  // Default-deny: Free exports a free preset exactly as designed.
  const eff = normalizeDesign(effectiveDesign(design, premium));
  const hexError =
    premium &&
    (!isValidHexColor(eff.darkColor) ||
      (eff.lightColor !== "#00000000" && !isValidHexColor(eff.lightColor)))
      ? "Enter valid hex colours, for example #4328D9 on #FFFFFF."
      : null;
  const disabledReason = error ?? hexError ?? (capacity.ok ? null : capacity.message);
  const effectiveExportSize = premium ? exportSize : 512;

  const copyPayload = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setPayloadCopied(true);
      trackToolEvent("custom-qr-generator", "copy");
      toast.success("QR content copied. Paste it anywhere to check the exact payload.");
      setTimeout(() => setPayloadCopied(false), 2000);
    } catch {
      toast.error("Copy failed in this browser. Select the payload text and copy it manually.");
    }
  };

  const designControls = (
    <div className="space-y-6">
      <QrDesignPanel isPro={premium} design={design} onChange={setDesign} />
      <div>
        <span id="custom-size-label" className={labelCls}>
          Download size
        </span>
        <div role="group" aria-labelledby="custom-size-label" className="mt-3 flex flex-wrap gap-2">
          {([512, 1024, 2048] as const).map((size) => {
            const locked = size > 512 && !premium;
            return (
              <button
                key={size}
                type="button"
                disabled={locked}
                aria-pressed={effectiveExportSize === size}
                title={locked ? "High-resolution export is included with Pro" : undefined}
                onClick={() => setExportSize(size)}
                className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-extrabold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                  effectiveExportSize === size
                    ? "bg-[#5738F5] text-white shadow-sm"
                    : "bg-[#EEEAFE] text-[#4328D9] hover:bg-[#DDD6FE]"
                } ${locked ? "cursor-not-allowed opacity-60" : ""}`}
              >
                {size}px{locked ? " · Pro" : ""}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs font-medium text-[#4B4566]">
          PNG and PDF use this size. SVG is vector and scales to any print size.
        </p>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen bg-[#F4F1FF] text-[#17142B] antialiased ${toolFont}`}>
      <ToolJsonLd toolId="custom-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Custom QR Code Designer"
          subtitle="Every practical QR type in one place — links, WiFi, UPI, contacts and events — with beautiful design presets, live preview and PNG, SVG and PDF downloads."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className={`space-y-8 lg:col-span-7 ${cardCls}`}>
                <div>
                  <span id="custom-type-label" className={labelCls}>
                    1. What should the QR do?
                  </span>
                  <div
                    role="group"
                    aria-labelledby="custom-type-label"
                    className="mt-3 grid auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-3"
                  >
                    {QR_TYPES.map((t) => {
                      const Icon = t.icon;
                      const active = qrType === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setQrType(t.id)}
                          className={`h-full rounded-2xl border-2 p-3.5 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                            active
                              ? "border-[#5738F5] bg-[#EEEAFE] shadow-sm"
                              : "border-[#E4DEFF] bg-white hover:border-[#DDD6FE]"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${active ? "text-[#4328D9]" : "text-[#6B6584]"}`}
                          />
                          <span className="mt-2 block text-sm font-extrabold text-[#17142B]">
                            {t.label}
                          </span>
                          <span className="block text-[11px] font-medium text-[#4B4566]">
                            {t.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 border-t border-[#EEEAFE] pt-6">
                  <span className={labelCls}>2. Fill in the details</span>

                  {qrType === "url" && (
                    <Field
                      id="f-url"
                      label="Website address *"
                      value={fields.url}
                      onChange={set("url")}
                      placeholder="https://yourbrand.com"
                    />
                  )}
                  {qrType === "text" && (
                    <div>
                      <label htmlFor="f-text" className={labelCls}>
                        Message *
                      </label>
                      <textarea
                        id="f-text"
                        value={fields.text}
                        maxLength={1000}
                        onChange={(e) => set("text")(e.target.value)}
                        placeholder="Type the text scanners will see…"
                        rows={4}
                        className="mt-2 w-full rounded-2xl border border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-sm placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/20"
                      />
                    </div>
                  )}
                  {qrType === "email" && (
                    <>
                      <Field
                        id="f-email"
                        label="Email address *"
                        type="email"
                        value={fields.email}
                        onChange={set("email")}
                        placeholder="hello@yourbrand.com"
                      />
                      <Field
                        id="f-email-subject"
                        label="Subject (optional)"
                        value={fields.emailSubject}
                        onChange={set("emailSubject")}
                        placeholder="Order enquiry"
                      />
                      <Field
                        id="f-email-body"
                        label="Message (optional)"
                        value={fields.emailBody}
                        onChange={set("emailBody")}
                        placeholder="Hi, I would like to know more about…"
                      />
                    </>
                  )}
                  {qrType === "phone" && (
                    <Field
                      id="f-phone"
                      label="Phone number with country code *"
                      type="tel"
                      value={fields.phone}
                      onChange={set("phone")}
                      placeholder="+91 98765 43210"
                    />
                  )}
                  {qrType === "sms" && (
                    <>
                      <Field
                        id="f-sms-phone"
                        label="Mobile number with country code *"
                        type="tel"
                        value={fields.smsPhone}
                        onChange={set("smsPhone")}
                        placeholder="+91 98765 43210"
                      />
                      <Field
                        id="f-sms-msg"
                        label="Pre-filled message (optional)"
                        value={fields.smsMessage}
                        onChange={set("smsMessage")}
                        placeholder="Please send me the price list"
                      />
                    </>
                  )}
                  {qrType === "whatsapp" && (
                    <>
                      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-end gap-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                        <Field
                          id="f-wa-cc"
                          label="Country code *"
                          value={fields.waCountry}
                          onChange={set("waCountry")}
                          placeholder="91"
                        />
                        <Field
                          id="f-wa-phone"
                          label="WhatsApp number *"
                          type="tel"
                          value={fields.waPhone}
                          onChange={set("waPhone")}
                          placeholder="9876543210"
                        />
                      </div>
                      <Field
                        id="f-wa-msg"
                        label="Pre-filled message (optional)"
                        value={fields.waMessage}
                        onChange={set("waMessage")}
                        placeholder="Hi! I saw your QR code."
                      />
                    </>
                  )}
                  {qrType === "wifi" && (
                    <>
                      <Field
                        id="f-wifi-ssid"
                        label="Network name (SSID) *"
                        value={fields.wifiSsid}
                        onChange={set("wifiSsid")}
                        placeholder="HomeWiFi"
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="f-wifi-sec" className={labelCls}>
                            Security
                          </label>
                          <select
                            id="f-wifi-sec"
                            value={fields.wifiSecurity}
                            onChange={(e) => set("wifiSecurity")(e.target.value)}
                            className={`${inputCls} mt-2 w-full appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%234328D9%22%20stroke-width=%222.5%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[position:right_1.25rem_center] bg-no-repeat pr-12`}
                          >
                            <option value="WPA">WPA / WPA2 / WPA3</option>
                            <option value="WEP">WEP (older routers)</option>
                            <option value="nopass">No password (open)</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="f-wifi-hidden" className={labelCls}>
                            Hidden network?
                          </label>
                          <select
                            id="f-wifi-hidden"
                            value={fields.wifiHidden}
                            onChange={(e) => set("wifiHidden")(e.target.value)}
                            className={`${inputCls} mt-2 w-full appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%234328D9%22%20stroke-width=%222.5%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[position:right_1.25rem_center] bg-no-repeat pr-12`}
                          >
                            <option value="no">No</option>
                            <option value="yes">Yes, SSID is hidden</option>
                          </select>
                        </div>
                      </div>
                      {fields.wifiSecurity !== "nopass" && (
                        <Field
                          id="f-wifi-pass"
                          label="WiFi password *"
                          type="password"
                          autoComplete="off"
                          value={fields.wifiPassword}
                          onChange={set("wifiPassword")}
                          placeholder="Network password"
                        />
                      )}
                      <p className="text-xs font-medium text-[#4B4566]">
                        Anyone who scans this code can read the password from the payload, so only
                        share it where you would share the password itself.
                      </p>
                    </>
                  )}
                  {qrType === "vcard" && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          id="f-first"
                          label="First name *"
                          value={fields.firstName}
                          onChange={set("firstName")}
                          placeholder="Asha"
                        />
                        <Field
                          id="f-last"
                          label="Last name"
                          value={fields.lastName}
                          onChange={set("lastName")}
                          placeholder="Sharma"
                        />
                        <Field
                          id="f-org"
                          label="Company"
                          value={fields.org}
                          onChange={set("org")}
                          placeholder="Your Brand"
                        />
                        <Field
                          id="f-title"
                          label="Job title"
                          value={fields.jobTitle}
                          onChange={set("jobTitle")}
                          placeholder="Founder"
                        />
                        <Field
                          id="f-vphone"
                          label="Phone"
                          type="tel"
                          value={fields.vPhone}
                          onChange={set("vPhone")}
                          placeholder="+91 98765 43210"
                        />
                        <Field
                          id="f-vemail"
                          label="Email"
                          type="email"
                          value={fields.vEmail}
                          onChange={set("vEmail")}
                          placeholder="asha@yourbrand.com"
                        />
                        <Field
                          id="f-vweb"
                          label="Website"
                          value={fields.vWebsite}
                          onChange={set("vWebsite")}
                          placeholder="yourbrand.com"
                        />
                        <Field
                          id="f-vcity"
                          label="City"
                          value={fields.vCity}
                          onChange={set("vCity")}
                          placeholder="Delhi"
                        />
                      </div>
                      <Field
                        id="f-vcountry"
                        label="Country"
                        value={fields.vCountry}
                        onChange={set("vCountry")}
                        placeholder="India"
                      />
                    </>
                  )}
                  {qrType === "upi" && (
                    <>
                      <Field
                        id="f-upi-id"
                        label="UPI ID *"
                        value={fields.upiId}
                        onChange={set("upiId")}
                        placeholder="yourname@okhdfcbank"
                      />
                      <Field
                        id="f-upi-name"
                        label="Payee name *"
                        value={fields.upiName}
                        onChange={set("upiName")}
                        placeholder="Your Brand"
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          id="f-upi-amount"
                          label="Amount in ₹ (optional)"
                          type="number"
                          value={fields.upiAmount}
                          onChange={set("upiAmount")}
                          placeholder="Leave blank for open amount"
                        />
                        <Field
                          id="f-upi-note"
                          label="Note (optional)"
                          value={fields.upiNote}
                          onChange={set("upiNote")}
                          placeholder="Payment for order"
                        />
                      </div>
                      <p className="text-xs font-medium text-[#4B4566]">
                        Double-check the UPI ID with a small test payment before printing. A printed
                        QR cannot be edited later.
                      </p>
                    </>
                  )}
                  {qrType === "location" && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          id="f-lat"
                          label="Latitude"
                          value={fields.lat}
                          onChange={set("lat")}
                          placeholder="28.6139"
                        />
                        <Field
                          id="f-lng"
                          label="Longitude"
                          value={fields.lng}
                          onChange={set("lng")}
                          placeholder="77.2090"
                        />
                      </div>
                      <Field
                        id="f-place"
                        label="Place name (optional)"
                        value={fields.placeLabel}
                        onChange={set("placeLabel")}
                        placeholder="Connaught Place, Delhi"
                      />
                      <Field
                        id="f-maps"
                        label="…or paste a Google Maps link"
                        value={fields.mapsUrl}
                        onChange={set("mapsUrl")}
                        placeholder="https://maps.app.goo.gl/…"
                      />
                    </>
                  )}
                  {qrType === "calendar" && (
                    <>
                      <Field
                        id="f-event-title"
                        label="Event title *"
                        value={fields.eventTitle}
                        onChange={set("eventTitle")}
                        placeholder="Store launch"
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          id="f-event-start"
                          label="Starts *"
                          type="datetime-local"
                          value={fields.eventStart}
                          onChange={set("eventStart")}
                        />
                        <Field
                          id="f-event-end"
                          label="Ends *"
                          type="datetime-local"
                          value={fields.eventEnd}
                          onChange={set("eventEnd")}
                        />
                      </div>
                      <Field
                        id="f-event-loc"
                        label="Location (optional)"
                        value={fields.eventLocation}
                        onChange={set("eventLocation")}
                        placeholder="Venue, city"
                      />
                      <Field
                        id="f-event-desc"
                        label="Description (optional)"
                        value={fields.eventDescription}
                        onChange={set("eventDescription")}
                        placeholder="What should guests know?"
                      />
                      <p className="text-xs font-medium text-[#4B4566]">
                        Times are stored in UTC, so the event appears at the correct local time on
                        every phone.
                      </p>
                    </>
                  )}
                  {qrType === "social" && (
                    <>
                      <div>
                        <label htmlFor="f-social-preset" className={labelCls}>
                          Platform
                        </label>
                        <select
                          id="f-social-preset"
                          value={fields.socialPreset}
                          onChange={(e) => set("socialPreset")(e.target.value)}
                          className={`${inputCls} mt-2 w-full appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%234328D9%22%20stroke-width=%222.5%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[position:right_1.25rem_center] bg-no-repeat pr-12`}
                        >
                          {SOCIAL_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <Field
                        id="f-social-handle"
                        label="Handle or full profile URL *"
                        value={fields.socialHandle}
                        onChange={set("socialHandle")}
                        placeholder="yourname"
                      />
                    </>
                  )}

                  {error && (
                    <div id="custom-qr-error">
                      <FieldError>{error}</FieldError>
                    </div>
                  )}

                  {payload && (
                    <div className="rounded-2xl bg-[#EEEAFE]/50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-black uppercase tracking-widest text-[#4328D9]">
                          Exact QR content
                        </span>
                        <button
                          type="button"
                          onClick={copyPayload}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#4328D9] shadow-sm outline-none transition hover:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                        >
                          {payloadCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {payloadCopied ? "Copied" : "Copy payload"}
                        </button>
                      </div>
                      <p className="mt-2 max-h-28 overflow-y-auto break-all font-mono text-xs leading-relaxed text-[#4B4566]">
                        {payload}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-6 border-t border-[#EEEAFE] pt-6">
                  <span className={labelCls}>3. Design it</span>
                  <PlanNote premium={premium} signedIn={signedIn} />
                  {designControls}

                  <div>
                    <span id="custom-ec-label" className={labelCls}>
                      Error correction
                    </span>
                    <p className="mt-1 text-xs font-medium text-[#4B4566]">
                      Higher levels survive more damage and logos, but make the pattern denser.
                      {eff.logoUrl ? " A logo is applied, so High is used automatically." : ""}
                    </p>
                    <div
                      role="group"
                      aria-labelledby="custom-ec-label"
                      className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                    >
                      {(
                        [
                          ["L", "Low", "7% recovery"],
                          ["M", "Medium", "15% recovery"],
                          ["Q", "Quartile", "25% recovery"],
                          ["H", "High", "30% · logo-safe"],
                        ] as [QrErrorCorrectionLevel, string, string][]
                      ).map(([id, name, pct]) => (
                        <button
                          key={id}
                          type="button"
                          disabled={Boolean(eff.logoUrl)}
                          aria-pressed={(eff.logoUrl ? "H" : ecLevel) === id}
                          title={
                            eff.logoUrl
                              ? "High is used automatically with a centre logo"
                              : undefined
                          }
                          onClick={() => setEcLevel(id)}
                          className={`min-h-11 rounded-2xl border-2 p-3 text-center outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                            (eff.logoUrl ? "H" : ecLevel) === id
                              ? "border-[#5738F5] bg-[#EEEAFE] text-[#4328D9]"
                              : "border-[#E4DEFF] bg-white text-[#4B4566] hover:border-[#DDD6FE]"
                          }`}
                        >
                          <span className="block text-sm font-extrabold">{name}</span>
                          <span className="block text-[11px] font-medium">{pct}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <SharedQrPreview
                  toolSlug="custom-qr-generator"
                  payload={payload}
                  darkColor={eff.darkColor}
                  lightColor={eff.lightColor}
                  gradientTo={eff.gradientTo}
                  moduleStyle={eff.moduleStyle}
                  eyeStyle={eff.eyeStyle}
                  backgroundShape={eff.backgroundShape}
                  shapeTint={eff.shapeTint}
                  margin={eff.margin}
                  errorCorrectionLevel={ecLevel}
                  customLogoUrl={eff.logoUrl}
                  frameLabel={eff.frameStyle === "none" ? undefined : eff.frameLabel}
                  frameStyle={eff.frameStyle}
                  watermark={watermark}
                  exportWidth={effectiveExportSize}
                  disabledReason={disabledReason}
                  emptyHint="Fill in the details and your QR code will appear here."
                  fileNamePrefix={`qrslice-${qrType}-qr`}
                />
                <p className="mt-4 text-center text-xs font-medium text-[#4B4566]">
                  Just need a quick link QR?{" "}
                  <Link
                    to="/tools/qr-generator"
                    className="rounded-sm font-extrabold text-[#4328D9] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                  >
                    Use the simple QR generator
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className={`mt-12 ${cardCls}`}>
              <h2 className="text-xl font-black tracking-tight text-[#17142B]">Design examples</h2>
              <p className="mb-5 mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                Every preset below is rendered live by this designer. Four are Free; the rest come
                with Pro.
              </p>
              <QrDesignGallery />
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-2">
              <InfoCard title="Dynamic QR with scan tracking">
                Codes made here are static. Editable destinations and scan counts already exist in
                the dashboard QR studio on Business: create the dynamic QR there, pick the same
                design presets, and change the destination later without reprinting.
              </InfoCard>
              <InfoCard title="AI QR art">
                Not available yet, and we will not fake it with filters. If AI-generated QR art
                ships, it will only launch with a decode test on every result, because a beautiful
                code that does not scan is worth nothing.
              </InfoCard>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              <InfoCard title="Every type, correct format">
                WiFi uses the standard WIFI:T:…;S:…;P:…;; format with escaping, UPI uses upi://pay
                with pa/pn/am/tn/cu=INR, contact cards are vCard 3.0 and events are iCalendar VEVENT
                — so phones understand them without extra apps.
              </InfoCard>
              <InfoCard title="Scannability guardrails">
                Contrast is measured before download, very light colour pairs are blocked, the white
                quiet zone is always kept, and a centre logo forces High error correction.
              </InfoCard>
              <InfoCard title="Free vs Pro, plainly">
                Free gives four finished design presets at 512px with a small “Made with QRslice”
                caption below the code. Pro unlocks every preset, custom colours, gradient, shapes,
                logo, transparent background, high-resolution export and no caption.
              </InfoCard>
            </div>

            <div className={`mt-12 ${cardCls}`}>
              <h2 className="mb-4 text-xl font-black tracking-tight text-[#17142B]">
                QR designer questions
              </h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Will a centre logo stop the QR from scanning?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    A logo covers part of the pattern, so the designer switches to High (30%) error
                    correction and keeps the logo small with a white halo. That works well in
                    practice, but always test-scan the final size before a print run.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I use pastel or light colours?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Only with enough contrast against the background. The preview shows the measured
                    contrast ratio, warns when it is low, and pauses downloads when it is too low to
                    scan reliably.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Is the QR static or dynamic?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    Codes made here are static: the content is baked into the pattern, so check it
                    before printing. If you need a destination you can change later, point the QR at
                    your QRslice page and update the page instead.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What does the free watermark look like?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-[#4B4566]">
                    A small “Made with QRslice” caption strip below the QR, outside the code and its
                    quiet zone, so scanning is unaffected. The preview shows it exactly as it will
                    download. Pro and Business downloads have no caption.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="custom-qr-generator" />
            <RelatedTools currentToolId="custom-qr-generator" />
            <QrSliceConversionCard toolContext="custom brand QR" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
