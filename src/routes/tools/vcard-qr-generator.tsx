import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Contact,
  Sparkles,
  Download,
  Copy,
  Check,
  Building,
  Mail,
  Phone,
  Globe,
  MapPin,
} from "lucide-react";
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
import { SharedQrPreview, QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildVCardPayload, downloadFile } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { isValidEmail } from "@/lib/validation";

export const Route = createFileRoute("/tools/vcard-qr-generator")({
  head: () => buildToolHead("vcard-qr-generator"),
  component: VCardQrGeneratorPage,
});

function VCardQrGeneratorPage() {
  const [firstName, setFirstName] = useState("Demo");
  const [lastName, setLastName] = useState("Creator");
  const [org, setOrg] = useState("Creator Studio");
  const [title, setTitle] = useState("Founder & Creative Director");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("demo@example.com");
  const [website, setWebsite] = useState("https://qrslice.com/demo_creator");
  const [city, setCity] = useState("Mumbai");
  const [country, setCountry] = useState("India");

  const vCardString = buildVCardPayload({
    firstName: firstName.trim() || "Contact",
    lastName: lastName.trim(),
    organization: org.trim(),
    title: title.trim(),
    phone: phone.trim(),
    email: email.trim(),
    website: website.trim(),
    city: city.trim(),
    country: country.trim(),
  });

  const handleDownloadVcf = () => {
    downloadFile(
      `${(firstName || "contact").toLowerCase()}_contact.vcf`,
      vCardString,
      "text/vcard",
    );
    toast.success("Downloaded digital contact file (.vcf)");
  };

  const emailInvalid = Boolean(email.trim() && !isValidEmail(email));

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="vcard-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Contact className="h-3.5 w-3.5 text-primary" />
              Digital Business Card • Instant Address Book Import
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Free vCard QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Create a digital business card. When people scan your QR code with their smartphone,
              they can save your full contact details with one tap.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fn" className="block text-xs font-bold text-foreground mb-1">
                      First Name *
                    </label>
                    <Input
                      id="fn"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Rohan"
                      className="rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ln" className="block text-xs font-bold text-foreground mb-1">
                      Last Name
                    </label>
                    <Input
                      id="ln"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Kapoor"
                      className="rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="org" className="block text-xs font-bold text-foreground mb-1">
                      Company / Organization
                    </label>
                    <Input
                      id="org"
                      value={org}
                      onChange={(e) => setOrg(e.target.value)}
                      placeholder="e.g. Media Agency"
                      className="rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="title" className="block text-xs font-bold text-foreground mb-1">
                      Job Title
                    </label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Filmmaker"
                      className="rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="phone" className="block text-xs font-bold text-foreground mb-1">
                      Phone Number
                    </label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-xs font-bold text-foreground mb-1">
                      Email Address
                    </label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rohan@example.com"
                      className="rounded-xl text-sm"
                    />
                    {emailInvalid && (
                      <p className="mt-1 text-xs text-destructive">Enter a valid email address.</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="web" className="block text-xs font-bold text-foreground mb-1">
                    Website / Profile Link
                  </label>
                  <Input
                    id="web"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://qrslice.com/yourname"
                    className="rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="city" className="block text-xs font-bold text-foreground mb-1">
                      City
                    </label>
                    <Input
                      id="city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="country"
                      className="block text-xs font-bold text-foreground mb-1"
                    >
                      Country
                    </label>
                    <Input
                      id="country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="India"
                      className="rounded-xl text-sm"
                    />
                  </div>
                </div>

                {/* Direct .vcf File Download */}
                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    Need a standard Apple/Android contact file?
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadVcf}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .vcf Card
                  </Button>
                </div>
              </div>

              {/* Right QR Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={vCardString}
                  darkColor="#1E1B4B"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="M"
                  frameLabel="SCAN TO SAVE CONTACT"
                  fileNamePrefix={`vcard-qr-${(firstName || "contact").toLowerCase()}`}
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Paperless Networking</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Ditch paper business cards that end up in the trash. Fans and clients scan your
                  badge or phone screen to save your full contact details.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Zero Typing Errors</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Phone numbers, emails, and portfolio URLs import directly into iPhone and Android
                  contacts with zero spelling errors.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Universal Compatibility</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Standard vCard 3.0 format recognized automatically by native camera apps across
                  iOS, Android, and desktop scanners.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">vCard QR Code Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    What happens when someone scans a vCard QR code?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    The camera app detects the contact card and displays a 1-tap "Add to Contacts"
                    prompt with your name, phone, email, and website pre-filled.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Why is a vCard QR denser than a URL QR?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    A vCard stores multiple lines of contact details directly inside the code
                    matrix. More data requires more matrix modules.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    vCard QR vs QRslice bio page: What is the difference?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    A vCard QR saves contact details to an address book. A QRslice page is an
                    interactive creator hub with links, video embeds, 0% fee UPI tips, and digital
                    store downloads.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="vcard-qr-generator" />

            <QrSliceConversionCard toolContext="business card" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
