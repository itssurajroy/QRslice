import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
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
import { isValidEmail } from "@/lib/validation";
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

export const Route = createFileRoute("/tools/email-qr-generator")({
  head: () => buildToolHead("email-qr-generator"),
  component: EmailQrGeneratorPage,
});

/**
 * Builds a standard mailto: payload. Subject and body are percent-encoded
 * with encodeURIComponent so spaces, line breaks and symbols survive the
 * scan. Empty optional fields are left out entirely.
 */
function buildMailtoPayload(email: string, subject: string, body: string): string {
  const params: string[] = [];
  if (subject.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body.trim()) params.push(`body=${encodeURIComponent(body.trim())}`);
  // Encode the address itself (keeping @ readable) so a crafted value
  // cannot smuggle extra mailto headers such as ?subject= or &cc=.
  const address = encodeURIComponent(email.trim()).replace(/%40/g, "@");
  return `mailto:${address}${params.length ? `?${params.join("&")}` : ""}`;
}

function EmailQrGeneratorPage() {
  useToolOpen("email-qr-generator");
  const { isPro } = useQrPlan();
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO EMAIL US"));

  const emailError = !email.trim()
    ? "Enter the email address this QR should open."
    : !isValidEmail(email)
      ? "Enter a valid email address, for example hello@yourbrand.com."
      : null;
  const subjectError = subject.length > 150 ? "Keep the subject to 150 characters or fewer." : null;
  const bodyError =
    body.length > 1000
      ? "Keep the message to 1,000 characters or fewer so the QR stays easy to scan."
      : null;
  const valid = !emailError && !subjectError && !bodyError;
  const payload = valid ? buildMailtoPayload(email, subject, body) : "";

  useEffect(() => {
    if (valid) trackToolEvent("email-qr-generator", "generate");
  }, [valid, payload]);

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="email-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="Email QR Code Generator"
          subtitle="One scan opens a new email to you, with the subject and message already filled in. No sign-up needed."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="email-address" className={labelCls}>
                    Email address *
                  </label>
                  <div className="relative mt-2">
                    <Mail className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="email-address"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hello@yourbrand.com"
                      aria-invalid={Boolean(emailError && email)}
                      aria-describedby={
                        emailError && email ? "email-address-error" : "email-address-hint"
                      }
                      className={`${pillInputCls} pl-12`}
                    />
                  </div>
                  {emailError && email ? (
                    <p id="email-address-error" role="alert" className={errorCls}>
                      {emailError}
                    </p>
                  ) : (
                    <p id="email-address-hint" className={hintCls}>
                      Scanning opens the visitor&apos;s mail app addressed to this inbox.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="email-subject" className={labelCls}>
                    Subject (optional)
                  </label>
                  <Input
                    id="email-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enquiry from your poster"
                    aria-invalid={Boolean(subjectError)}
                    aria-describedby={subjectError ? "email-subject-error" : undefined}
                    className={`${pillInputCls} mt-2`}
                  />
                  {subjectError ? (
                    <p id="email-subject-error" role="alert" className={errorCls}>
                      {subjectError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="email-body" className={labelCls}>
                    Pre-filled message (optional)
                  </label>
                  <Textarea
                    id="email-body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={"Hi, I saw your QR code and I would like to know more about…"}
                    rows={4}
                    aria-invalid={Boolean(bodyError)}
                    aria-describedby={bodyError ? "email-body-error" : "email-body-hint"}
                    className="mt-2 rounded-2xl border-[#DDD6FE] bg-white px-5 py-4 text-sm font-medium text-[#17142B] shadow-none placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
                  />
                  {bodyError ? (
                    <p id="email-body-error" role="alert" className={errorCls}>
                      {bodyError}
                    </p>
                  ) : (
                    <p id="email-body-hint" className={hintCls}>
                      {body.length}/1,000 characters. Shorter messages make a simpler,
                      faster-scanning code. The sender can still edit everything before sending.
                    </p>
                  )}
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="email-qr-generator"
                  payload={payload}
                  valid={valid}
                  invalidMessage="Enter a valid email address and your QR code will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix="qrslice-email-qr"
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Posters and packaging",
                  body: "Put a support or feedback inbox on print. A scan starts the email — no typing a long address from a poster.",
                },
                {
                  title: "Business cards",
                  body: "Add an email QR next to your name so contacts reach you in one tap, with the subject already set.",
                },
                {
                  title: "Static and private",
                  body: "The mailto link is encoded directly in the code. Nothing is uploaded, and the code never expires.",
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
                    What happens when someone scans this code?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Their mail app opens a new message addressed to you, with your subject and
                    pre-filled text. They review it and press send themselves — nothing is sent
                    automatically.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Can I change the email address after printing?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. This is a static code, so the address is fixed in the printed matrix. For a
                    destination you can update later, encode your QRslice page link instead.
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

            <ToolGuide toolId="email-qr-generator" />
            <RelatedTools currentToolId="email-qr-generator" />
            <QrSliceConversionCard toolContext="email QR code" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
