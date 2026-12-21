import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Check, Eye, EyeOff } from "lucide-react";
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
import { buildWifiPayload } from "@/lib/qr-engine";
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
import { WifiCardArt } from "@/components/illustrations/HostedArt";

export const Route = createFileRoute("/tools/wifi-qr-generator")({
  head: () => buildToolHead("wifi-qr-generator"),
  component: WifiQrGeneratorPage,
});

function WifiQrGeneratorPage() {
  useToolOpen("wifi-qr-generator");
  const { isPro } = useQrPlan();
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [hidden, setHidden] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [copiedInfo, setCopiedInfo] = useState(false);
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO CONNECT TO WIFI"));

  const cleanSsid = ssid.trim();
  const ssidError = !cleanSsid
    ? "Enter your network name (SSID) exactly as it appears in WiFi settings."
    : cleanSsid.length > 32
      ? "SSID names are at most 32 characters. Check for extra spaces."
      : null;
  const passwordError =
    security === "nopass"
      ? null
      : !password
        ? "Enter the network password, or choose None / Open for an open network."
        : security === "WPA" && password.length < 8
          ? "WPA passwords are at least 8 characters. Check the password and try again."
          : null;
  const valid = !ssidError && !passwordError;
  const wifiPayload = valid
    ? buildWifiPayload({
        ssid: cleanSsid,
        password: security === "nopass" ? undefined : password,
        security,
        hidden,
      })
    : "";

  const handleCopyNetworkInfo = async () => {
    if (!valid) return;
    const text = `Network (SSID): ${cleanSsid}\nPassword: ${
      security === "nopass" ? "Open (no password)" : password
    }\nSecurity: ${security === "nopass" ? "None / Open" : security}`;
    if (await copyText(text, "WiFi credentials copied to clipboard.")) {
      trackToolEvent("wifi-qr-generator", "copy");
      setCopiedInfo(true);
      setTimeout(() => setCopiedInfo(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="wifi-qr-generator" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="WiFi QR Code Generator"
          subtitle="Let guests join your wireless network by pointing their phone camera at the QR code — no typing long passwords."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-5 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="ssid" className={`${labelCls} mb-2`}>
                    Network name (SSID) *
                  </label>
                  <Input
                    id="ssid"
                    value={ssid}
                    onChange={(e) => setSsid(e.target.value)}
                    placeholder="e.g. Cafe_WiFi_Guest"
                    autoComplete="off"
                    aria-invalid={Boolean(ssid && ssidError)}
                    aria-describedby={ssid && ssidError ? "ssid-error" : undefined}
                    className={pillInputCls}
                  />
                  {ssid && ssidError && (
                    <p id="ssid-error" role="alert" className={errorCls}>
                      {ssidError}
                    </p>
                  )}
                </div>

                <div>
                  <span id="wifi-security-label" className={`${labelCls} mb-2`}>
                    Encryption / security
                  </span>
                  <div
                    role="group"
                    aria-labelledby="wifi-security-label"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {[
                      { id: "WPA" as const, label: "WPA / WPA2 / WPA3", desc: "Most common" },
                      { id: "WEP" as const, label: "WEP", desc: "Legacy networks" },
                      { id: "nopass" as const, label: "None / Open", desc: "Public networks" },
                    ].map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSecurity(sec.id)}
                        aria-pressed={security === sec.id}
                        className={`flex min-h-11 flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                          security === sec.id
                            ? "border-[#5738F5] bg-[#5738F5] font-extrabold text-white shadow-sm"
                            : "border-[#DDD6FE] bg-white font-bold text-[#4B4566] hover:bg-[#EEEAFE]/60"
                        }`}
                      >
                        <span className="text-xs">{sec.label}</span>
                        <span className="text-[10px] opacity-80">{sec.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {security !== "nopass" && (
                  <div>
                    <label htmlFor="wifi-pass" className={`${labelCls} mb-2`}>
                      Network password *
                    </label>
                    <div className="relative">
                      <Input
                        id="wifi-pass"
                        type={showPass ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter wireless network key"
                        autoComplete="off"
                        aria-invalid={Boolean(password && passwordError)}
                        aria-describedby={
                          password && passwordError ? "wifi-pass-error" : "wifi-pass-hint"
                        }
                        className={`${pillInputCls} pr-14 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#6B6584] outline-none transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                        aria-label={showPass ? "Hide password" : "Show password"}
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {password && passwordError ? (
                      <p id="wifi-pass-error" role="alert" className={errorCls}>
                        {passwordError}
                      </p>
                    ) : (
                      <p id="wifi-pass-hint" className={hintCls}>
                        Anyone who scans the printed QR can join this network, so only share it
                        where guests should connect.
                      </p>
                    )}
                  </div>
                )}

                <label
                  htmlFor="hidden-net"
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl bg-[#EEEAFE]/60 px-5 py-3 text-sm font-bold leading-relaxed text-[#17142B] transition hover:bg-[#EEEAFE] focus-within:ring-4 focus-within:ring-[#5738F5]/25"
                >
                  <input
                    type="checkbox"
                    id="hidden-net"
                    checked={hidden}
                    onChange={(e) => setHidden(e.target.checked)}
                    className="h-5 w-5 shrink-0 accent-[#5738F5]"
                  />
                  This network does not broadcast its SSID (hidden network)
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#6B6584]">
                    The QR is generated in your browser.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyNetworkInfo}
                    disabled={!valid}
                    className="h-11 gap-1.5 rounded-xl border-[#C9BFFB] bg-white px-5 text-xs font-extrabold text-[#4328D9] hover:bg-[#EEEAFE] disabled:opacity-50"
                  >
                    {copiedInfo ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedInfo ? "Copied credentials" : "Copy credentials"}
                  </Button>
                </div>

                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>

              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <QrPreviewCard
                  toolSlug="wifi-qr-generator"
                  payload={wifiPayload}
                  valid={valid}
                  invalidMessage="Enter your network name and password and your WiFi QR will appear here."
                  design={design}
                  isPro={isPro}
                  fileNamePrefix={`wifi-qr-${cleanSsid.replace(/[^a-zA-Z0-9]/g, "_") || "network"}`}
                />
              </div>
            </div>

            <div className="mt-12 grid auto-rows-fr gap-4 md:grid-cols-3">
              {[
                {
                  title: "Studios and workspaces",
                  body: "Print a QR for your studio or desk so collaborators and guests connect without typing complex passwords.",
                },
                {
                  title: "Cafes and stays",
                  body: "Table tents and counter cards remove misspelled passwords and guest connection headaches.",
                },
                {
                  title: "Generated in your browser",
                  body: "The WiFi payload is assembled on this page. The password ends up only in the QR image you download or print.",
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

            <section
              aria-label="Guest Wi-Fi card example"
              className="mt-8 grid items-center gap-5 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6 md:grid-cols-2"
            >
              <figure className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]">
                <WifiCardArt className="block h-auto w-full" />
              </figure>
              <div>
                <h2 className="text-xl font-black text-[#17142B]">
                  A guest card, not a password hunt
                </h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                  Put the printed card on cafe tables, in a stay, or at reception. Guests point
                  their camera at the code and join the network, so nobody has to spell out a long
                  password at the counter.
                </p>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B4566]">
                  The password lives inside the printed code, so treat printed copies like the
                  password itself.
                </p>
              </div>
            </section>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">WiFi QR code questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Do visitors need a special app to connect?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. Built-in camera apps on iPhone and Android recognize WiFi QR codes and show
                    a join-network prompt.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Is my WiFi password stored by QRslice?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    This generator builds the QR in your browser. Your password is stored in the
                    downloaded image itself, so treat printed copies like the password.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What if I change my router password?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    The password is encoded directly in the static QR, so generate a fresh code
                    whenever your network credentials change.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="wifi-qr-generator" />
            <RelatedTools currentToolId="wifi-qr-generator" />
            <QrSliceConversionCard toolContext="WiFi network" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
