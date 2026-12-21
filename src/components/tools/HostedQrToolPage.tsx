import { ArrowRight, Check } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { QrSliceConversionCard } from "@/components/qr/SharedQrComponents";
import { useToolOpen } from "@/lib/tool-analytics";
import type { ToolSlug } from "@/lib/tools-catalog";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import { ToolHero, toolCardCls } from "@/components/tools/QrToolKit";

/**
 * Landing page for the hosted-page QR tools (coupon/offers, feedback,
 * booking form). The QR itself is created in the dashboard, where the
 * hosted page lives, so this page is honest about that: it explains what
 * the hosted page does, the exact steps, and the account requirement,
 * then sends the user to the hosted-pages editor. It never pretends to
 * generate a code in the browser.
 */
export interface HostedQrToolConfig {
  slug: ToolSlug;
  title: string;
  subtitle: string;
  /** Dashboard hosted-page type label, e.g. "Offers", "Feedback", "Booking". */
  hostedTypeLabel: string;
  whatYouGet: string[];
  honestyNote: string;
  conversionContext: string;
}

export function HostedQrToolPage({ config }: { config: HostedQrToolConfig }) {
  useToolOpen(config.slug);
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#5738F5] selection:text-white">
      <ToolJsonLd toolId={config.slug} />
      <MarketingNav />
      <main id="main-content" tabIndex={-1}>
        <ToolHero title={config.title} subtitle={config.subtitle} />
        <section className="relative z-10 pb-16 pt-2 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className={`space-y-6 lg:col-span-7 ${toolCardCls}`}>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-[#17142B]">What you get</h2>
                  <ul className="mt-4 space-y-3">
                    {config.whatYouGet.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEEAFE] text-[#4328D9]"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        </span>
                        <p className="pt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                          {item}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#E4DEFF] bg-[#F4F1FF] p-4">
                  <p className="text-sm font-extrabold text-[#17142B]">Static or dynamic?</p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                    This is a dynamic, hosted QR: the printed code points at your QRslice page, so
                    you can edit the content anytime without reprinting. That is why it needs a
                    QRslice account, unlike the free static generators. Plan limits apply; see
                    pricing for what each plan includes.
                  </p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {config.honestyNote}
                  </p>
                </div>
              </div>
              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE] p-5 shadow-sm sm:p-6">
                  <h2 className="text-xl font-black tracking-tight text-[#17142B]">
                    Create it in your dashboard
                  </h2>
                  <ol className="mt-4 space-y-3 text-sm font-medium leading-relaxed text-[#4B4566]">
                    {[
                      "Sign in, or create a free QRslice account.",
                      `Open Hosted pages and choose the ${config.hostedTypeLabel} type.`,
                      "Add your content, publish, and download the QR as PNG, SVG or PDF.",
                    ].map((step, i) => (
                      <li key={step} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5738F5] text-sm font-black text-white"
                        >
                          {i + 1}
                        </span>
                        <p className="pt-1">{step}</p>
                      </li>
                    ))}
                  </ol>
                  <a
                    href="/dashboard/hosted"
                    className="group mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5738F5] px-6 text-base font-extrabold text-white outline-none transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                  >
                    Open hosted pages
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </a>
                  <a
                    href="/pricing"
                    className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#DDD6FE] bg-white px-6 text-sm font-extrabold text-[#4328D9] outline-none transition-colors duration-200 hover:border-[#5738F5] hover:bg-[#EEEAFE] focus-visible:border-[#5738F5] focus-visible:bg-[#EEEAFE] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-reduce:transition-none"
                  >
                    Compare plans
                  </a>
                </div>
              </div>
            </div>
            <ToolGuide toolId={config.slug} />
            <RelatedTools currentToolId={config.slug} />
            <QrSliceConversionCard toolContext={config.conversionContext} />
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
