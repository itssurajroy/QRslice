import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingFooter, MarketingNav } from "@/components/landing/MarketingNav";
import { breadcrumbJsonLd, buildPageHead, faqJsonLd } from "@/lib/seo";
import { TOOL_COUNT } from "@/lib/tools-catalog";
import { HOSTED_TYPES, scanAllowance } from "@/lib/hosted";
import { dynamicQrLimit } from "@/lib/qr-assignments";
import { HostedArtShowcase } from "@/components/illustrations/HostedArt";

// Help centre: short, factual answers that match the product as built.
// Anything account-specific goes to the support ticket form in
// Dashboard > Settings > Support, or the public contact form.
const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "How do I create my QRslice page?",
    a: "Create a free account, confirm your email, then claim your username. Your page lives at qrslice.com/yourname and the dashboard setup checklist walks you through adding your first links, a UPI ID, and sharing your QR code.",
  },
  {
    q: "I did not receive the confirmation email. What should I do?",
    a: "Check your spam or promotions folder first. If it is not there, try signing in - if your email is unconfirmed you will see a Resend confirmation email option. Links expire, so open the newest email.",
  },
  {
    q: "What is included in the Free plan?",
    a: "One public page with up to 100 links, 12 classic themes, basic view and click counts for the last 7 days, a UPI payment block, a standard 512px page QR with PNG download, and hosted pages such as menu, services and pay (1 per type, up to 30 items each).",
  },
  {
    q: "What do Pro and Business add?",
    a: "Pro (₹149/month or ₹1,430/year) adds all 18 themes, full analytics with CSV export, email lead capture, a media kit, branding removal, high-res QR export, and unlimited hosted pages and items. Business (₹299/month or ₹2,870/year) adds custom domain support, up to 3 pages, dynamic QR codes with editable destinations, marketing campaigns, and the countdown block.",
  },
  {
    q: "How do UPI tips work? Does QRslice take a fee?",
    a: "Tips go straight to your UPI ID from the supporter's UPI app. QRslice charges 0% platform fee on UPI tips on every plan and never holds the money, so tip refunds are handled between you and the supporter.",
  },
  {
    q: "How do I cancel my subscription?",
    a: "Open Dashboard > Settings > Billing and choose Cancel subscription. Cancellation stops renewal and your paid features stay active until the end of the current billing period; after that your account returns to Free and your page and basic QR keep working. See the Refund & Cancellation Policy for refund terms.",
  },
  {
    q: "Where are my invoices and receipts?",
    a: "Dashboard > Settings > Billing lists your subscription receipts, and you can download them as a CSV. The same screen shows your current plan, billing status, and renewal or expiry date.",
  },
  {
    q: "What is a dynamic QR code?",
    a: "A dynamic QR (Business) points to a short QRslice link whose destination you can change after printing, with scan counts per code. Your free profile QR always points to your page; if you change your username, reprint it.",
  },
  {
    q: "What are hosted pages?",
    a: "Hosted pages are extra pages on your link, such as qrslice.com/yourname/menu, services, offers, pay, contact, feedback, booking, event, and Wi-Fi pages. Free includes 1 page of each type with up to 30 items; Pro and Business are unlimited. Manage them in Dashboard > Hosted pages.",
  },
  {
    q: "How do I report a page or a copyright concern?",
    a: "Use the report option on the creator page, or send the contact form with the category that fits, including the page link and what is wrong. For account, billing, or privacy questions, signed-in users get the fastest reply through Dashboard > Settings > Support.",
  },
  {
    q: "How do I delete my account?",
    a: "Open Dashboard > Settings > Account and use the danger zone. Deletion removes your profiles and account and cannot be undone, so download anything you need first, such as leads or receipts.",
  },
  {
    q: "Do I need an account to use the free tools?",
    a: `No account is needed for the basics. All ${TOOL_COUNT} free tools — QR generators, the scanner, the safety checker, and creator calculators — open directly from the tools directory. An account is for your page, hosted pages, and saved QR codes.`,
  },
  {
    q: "How does the menu-photo scan work? Is my photo uploaded?",
    a: `The menu scan (OCR) runs in your browser and drafts categories, items, prices, and veg / non-veg marks for you to review and edit. Nothing is saved or published until you approve the list. Free includes ${scanAllowance("free")} scans; Pro and Business include ${scanAllowance("pro")}.`,
  },
  {
    q: "I bought a printed QR standee. How do I claim it?",
    a: `Claim the code into your QRslice account using the PIN on its back label, then assign a destination: a hosted page, your profile, a Google review link, Instagram, a UPI ID, or any https link. You can change the destination later without reprinting. Claimed codes you can manage: Free ${dynamicQrLimit("free")}, Pro ${dynamicQrLimit("pro")}, Business ${dynamicQrLimit("business")}. Keep the PIN private, like a password.`,
  },
  {
    q: "What do analytics show? Do you track my visitors?",
    a: "Analytics are counts: page views, link clicks, and QR scans, so you can see what works. Free shows basic counts for the last 7 days; Pro and Business add full analytics with charts and CSV export.",
  },
  {
    q: "Can I change my username or use my own domain?",
    a: "Your page QR always points at your current username, so if you change your username, download and reprint the page QR. A custom domain with SSL is included on Business, which also allows up to 3 creator pages.",
  },
  {
    q: "Why does my free QR or page show QRslice branding?",
    a: "Free downloads are a standard 512px PNG with a QRslice watermark, and free hosted pages carry footer branding. Pro removes the branding and adds high-resolution QR export in custom colours and 300 DPI standee files.",
  },
  {
    q: "How many hosted page types are there?",
    a: `${HOSTED_TYPES.length} types live under your username: menu, services, pay, contact, WiFi, offers, event, feedback, and booking — for example qrslice.com/yourname/menu. Manage them in Dashboard > Hosted pages.`,
  },
];

const TOPIC_CARDS = [
  {
    title: "Plans and billing",
    desc: "Free ₹0, Pro ₹149/mo, Business ₹299/mo, limits in plain numbers, and what downgrading does.",
    href: "/pricing",
    cta: "See pricing",
  },
  {
    title: "How features work",
    desc: "Link in bio, UPI support, media kit, hosted pages, and dynamic printed QR for shops.",
    href: "/features",
    cta: "See features",
  },
  {
    title: "Free QR tools",
    desc: `${TOOL_COUNT} generators, a scanner, and a safety checker. No account needed for the basics.`,
    href: "/tools",
    cta: "Browse tools",
  },
  {
    title: "Still stuck?",
    desc: "Signed-in users get the fastest reply via Dashboard > Settings > Support. Everyone else can use the contact form.",
    href: "/contact",
    cta: "Contact us",
  },
];

export const Route = createFileRoute("/help")({
  head: () =>
    buildPageHead({
      title: "Help Centre & FAQ | QRslice",
      description:
        "Answers about QRslice accounts, Free, Pro and Business plans, UPI tips, dynamic QR codes, hosted pages, billing, cancellation, and account deletion.",
      path: "/help",
      jsonLd: [
        faqJsonLd(FAQS),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Help Centre", path: "/help" },
        ]),
      ],
    }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <div className="min-h-screen bg-pale">
      <MarketingNav />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1400px] px-6 py-12 lg:px-10 md:py-16"
      >
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#4328D9]">
          Help centre
        </p>
        <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight text-[#17142B] sm:text-5xl">
          Frequently asked questions
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#4B4566]">
          Accounts, plans, UPI tips, hosted pages, printed QR codes, billing, and privacy — short,
          factual answers that match the product as built. Start with a topic below, or read the
          full list.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {TOPIC_CARDS.map((card) => (
            <Link
              key={card.title}
              to={card.href}
              className="group flex flex-col rounded-3xl border border-[#DDD3FF] bg-white p-6 shadow-sm transition duration-200 hover:border-[#5738F5]/50 focus-visible:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1"
            >
              <span className="text-base font-extrabold tracking-tight text-[#17142B] transition-colors duration-200 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9]">
                {card.title}
              </span>
              <span className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">{card.desc}</span>
              <span className="mt-auto pt-5 text-sm font-bold text-[#4328D9]">{card.cta} →</span>
            </Link>
          ))}
        </div>
        <HostedArtShowcase
          className="mt-10"
          title="Hosted pages and printed QR, at a glance"
          description="A hosted page lives on your QRslice link, such as yourname/menu or yourname/pay. Print its QR as a standee, table tent, or guest card, and update the page later without reprinting the code."
        />
        <p className="mt-10 max-w-3xl text-sm leading-relaxed text-[#52525B]">
          Short answers first. Still stuck? Signed-in users can open a support ticket in{" "}
          <Link to="/dashboard/settings" className="font-bold text-[#5738F5] hover:underline">
            Dashboard &gt; Settings &gt; Support
          </Link>
          , or use the{" "}
          <Link to="/contact" className="font-bold text-[#5738F5] hover:underline">
            contact form
          </Link>
          .
        </p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {FAQS.map((f) => (
            <section
              key={f.q}
              className="rounded-3xl border border-[#DDD3FF] bg-white p-6 shadow-sm"
            >
              <h2 className="text-base font-bold text-[#17142B]">{f.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">{f.a}</p>
            </section>
          ))}
        </div>
        <p className="mt-8 text-sm text-[#52525B]">
          Plan details are on the{" "}
          <Link to="/pricing" className="font-bold text-[#5738F5] hover:underline">
            pricing page
          </Link>{" "}
          and refund terms in the{" "}
          <Link to="/refund-policy" className="font-bold text-[#5738F5] hover:underline">
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </main>
      <MarketingFooter hideCta />
    </div>
  );
}
