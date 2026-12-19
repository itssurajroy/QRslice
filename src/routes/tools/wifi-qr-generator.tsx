import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Wifi, Sparkles, Copy, Check, Eye, EyeOff, Lock } from "lucide-react";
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
import { buildWifiPayload } from "@/lib/qr-engine";
import { buildToolHead } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";

export const Route = createFileRoute("/tools/wifi-qr-generator")({
  head: () => buildToolHead("wifi-qr-generator"),
  component: WifiQrGeneratorPage,
});

function WifiQrGeneratorPage() {
  const [ssid, setSsid] = useState("Studio_Guest_5G");
  const [password, setPassword] = useState("CreatorPass2026!");
  const [security, setSecurity] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [hidden, setHidden] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [copiedInfo, setCopiedInfo] = useState(false);

  const cleanSsid = ssid.trim() || "WiFi_Network";
  const wifiPayload = buildWifiPayload({
    ssid: cleanSsid,
    password: security === "nopass" ? "" : password,
    security,
    hidden,
  });

  const handleCopyNetworkInfo = () => {
    const text = `Network (SSID): ${cleanSsid}\nPassword: ${security === "nopass" ? "Open (No Password)" : password}\nSecurity: ${security}`;
    navigator.clipboard.writeText(text);
    setCopiedInfo(true);
    toast.success("WiFi credentials copied to clipboard!");
    setTimeout(() => setCopiedInfo(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-lavender selection:text-violet-ink">
      <ToolJsonLd toolId="wifi-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section className="relative overflow-hidden pt-12 pb-8 md:pt-20 md:pb-12 text-center">
          <div className="container-app max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-lavender/80 px-4 py-1.5 text-xs font-bold text-violet-ink mb-4">
              <Wifi className="h-3.5 w-3.5 text-primary" />
              Instant Tap-to-Connect • Zero Typing
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-violet-ink sm:text-4xl md:text-5xl">
              Free WiFi QR Code Generator
            </h1>
            <p className="mt-3 text-base text-muted-foreground md:text-lg">
              Allow guests, clients, and cafe visitors to join your wireless network instantly by
              pointing their phone camera at the QR code.
            </p>
          </div>
        </section>

        {/* Interactive Tool Area */}
        <section className="pb-16 md:pb-24">
          <div className="container-app max-w-5xl">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Left Inputs (7 cols) */}
              <div className="lg:col-span-7 min-w-0 space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm">
                <div>
                  <label htmlFor="ssid" className="block text-sm font-bold text-foreground mb-1.5">
                    Network Name (SSID) *
                  </label>
                  <Input
                    id="ssid"
                    value={ssid}
                    onChange={(e) => setSsid(e.target.value)}
                    placeholder="e.g. Cafe_WiFi_Guest"
                    className="rounded-xl text-sm"
                  />
                </div>

                {/* Security Type Selector */}
                <div>
                  <span className="block text-sm font-bold text-foreground mb-2">
                    Encryption / Security Protocol
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: "WPA" as const, label: "WPA / WPA2 / WPA3", desc: "Most Common" },
                      { id: "WEP" as const, label: "WEP", desc: "Legacy Networks" },
                      { id: "nopass" as const, label: "None / Open", desc: "Public Networks" },
                    ].map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSecurity(sec.id)}
                        className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                          security === sec.id
                            ? "border-primary bg-lavender/50 text-violet-ink font-bold shadow-2xs"
                            : "border-border hover:bg-pale text-muted-foreground"
                        }`}
                      >
                        <span className="text-xs font-semibold">{sec.label}</span>
                        <span className="text-[10px] opacity-75">{sec.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Password Input */}
                {security !== "nopass" && (
                  <div>
                    <label
                      htmlFor="wifi-pass"
                      className="block text-sm font-bold text-foreground mb-1.5"
                    >
                      Network Password
                    </label>
                    <div className="relative">
                      <Input
                        id="wifi-pass"
                        type={showPass ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter wireless network key"
                        className="rounded-xl pr-10 text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label={showPass ? "Hide password" : "Show password"}
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Hidden Network Toggle */}
                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="hidden-net"
                    checked={hidden}
                    onChange={(e) => setHidden(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <label
                    htmlFor="hidden-net"
                    className="text-xs text-foreground font-medium cursor-pointer"
                  >
                    This network does not broadcast its SSID (Hidden Network)
                  </label>
                </div>

                {/* Copy Network Info CTA */}
                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    Credentials stored client-side in the QR only.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyNetworkInfo}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    {copiedInfo ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedInfo ? "Copied Credentials" : "Copy Credentials"}
                  </Button>
                </div>
              </div>

              {/* Right QR Preview (5 cols) */}
              <div className="lg:col-span-5 min-w-0">
                <SharedQrPreview
                  payload={wifiPayload}
                  darkColor="#2E1065"
                  lightColor="#FFFFFF"
                  errorCorrectionLevel="M"
                  frameLabel="SCAN TO CONNECT TO WIFI"
                  fileNamePrefix={`wifi-qr-${cleanSsid.replace(/[^a-zA-Z0-9]/g, "_")}`}
                />
              </div>
            </div>

            {/* Educational Content */}
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Studios &amp; Workspaces</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Print a framed QR for your studio or desk so collaborators and guests connect
                  instantly without typing complex passwords.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">Cafes &amp; Stays</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Table tents and counter cards eliminate misspelled passwords and guest connection
                  headaches.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-foreground text-base">100% Client-Side Private</h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Credentials never leave your machine. The QR payload is assembled entirely inside
                  your browser sandbox.
                </p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mt-12 rounded-3xl border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-violet-ink mb-6">WiFi QR Code Questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Do visitors need a special app to scan and connect?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    No. Native camera apps on iPhone and Android recognize WiFi QR codes
                    automatically and show an instant "Join Network" button.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    Are my WiFi credentials stored on QRslice servers?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Never. Generation runs entirely client-side in your browser. Your password is
                    only stored in the pixels of the downloaded image.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    What happens if I change my router password?
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                    Because static QR codes encode the password directly, generate a fresh QR code
                    whenever you update your network credentials.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {/* Related Free Tools */}
            <RelatedTools currentToolId="wifi-qr-generator" />

            <QrSliceConversionCard toolContext="WiFi network" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
