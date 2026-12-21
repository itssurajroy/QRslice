import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Input } from "@/components/ui/input";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseAppStore, parseGooglePlay } from "@/lib/qr-link-parsers";
import { useToolOpen } from "@/lib/tool-analytics";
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

export const Route = createFileRoute("/tools/app-download-qr-generator")({
  head: () => buildToolHead("app-download-qr-generator"),
  component: AppDownloadQrGeneratorPage,
});

/**
 * Both-store install QRs in one shared design. A single static QR cannot
 * detect the scanner's phone, so this page makes the honest pair to print
 * side by side, and points at dynamic QRslice pages for the one-code
 * smart-redirect job instead of pretending detection happens here.
 */
function AppDownloadQrGeneratorPage() {
  useToolOpen("app-download-qr-generator");
  const { isPro } = useQrPlan();
  const [playInput, setPlayInput] = useState("");
  const [storeInput, setStoreInput] = useState("");
  const [design, setDesign] = useState<QrDesign>(() => defaultDesign("SCAN TO INSTALL"));

  const play = playInput.trim() ? parseGooglePlay(playInput.trim()) : null;
  const store = storeInput.trim() ? parseAppStore(storeInput.trim()) : null;

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="app-download-qr-generator" />
      <MarketingNav />
      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="App Download QR Code Generator"
          subtitle="Create matching Google Play and App Store install QR codes in one design, ready to print side by side on packaging and posters."
        />
        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <label htmlFor="app-download-play" className={labelCls}>
                    Google Play link or package name
                  </label>
                  <Input
                    id="app-download-play"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={playInput}
                    onChange={(e) => setPlayInput(e.target.value)}
                    placeholder="com.yourapp or play.google.com/store/apps/details?id=..."
                    aria-invalid={Boolean(play && !play.ok)}
                    aria-describedby={
                      play && !play.ok ? "app-download-play-error" : "app-download-play-hint"
                    }
                    className={`${pillInputCls} mt-2`}
                  />
                  {play && !play.ok ? (
                    <p id="app-download-play-error" role="alert" className={errorCls}>
                      {play.error}
                    </p>
                  ) : (
                    <p id="app-download-play-hint" className={hintCls}>
                      {play?.ok
                        ? `Android QR opens ${play.display}.`
                        : "The package name from your Play Console listing works on its own."}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="app-download-store" className={labelCls}>
                    App Store link
                  </label>
                  <Input
                    id="app-download-store"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={storeInput}
                    onChange={(e) => setStoreInput(e.target.value)}
                    placeholder="https://apps.apple.com/in/app/your-app/id123456789"
                    aria-invalid={Boolean(store && !store.ok)}
                    aria-describedby={
                      store && !store.ok ? "app-download-store-error" : "app-download-store-hint"
                    }
                    className={`${pillInputCls} mt-2`}
                  />
                  {store && !store.ok ? (
                    <p id="app-download-store-error" role="alert" className={errorCls}>
                      {store.error}
                    </p>
                  ) : (
                    <p id="app-download-store-hint" className={hintCls}>
                      {store?.ok
                        ? `iPhone QR opens ${store.display}.`
                        : "Copy the link from your app's App Store page."}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-[#E4DEFF] bg-[#F4F1FF] p-4">
                  <p className="text-sm font-extrabold text-[#17142B]">
                    Why two codes, not one smart code?
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                    A static QR cannot tell an Android phone from an iPhone. Printing the pair side
                    by side is the reliable free option. For a single code that routes each phone to
                    its store, create a dynamic QR in your dashboard and point it at a page with
                    both store buttons. Dynamic pages need a QRslice account; plan limits apply.
                  </p>
                  <a
                    href="/dashboard/dynamic-qr"
                    className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#5738F5] px-4 text-sm font-extrabold text-white outline-none transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                  >
                    Create a dynamic QR
                  </a>
                </div>
                <QrDesignPanel isPro={isPro} design={design} onChange={setDesign} />
              </div>
              <div className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-5">
                <div>
                  <h2 className="mb-2 text-sm font-extrabold text-[#17142B]">
                    Android — Google Play
                  </h2>
                  <QrPreviewCard
                    toolSlug="app-download-qr-generator"
                    payload={play?.ok ? play.payload : ""}
                    valid={Boolean(play?.ok)}
                    invalidMessage="Enter your Google Play link or package name and the Android QR will appear here."
                    design={design}
                    isPro={isPro}
                    fileNamePrefix="qrslice-app-download-android-qr"
                  />
                </div>
                <div>
                  <h2 className="mb-2 text-sm font-extrabold text-[#17142B]">iPhone — App Store</h2>
                  <QrPreviewCard
                    toolSlug="app-download-qr-generator"
                    payload={store?.ok ? store.payload : ""}
                    valid={Boolean(store?.ok)}
                    invalidMessage="Paste your App Store link and the iPhone QR will appear here."
                    design={design}
                    isPro={isPro}
                    fileNamePrefix="qrslice-app-download-iphone-qr"
                  />
                </div>
              </div>
            </div>
            <ToolGuide toolId="app-download-qr-generator" />
            <RelatedTools currentToolId="app-download-qr-generator" />
            <QrSliceConversionCard toolContext="app download" />
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
