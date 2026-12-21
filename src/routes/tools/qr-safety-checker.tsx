import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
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
import { buildToolHead } from "@/lib/tools-catalog";
import { trackToolEvent, useToolOpen } from "@/lib/tool-analytics";
import { RelatedTools, ToolJsonLd } from "@/components/tools/RelatedTools";
import { ToolGuide } from "@/components/tools/ToolGuide";
import {
  ToolHero,
  copyText,
  errorCls,
  hintCls,
  labelCls,
  pillInputCls,
  toolCardCls,
} from "@/components/tools/QrToolKit";

export const Route = createFileRoute("/tools/qr-safety-checker")({
  head: () => buildToolHead("qr-safety-checker"),
  component: QrSafetyCheckerPage,
});

type CheckStatus = "pass" | "warn" | "fail" | "info";

interface SafetyCheck {
  label: string;
  status: CheckStatus;
  detail: string;
}

const SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "is.gd",
  "buff.ly",
  "ow.ly",
  "rebrand.ly",
  "bl.ink",
  "qrco.de",
  "tiny.cc",
  "s.id",
  "v.gd",
  "clck.ru",
  "short.io",
  "t.ly",
  "zpr.io",
]);

const SUSPICIOUS_TLDS = new Set([
  "zip",
  "mov",
  "top",
  "xyz",
  "click",
  "loan",
  "work",
  "buzz",
  "gq",
  "tk",
  "ml",
  "cf",
  "ga",
  "icu",
  "quest",
  "rest",
  "fit",
  "cam",
  "monster",
  "surf",
]);

const BRANDS: Array<{ name: string; official: string[] }> = [
  { name: "paypal", official: ["paypal.com"] },
  { name: "google", official: ["google.com", "google.co.in", "youtube.com", "g.co"] },
  { name: "amazon", official: ["amazon.com", "amazon.in"] },
  { name: "apple", official: ["apple.com", "icloud.com"] },
  { name: "microsoft", official: ["microsoft.com", "live.com", "outlook.com"] },
  { name: "facebook", official: ["facebook.com", "fb.com"] },
  { name: "instagram", official: ["instagram.com"] },
  { name: "whatsapp", official: ["whatsapp.com", "wa.me"] },
  { name: "paytm", official: ["paytm.com"] },
  { name: "phonepe", official: ["phonepe.com"] },
  { name: "sbi", official: ["sbi.co.in", "onlinesbi.sbi"] },
  { name: "hdfc", official: ["hdfcbank.com"] },
  { name: "icici", official: ["icicibank.com"] },
];

const RISKY_KEYWORDS = [
  "login",
  "verify",
  "verification",
  "secure",
  "account",
  "update",
  "confirm",
  "wallet",
  "otp",
  "kyc",
  "refund",
  "prize",
  "winner",
  "free-gift",
  "claim",
  "password",
  "signin",
  "banking",
];

function isPrivateOrMetadataHost(host: string): boolean {
  const h = host
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (
    h === "localhost" ||
    h === "metadata.google.internal" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".lan") ||
    h.endsWith(".home") ||
    h.endsWith(".corp") ||
    h.endsWith(".onion")
  ) {
    return true;
  }
  if (h.includes(":")) {
    // IPv6 loopback, unspecified, link-local, unique-local, multicast.
    return (
      h === "::1" ||
      h === "::" ||
      h.startsWith("fe8") ||
      h.startsWith("fe9") ||
      h.startsWith("fea") ||
      h.startsWith("feb") ||
      h.startsWith("fc") ||
      h.startsWith("fd") ||
      h.startsWith("ff")
    );
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a > 255 || b > 255 || Number(ipv4[3]) > 255 || Number(ipv4[4]) > 255) return true;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  return false;
}

/**
 * Heuristic checks on the pasted text only. The URL is parsed locally with
 * the URL constructor — it is never fetched, resolved, or sent anywhere,
 * so checking a hostile link cannot trigger it.
 */
function runSafetyChecks(rawInput: string): { checks: SafetyCheck[]; host: string } | null {
  const raw = rawInput.trim();
  if (!raw) return null;
  const checks: SafetyCheck[] = [];

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  let url: URL;
  try {
    url = new URL(hasScheme ? raw : `https://${raw}`);
  } catch {
    return {
      host: "",
      checks: [
        {
          label: "Readable web address",
          status: "fail",
          detail:
            "This could not be parsed as a URL at all. If it came from a QR code, do not open it — ask the sender for the plain link instead.",
        },
      ],
    };
  }

  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  const labels = host.split(".").filter(Boolean);
  const tld = labels[labels.length - 1] ?? "";

  // Scheme
  if (url.protocol === "https:") {
    checks.push({
      label: "Uses HTTPS",
      status: "pass",
      detail:
        "The connection to this host would be encrypted. HTTPS alone does not prove a site is honest — phishing sites use it too.",
    });
  } else if (url.protocol === "http:") {
    checks.push({
      label: "Uses HTTPS",
      status: "warn",
      detail:
        "This is plain HTTP, so anything you type could be read in transit. Never enter passwords, OTPs, or payment details on an HTTP page.",
    });
  } else {
    checks.push({
      label: "Web link (http/https)",
      status: "fail",
      detail: `This uses the “${url.protocol.replace(":", "")}” scheme instead of a normal web link. QR codes with unusual schemes can trigger apps or actions — do not open it unless you know exactly why.`,
    });
  }
  if (!hasScheme) {
    checks.push({
      label: "Scheme included",
      status: "info",
      detail:
        "No scheme was pasted, so it was checked as https://. The real QR payload may differ.",
    });
  }

  // Userinfo trick: https://trusted.com@evil.com
  if (url.username || url.password) {
    checks.push({
      label: "No disguised destination",
      status: "fail",
      detail: `The link contains “${url.username}@” before the real host. Everything before the @ is decoration — the actual destination is ${host}. This is a classic phishing trick.`,
    });
  }

  // Private / metadata host
  if (isPrivateOrMetadataHost(host)) {
    checks.push({
      label: "Public internet host",
      status: "fail",
      detail: `${host} is a local, private-network, or cloud-metadata address, not a public website. A QR code pointing here is trying to reach something inside a network — do not open it.`,
    });
  } else {
    checks.push({
      label: "Public internet host",
      status: "pass",
      detail: `${host} is a public host name or address, not a local or private-network target.`,
    });
  }

  // IP literal host
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    checks.push({
      label: "Named domain (not a raw IP)",
      status: "warn",
      detail:
        "The link goes to a raw IP address instead of a domain name. Legitimate brands almost never do this, and there is no name to verify.",
    });
  }

  // Punycode / lookalike characters
  const rawHostMatch = raw.match(/^(?:[a-z][a-z0-9+.-]*:\/\/)?([^/?#@]+@)?([^/?#:]+)/i);
  const rawHost = (rawHostMatch?.[2] ?? "").toLowerCase();
  if (labels.some((label) => label.startsWith("xn--"))) {
    checks.push({
      label: "No punycode lookalike",
      status: "warn",
      detail:
        "The domain contains punycode (xn--…), which encodes non-English characters. It can be legitimate for regional-language sites, but it is also how lookalike domains imitate brands — compare it letter by letter with the real site.",
    });
    // eslint-disable-next-line no-control-regex -- intentional: detect non-ASCII/control characters in the host
  } else if (/[^\x00-\x7F]/.test(rawHost)) {
    checks.push({
      label: "No lookalike characters",
      status: "warn",
      detail:
        "The domain contains non-English characters that can visually imitate Latin letters (for example a Cyrillic “а” for “a”). Verify the domain carefully before trusting it.",
    });
  } else {
    checks.push({
      label: "No punycode lookalike",
      status: "pass",
      detail: "The domain is plain ASCII with no punycode segments.",
    });
  }

  // Brand impersonation
  // Match whole label tokens (split on dots and hyphens) so short brand
  // names like "sbi" do not false-flag unrelated domains containing them.
  const hostTokens = host.split(/[.-]/).filter(Boolean);
  const impersonated = BRANDS.find(
    (brand) =>
      hostTokens.some(
        (token) =>
          token === brand.name || token.startsWith(brand.name) || token.endsWith(brand.name),
      ) && !brand.official.some((official) => host === official || host.endsWith(`.${official}`)),
  );
  if (impersonated) {
    checks.push({
      label: "No brand impersonation",
      status: "fail",
      detail: `The domain mentions “${impersonated.name}” but is not an official ${impersonated.name} domain (${impersonated.official.join(", ")}). Treat it as an impersonation attempt until proven otherwise.`,
    });
  }

  // Shortener
  if (SHORTENERS.has(host.replace(/^www\./, ""))) {
    checks.push({
      label: "Destination visible",
      status: "warn",
      detail: `${host} is a link shortener, so the real destination is hidden until the redirect runs. This checker does not follow redirects — preview the destination with the shortener's own preview feature, or ask for the full link.`,
    });
  }

  // Suspicious TLD
  if (SUSPICIOUS_TLDS.has(tld)) {
    checks.push({
      label: "Ordinary domain ending",
      status: "warn",
      detail: `“.${tld}” domains are cheap or free to register and appear often in spam and phishing. That alone does not make this link malicious, but it earns extra caution.`,
    });
  }

  // Subdomain depth and hyphens
  if (labels.length >= 5) {
    checks.push({
      label: "Simple domain structure",
      status: "warn",
      detail: `The host has ${labels.length} parts (${host}). Long subdomain chains are used to bury the real domain at the end — read the domain from the right.`,
    });
  }
  const hyphenCount = (host.match(/-/g) ?? []).length;
  if (hyphenCount >= 3) {
    checks.push({
      label: "Few hyphens in domain",
      status: "warn",
      detail: `The domain contains ${hyphenCount} hyphens, a pattern common in throwaway phishing domains (for example secure-login-verify-now).`,
    });
  }

  // Risky keywords
  const haystack = `${host}${url.pathname}`.toLowerCase();
  const foundKeywords = RISKY_KEYWORDS.filter((keyword) => haystack.includes(keyword));
  if (foundKeywords.length > 0) {
    checks.push({
      label: "No pressure keywords",
      status: "warn",
      detail: `The link contains ${foundKeywords.map((k) => `“${k}”`).join(", ")}. Words like these are common in login, KYC, and prize scams — a real bank or service will not ask for OTPs or passwords through a QR link.`,
    });
  } else {
    checks.push({
      label: "No pressure keywords",
      status: "pass",
      detail: "No common login/KYC/prize scam keywords appear in the host or path.",
    });
  }

  // Port, length, encoding, download extensions
  if (url.port && url.port !== "443" && url.port !== "80") {
    checks.push({
      label: "Standard port",
      status: "warn",
      detail: `The link uses port ${url.port} instead of the standard web port. Unusual for a public website.`,
    });
  }
  if (raw.length > 120) {
    checks.push({
      label: "Reasonable link length",
      status: "info",
      detail: `This link is ${raw.length} characters long. Long links are normal for tracking parameters, but they also make the real destination harder to eyeball.`,
    });
  }
  const downloadMatch = url.pathname.match(/\.(exe|apk|msi|dmg|bat|scr|zip|rar)$/i);
  if (downloadMatch) {
    checks.push({
      label: "Not a direct file download",
      status: "warn",
      detail: `The link points straight at a .${downloadMatch[1]?.toLowerCase()} file. Only install files from sources you fully trust — QR codes are a known way to push malicious apps.`,
    });
  }

  return { checks, host };
}

const STATUS_META: Record<CheckStatus, { Icon: typeof CheckCircle2; cls: string; word: string }> = {
  pass: { Icon: CheckCircle2, cls: "text-emerald-600", word: "Looks fine" },
  warn: { Icon: AlertTriangle, cls: "text-amber-600", word: "Caution" },
  fail: { Icon: XCircle, cls: "text-red-600", word: "Red flag" },
  info: { Icon: Info, cls: "text-[#5738F5]", word: "Note" },
};

function QrSafetyCheckerPage() {
  useToolOpen("qr-safety-checker");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ReturnType<typeof runSafetyChecks>>(null);
  const [checkedInput, setCheckedInput] = useState("");
  const [copied, setCopied] = useState(false);

  const inputError =
    input.trim() === ""
      ? null
      : /\s/.test(input.trim())
        ? "Links do not contain spaces — check what you pasted and try again."
        : null;

  const handleCheck = () => {
    if (!input.trim() || inputError) return;
    setResult(runSafetyChecks(input));
    setCheckedInput(input.trim());
    trackToolEvent("qr-safety-checker", "calculate");
  };

  const flagged = result?.checks.filter((c) => c.status === "warn" || c.status === "fail") ?? [];

  const handleCopy = async () => {
    if (!result) return;
    const lines = [
      "QRslice QR safety check (heuristics only — not a guarantee)",
      `Link checked: ${checkedInput}`,
      ...result.checks.map((c) => `[${STATUS_META[c.status].word}] ${c.label}: ${c.detail}`),
    ];
    if (await copyText(lines.join("\n"), "Safety report copied to clipboard.")) {
      trackToolEvent("qr-safety-checker", "copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] text-[#17142B] antialiased selection:bg-[#EEEAFE]">
      <ToolJsonLd toolId="qr-safety-checker" />
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <ToolHero
          title="QR Safety Checker"
          subtitle="Paste the link a QR code points to and see the warning signs before you open it. The link is checked on your device and never visited."
        />

        <section className="relative z-10 pt-2 pb-16 md:pb-24">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10">
            <div className={`space-y-6 ${toolCardCls}`}>
              <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <p className="text-sm font-medium leading-relaxed text-amber-900">
                  <strong>Heuristics only — not a guarantee.</strong> This tool looks for common
                  phishing patterns in the link text. A clean result does not prove a site is safe,
                  and a flagged link is not automatically malicious. When in doubt, go to the
                  service through its official app or typed address instead of the QR link.
                </p>
              </div>

              <div>
                <label htmlFor="safety-url" className={labelCls}>
                  Link from the QR code *
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <ShieldCheck className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
                    <Input
                      id="safety-url"
                      type="text"
                      inputMode="url"
                      autoComplete="off"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleCheck();
                      }}
                      placeholder="Paste the full link here, e.g. https://example.com/offer"
                      aria-invalid={Boolean(inputError)}
                      aria-describedby={inputError ? "safety-url-error" : "safety-url-hint"}
                      className={`${pillInputCls} pl-12`}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleCheck}
                    disabled={!input.trim() || Boolean(inputError)}
                    className="h-12 shrink-0 rounded-xl bg-[#5738F5] px-7 text-sm font-extrabold text-white shadow-sm hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 disabled:opacity-50"
                  >
                    Check link
                  </Button>
                </div>
                {inputError ? (
                  <p id="safety-url-error" role="alert" className={errorCls}>
                    {inputError}
                  </p>
                ) : (
                  <p id="safety-url-hint" className={hintCls}>
                    Long-press or scan the QR with your camera app to preview its link, then paste
                    it here. Nothing you paste is uploaded or fetched.
                  </p>
                )}
              </div>

              {result ? (
                <div aria-live="polite" className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-black text-[#17142B]">
                      {flagged.length === 0
                        ? "No warning signs found in these checks"
                        : `${flagged.length} warning sign${flagged.length === 1 ? "" : "s"} found`}
                      {result.host ? (
                        <span className="font-bold text-[#6B6584]"> · host: {result.host}</span>
                      ) : null}
                    </h2>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex min-h-11 items-center gap-2 rounded-xl border border-[#DDD6FE] bg-white px-5 py-2.5 text-sm font-extrabold text-[#4328D9] outline-none transition hover:bg-[#EEEAFE]/60 focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? "Copied" : "Copy report"}
                    </button>
                  </div>

                  <ul className="space-y-3">
                    {result.checks.map((check) => {
                      const meta = STATUS_META[check.status];
                      const Icon = meta.Icon;
                      return (
                        <li
                          key={check.label}
                          className="flex gap-3 rounded-2xl border border-[#DDD6FE] bg-white px-5 py-4"
                        >
                          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.cls}`} />
                          <div>
                            <p className="text-sm font-extrabold text-[#17142B]">
                              {check.label}{" "}
                              <span
                                className={`text-xs font-black uppercase tracking-wide ${meta.cls}`}
                              >
                                · {meta.word}
                              </span>
                            </p>
                            <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
                              {check.detail}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <p className={hintCls}>
                    Reminder: these checks read the link text only. They cannot see where a redirect
                    ends up or what a page does after loading. Never enter OTPs, passwords, or
                    payment details on a page you reached from an unexpected QR code.
                  </p>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-[#DDD6FE] px-5 py-8 text-center text-sm font-medium text-[#6B6584]">
                  Paste a link and press “Check link” to see the checklist.
                </p>
              )}
            </div>

            <div className="mt-8 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-black text-[#17142B]">Frequently asked questions</h2>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    Does this tool visit the link I paste?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    No. The link is parsed as text in your browser and never fetched, resolved, or
                    uploaded. That is deliberate: checking a hostile link must not trigger it, and
                    shortener destinations stay hidden rather than being followed.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    The checker found nothing. Is the link safe?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Not necessarily. These are pattern checks, not a verdict — a brand-new phishing
                    site on a clean-looking domain can pass every one. If the QR came from an
                    unexpected message or a sticker over a real code, verify through the official
                    app or website instead.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger className="min-h-11 rounded-lg text-left text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/25">
                    What are the biggest QR scam red flags?
                  </AccordionTrigger>
                  <AccordionContent className="text-sm font-medium leading-relaxed text-[#4B4566]">
                    Being asked to scan to <em>receive</em> money (receiving never needs a PIN or
                    scan), KYC or account-blocked urgency, prize claims, and domains that mention a
                    bank or wallet brand without being its official domain. When money is involved,
                    stop and verify through the official app.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <ToolGuide toolId="qr-safety-checker" />
            <RelatedTools currentToolId="qr-safety-checker" />
            <QrSliceConversionCard toolContext="QR safety check" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
