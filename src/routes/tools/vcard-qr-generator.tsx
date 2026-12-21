import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Contact, Download } from "lucide-react";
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
import { buildVCardPayload, downloadFile } from "@/lib/qr-engine";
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
import { isValidEmail, safeUrl } from "@/lib/validation";

export const Route = createFileRoute("/tools/vcard-qr-generator")({
  head: () => buildToolHead("vcard-qr-generator"),
  component: VCardQrGeneratorPage,
});

/**
 * The shared vCard builder does not escape field separators, so strip the
 * characters that would corrupt the vCard structure before handing values
 * to it (newlines, semicolons, and backslashes).
 */
function cleanField(value: string): string {
  return value
    .replace(/[\\;\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function VCardQrGeneratorPage() {
  useToolOpen("vcard-qr-generator");
  const { isPro } = useQrPlan();
  const [firstName, setFirstName] = useState("Demo");
  const [lastName, setLastName] = useState("Creator");
  const [org, setOrg] = useState("Creator Studio");
  const [title, setTitle] = useState("Founder & Creative Director");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("demo@example.com");
  const [website, setWebsite] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [country, setCountry] = useState("India");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO SAVE CONTACT"));

  const nameError = firstName.trim() ? null : "Enter at least a first name for the contact card.";
  const emailError =
    email.trim() && !isValidEmail(email) ? "Enter a valid email address, or leave it blank." : null;
  const phoneDigits = phone.replace(/[^0-9]/g, "");
  const phoneError =
    phone.trim() && phoneDigits.length < 7
      ? "Enter a valid phone number, or leave it blank."
      : null;
  const websiteTrimmed = website.trim();
  const websiteCandidate = websiteTrimmed
    ? websiteTrimmed.startsWith("http://") || websiteTrimmed.startsWith("https://")
      ? websiteTrimmed
      : `https://${websiteTrimmed}`
    : "";
  const websiteError =
    websiteTrimmed && !safeUrl(websiteCandidate)
      ? "Enter a valid public website URL, or leave it blank."
      : null;
  const valid = !nameError && !emailError && !phoneError && !websiteError;

  const vCardString = valid
    ? buildVCardPayload({
        firstName: cleanField(firstName),
        lastName: cleanField(lastName),
        organization: cleanField(org),
        title: cleanField(title),
        phone: phone.trim(),
        email: email.trim(),
        website: websiteCandidate,
        street: cleanField(street),
        city: cleanField(city),
        country: cleanField(country),
      })
    : "";

  const handleDownloadVcf = () => {
    if (!valid) return;
    const base =
      `${cleanField(firstName)}-${cleanField(lastName)}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "contact";
    downloadFile(`${base}-contact.vcf`, vCardString, "text/vcard");
    trackToolEvent("vcard-qr-generator", "download");
    toast.success("Contact file (.vcf) downloaded.");
  };

  const fields: {
    id: string;
    label: string;
    value: string;
    set: (v: string) => void;
    placeholder: string;
    type?: string;
    autoComplete?: string;
    error?: string | null;
  }[] = [
    {
      id: "fn",
      label: "First name *",
      value: firstName,
      set: setFirstName,
      placeholder: "Rohan",
      autoComplete: "given-name",
      error: nameError,
    },
    {
      id: "ln",
      label: "Last name",
      value: lastName,
      set: setLastName,
      placeholder: "Kapoor",
      autoComplete: "family-name",
    },
    {
      id: "org",
      label: "Company / organization",
      value: org,
      set: setOrg,
      placeholder: "e.g. Media Agency",
      autoComplete: "organization",
    },
    {
      id: "title",
      label: "Job title",
      value: title,
      set: setTitle,
      placeholder: "e.g. Filmmaker",
      autoComplete: "organization-title",
    },
    {
      id: "phone",
      label: "Phone number",
      value: phone,
      set: setPhone,
      placeholder: "+91 98765 43210",
      type: "tel",
      autoComplete: "tel",
      error: phoneError,
    },
    {
      id: "email",
      label: "Email address",
      value: email,
      set: setEmail,
      placeholder: "rohan@example.com",
      type: "email",
      autoComplete: "email",
      error: emailError,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="vcard-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="vCard QR Code Generator"
          subtitle="Create a digital business card QR. When people scan it, they can save your contact details to their phone."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-5 lg:col-span-7 ${toolCardCls}`}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.id}>
                      <label htmlFor={f.id} className={`${labelCls} mb-2`}>
                        {f.label}
                      </label>
                      <Input
                        id={f.id}
                        type={f.type ?? "text"}
                        autoComplete={f.autoComplete}
                        value={f.value}
                        onChange={(e) => f.set(e.target.value)}
                        placeholder={f.placeholder}
                        aria-invalid={Boolean(f.error)}
                        aria-describedby={f.error ? `${f.id}-error` : undefined}
                        maxLength={80}
                        className={pillInputCls}
                      />
                      {f.error && (
                        <p id={`${f.id}-error`} role="alert" className={errorCls}>
                          {f.error}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label htmlFor="web" className={`${labelCls} mb-2`}>
                    Website / profile link
                  </label>
                  <Input
                    id="web"
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://qrslice.com/yourname"
                    aria-invalid={Boolean(websiteError)}
                    aria-describedby={websiteError ? "web-error" : undefined}
                    maxLength={200}
                    className={pillInputCls}
                  />
                  {websiteError && (
                    <p id="web-error" role="alert" className={errorCls}>
                      {websiteError}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="street" className={`${labelCls} mb-2`}>
                      Street (optional)
                    </label>
                    <Input
                      id="street"
                      maxLength={80}
                      autoComplete="street-address"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Street address"
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="city" className={`${labelCls} mb-2`}>
                      City
                    </label>
                    <Input
                      id="city"
                      maxLength={80}
                      autoComplete="address-level2"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="country" className={`${labelCls} mb-2`}>
                      Country
                    </label>
                    <Input
                      id="country"
                      maxLength={80}
                      autoComplete="country-name"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="India"
                      className={pillInputCls}
                    />
                  </div>
                </div>

                <p className={hintCls}>
                  More filled fields make a denser QR. For small print sizes, keep only the details
                  people really need.
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#6B6584]">
                    Need a standard Apple/Android contact file?
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDownloadVcf}
                    disabled={!valid}
                    className="h-11 gap-1.5 rounded-xl border-[#C9BFFB] bg-white px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .vcf card
                  </Button>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="vcard-qr-generator"
                  payload={vCardString}
                  valid={valid}
                  invalidMessage="Fix the highlighted fields and your contact QR will appear here."
                  design={design}
                  isPro={isPro}
                  errorCorrectionLevel="M"
                  fileNamePrefix={`vcard-qr-${
                    cleanField(firstName)
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-") || "contact"
                  }`}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Paperless networking",
                  body: "Clients scan your badge, card, or phone screen to save your details instead of taking a paper card.",
                },
                {
                  title: "Fewer typing errors",
                  body: "Phone, email, and website import directly into contacts, so nobody mistypes a digit.",
                },
                {
                  title: "Standard vCard 3.0",
                  body: "The payload uses the widely supported vCard 3.0 format that phone camera apps recognize.",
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
              <h2 className="mb-4 text-xl font-black text-[#17142B]">vCard QR code questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What happens when someone scans a vCard QR?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The camera app detects the contact card and offers to add it to contacts with
                    the name, phone, email, and website pre-filled.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Why is a vCard QR denser than a URL QR?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    It stores several lines of contact details inside the code itself. More data
                    means more modules, so print it larger than a simple link QR.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    vCard QR vs a QRslice page: what is the difference?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    A vCard QR saves contact details to an address book and cannot be edited after
                    printing. A QRslice page is a link you can update anytime. Free QR downloads
                    carry a small &ldquo;Made with QRslice&rdquo; caption; Pro removes it.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="vcard-qr-generator" />
            <RelatedTools currentToolId="vcard-qr-generator" />
            <QrSliceConversionCard toolContext="business card" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
