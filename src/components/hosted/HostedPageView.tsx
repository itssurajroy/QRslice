import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Star,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { QrMotif } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  buildCalendarPayload,
  buildUpiPayload,
  buildVCardPayload,
  buildWifiPayload,
  downloadFile,
  generateQrPng,
} from "@/lib/qr-engine";
import { submitHostedForm } from "@/lib/hosted.functions";
import {
  HOSTED_LIST_TYPES,
  formatINR,
  type HostedItemRow,
  type PublicHostedPage,
} from "@/lib/hosted";
import { isPaid } from "@/lib/plans";
import { themeById } from "@/lib/themes";
import { isSafeUrl } from "@/lib/validation";

const cardCls =
  "rounded-2xl border border-page-fg/10 bg-page-card p-5 shadow-[0_12px_32px_-20px_rgba(23,20,43,0.35)] sm:p-6";
const inputCls =
  "h-12 rounded-xl border-page-fg/15 bg-white px-4 text-sm font-medium text-[#17142B] placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20";
const labelCls = "block text-sm font-extrabold text-page-fg";
const primaryBtn =
  "min-h-11 rounded-xl bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35 motion-safe:hover:-translate-y-px";
const outlineBtn =
  "min-h-11 rounded-xl border border-[#C9BFFB] bg-white px-5 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-safe:hover:-translate-y-px";

async function copyValue(value: string, message: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(message);
  } catch {
    toast.error("Copy failed in this browser. Please copy it manually.");
  }
}

/** Indian veg/non-veg mark: green or red dot inside a matching square. */
export function VegMark({ badge }: { badge: string }) {
  const kind = badge.toLowerCase();
  if (kind !== "veg" && kind !== "non-veg" && kind !== "egg") return null;
  const color = kind === "veg" ? "#15803D" : kind === "egg" ? "#B45309" : "#B91C1C";
  const label = kind === "veg" ? "Vegetarian" : kind === "egg" ? "Contains egg" : "Non-vegetarian";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-2 bg-white"
      style={{ borderColor: color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

function ListItems({ data }: { data: PublicHostedPage }) {
  const [query, setQuery] = useState("");
  const items = data.items;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [item.name, item.description, item.category].join(" ").toLowerCase().includes(q),
    );
  }, [items, query]);
  const groups = useMemo(() => {
    const map = new Map<string, HostedItemRow[]>();
    for (const item of filtered) {
      const key = item.category || "More";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [filtered]);
  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category).filter(Boolean))],
    [items],
  );
  const isMenu = data.page.type === "menu";
  const isOffers = data.page.type === "offers";

  if (items.length === 0) {
    return (
      <div role="status" className={`${cardCls} border-dashed py-10 text-center`}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#5738F5]">
          <Search className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-3 text-base font-extrabold tracking-tight text-page-fg">
          Nothing listed here yet
        </p>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-page-muted">
          This page is live, but its list is still being put together. Please check back soon.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={isMenu ? "Search the menu" : "Search"}
          aria-label={isMenu ? "Search the menu" : "Search this list"}
          className={`${inputCls} pl-11`}
        />
      </div>

      {categories.length > 1 && (
        <nav
          aria-label="Categories"
          className="sticky top-0 z-10 -mx-4 flex gap-2 overflow-x-auto overscroll-x-contain bg-white/85 px-4 py-2 backdrop-blur [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-1 sm:px-1"
        >
          {categories.map((category) => (
            <a
              key={category}
              href={`#cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className="min-h-11 shrink-0 rounded-full border border-[#DDD3FF] bg-white px-4 py-2.5 text-sm font-extrabold text-[#4328D9] shadow-sm transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
            >
              {category}
            </a>
          ))}
        </nav>
      )}

      {groups.length === 0 && (
        <div
          role="status"
          className="rounded-2xl border border-dashed border-[#C9BFFB] bg-white px-5 py-8 text-center"
        >
          <p className="text-base font-extrabold tracking-tight text-[#17142B]">
            No matches for “{query}”
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#4B4566]">
            Try a shorter word, or clear the search to see the full list.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-4 inline-flex min-h-11 items-center rounded-full border border-[#DDD3FF] bg-white px-5 text-sm font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
          >
            Clear search
          </button>
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {groups.map(([category, groupItems]) => (
          <section
            key={category}
            id={`cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            className={`${cardCls} scroll-mt-20`}
            aria-label={category}
          >
            <h2 className="text-lg font-black tracking-tight text-page-fg">{category}</h2>
            <ul className="mt-4 divide-y divide-page-fg/10">
              {groupItems.map((item) => {
                const code = typeof item.config.code === "string" ? item.config.code : "";
                const validUntil =
                  typeof item.config.validUntil === "string" ? item.config.validUntil : "";
                const terms = typeof item.config.terms === "string" ? item.config.terms : "";
                const duration =
                  typeof item.config.duration === "string" ? item.config.duration : "";
                return (
                  <li
                    key={item.id}
                    className={`py-3.5 first:pt-1 last:pb-0 ${item.available ? "" : "opacity-55"}`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isMenu && <VegMark badge={item.badge} />}
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold leading-snug text-page-fg">
                          {item.name}
                          {!item.available && (
                            <span className="ml-2 rounded-full bg-page-fg/10 px-2 py-0.5 align-middle text-[11px] font-extrabold uppercase tracking-wide text-page-muted">
                              Unavailable
                            </span>
                          )}
                          {!isMenu && item.badge && (
                            <span className="ml-2 rounded-full bg-[#EEEAFE] px-2 py-0.5 align-middle text-[11px] font-extrabold text-[#4328D9]">
                              {item.badge}
                            </span>
                          )}
                        </p>
                        {item.description && (
                          <p className="mt-1 text-sm leading-relaxed text-page-muted">
                            {item.description}
                          </p>
                        )}
                        {duration && (
                          <p className="mt-1 text-xs font-bold text-page-muted">{duration}</p>
                        )}
                        {isOffers && code && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <code className="rounded-lg border border-dashed border-[#C9BFFB] bg-[#F4F1FF] px-3 py-1.5 text-sm font-black tracking-wide text-[#4328D9]">
                              {code}
                            </code>
                            <button
                              type="button"
                              onClick={() => void copyValue(code, "Coupon code copied.")}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy code
                            </button>
                          </div>
                        )}
                        {isOffers && (validUntil || terms) && (
                          <p className="mt-1.5 text-xs font-medium text-page-muted">
                            {validUntil ? `Valid until ${validUntil}. ` : ""}
                            {terms}
                          </p>
                        )}
                      </div>
                      {(item.price_inr != null || item.price_label) && (
                        <p className="shrink-0 text-right font-black text-page-fg">
                          {item.price_label || formatINR(item.price_inr)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {typeof data.page.config.footerNote === "string" && data.page.config.footerNote && (
        <p className="text-center text-xs font-medium text-page-muted">
          {data.page.config.footerNote}
        </p>
      )}
    </div>
  );
}

function PayPage({ data, preview }: { data: PublicHostedPage; preview?: boolean }) {
  const config = data.page.config;
  const suggested = Array.isArray(config.suggestedAmounts)
    ? (config.suggestedAmounts as number[])
    : [];
  const [amount, setAmount] = useState(suggested[0] ? String(suggested[0]) : "");
  const [qr, setQr] = useState("");
  const payeeName =
    (typeof config.payeeName === "string" && config.payeeName) ||
    data.profile.display_name ||
    data.profile.username;
  const note = typeof config.note === "string" ? config.note : "";
  const amountValue = Number(amount);
  const validAmount = Number.isFinite(amountValue) && amountValue > 0 && amountValue <= 100000;
  const payload =
    data.upiId && validAmount
      ? buildUpiPayload({ upiId: data.upiId, name: payeeName, amount: amountValue, note })
      : data.upiId
        ? buildUpiPayload({ upiId: data.upiId, name: payeeName, note })
        : "";

  useEffect(() => {
    let alive = true;
    if (!payload) {
      setQr("");
      return;
    }
    generateQrPng(payload, { width: 512, margin: 2 })
      .then((url) => {
        if (alive) setQr(url);
      })
      .catch(() => {
        if (alive) setQr("");
      });
    return () => {
      alive = false;
    };
  }, [payload]);

  if (!data.upiId) {
    return (
      <div className={`${cardCls} text-center`}>
        <p className="font-extrabold text-page-fg">UPI payment is not set up yet</p>
        <p className="mt-2 text-sm leading-relaxed text-page-muted">
          {preview
            ? "Add your UPI ID in Profile settings, then this page will show your payment QR and pay button."
            : "The owner has not added a UPI ID yet. Please pay them the usual way."}
        </p>
      </div>
    );
  }

  const masked = data.upiId.replace(/^(.{2})[^@]*/, "$1•••");
  return (
    <div className={`${cardCls} mx-auto max-w-md text-center`}>
      <p className="text-sm font-bold text-page-muted">Paying</p>
      <p className="mt-1 text-xl font-black text-page-fg">{payeeName}</p>
      <p className="mt-1 text-xs font-semibold text-page-muted">UPI ID {masked}</p>

      <div className="mt-5 text-left">
        <label htmlFor="pay-amount" className={labelCls}>
          Amount (₹)
        </label>
        <Input
          id="pay-amount"
          type="number"
          inputMode="decimal"
          min={1}
          max={100000}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Enter amount"
          className={`${inputCls} mt-2 text-center text-lg font-black`}
        />
        {suggested.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {suggested.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(String(value))}
                aria-pressed={amount === String(value)}
                className={`min-h-11 rounded-full px-4 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                  amount === String(value)
                    ? "bg-[#5738F5] text-white"
                    : "border border-[#DDD3FF] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
                }`}
              >
                {formatINR(value)}
              </button>
            ))}
          </div>
        )}
      </div>

      {qr && (
        <img
          src={qr}
          alt={`UPI payment QR for ${payeeName}`}
          width={512}
          height={512}
          className="mx-auto mt-5 h-56 w-56 rounded-2xl border border-page-fg/10 bg-white p-2"
        />
      )}
      <p className="mt-3 text-xs font-medium text-page-muted">
        Scan with any UPI app, or tap below on this phone.
      </p>
      <a
        href={preview ? undefined : payload}
        aria-disabled={preview || !validAmount}
        onClick={(event) => {
          if (preview || !validAmount) event.preventDefault();
        }}
        className={`${primaryBtn} mt-4 flex w-full items-center justify-center ${
          validAmount ? "" : "pointer-events-none opacity-50"
        }`}
      >
        {validAmount ? `Pay ${formatINR(amountValue)} via UPI` : "Enter an amount to pay"}
      </a>
      <p className="mt-4 text-xs leading-relaxed text-page-muted">
        Payment goes directly from your UPI app to {payeeName}. QRslice charges 0% fee and never
        holds your money. Always confirm the name in your UPI app before paying.
      </p>
    </div>
  );
}

function ContactPage({ data }: { data: PublicHostedPage }) {
  const c = data.page.config;
  const get = (key: string) => (typeof c[key] === "string" ? (c[key] as string) : "");
  const name = get("name") || data.profile.display_name || data.profile.username;
  const phone = get("phone");
  const whatsapp = get("whatsapp").replace(/[^0-9]/g, "");
  const email = get("email");
  const website = get("website");
  const downloadVcf = () => {
    const [firstName, ...rest] = name.split(/\s+/);
    const vcf = buildVCardPayload({
      firstName: firstName || name,
      lastName: rest.join(" "),
      organization: get("organization"),
      title: get("role"),
      phone,
      email,
      website,
      street: get("address"),
    });
    downloadFile(`${data.profile.username}-contact.vcf`, vcf, "text/vcard");
    toast.success("Contact card downloaded.");
  };
  const actions = [
    phone && {
      label: "Call",
      href: `tel:${phone.replace(/[^+0-9]/g, "")}`,
      icon: Phone,
      external: false,
    },
    whatsapp && {
      label: "WhatsApp",
      href: `https://wa.me/${whatsapp}`,
      icon: MessageCircle,
      external: true,
    },
    email && { label: "Email", href: `mailto:${email}`, icon: Mail, external: false },
    website && isSafeUrl(website)
      ? { label: "Website", href: website, icon: ExternalLink, external: true }
      : null,
  ].filter(Boolean) as {
    label: string;
    href: string;
    icon: typeof Phone;
    external: boolean;
  }[];

  return (
    <div className={`${cardCls} mx-auto max-w-md text-center`}>
      {data.profile.avatar_url ? (
        <img
          src={data.profile.avatar_url}
          alt=""
          className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-[#EEEAFE]"
        />
      ) : (
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#5738F5] text-2xl font-black text-white">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <h2 className="mt-4 text-2xl font-black tracking-tight text-page-fg">{name}</h2>
      {(get("role") || get("organization")) && (
        <p className="mt-1 text-sm font-semibold text-page-muted">
          {[get("role"), get("organization")].filter(Boolean).join(" · ")}
        </p>
      )}
      {get("address") && (
        <p className="mt-3 flex items-start justify-center gap-1.5 text-sm text-page-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{get("address")}</span>
        </p>
      )}
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        {actions.map((action) => (
          <a
            key={action.label}
            href={action.href}
            {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${outlineBtn} flex items-center justify-center gap-2`}
          >
            <action.icon className="h-4 w-4" aria-hidden="true" />
            {action.label}
          </a>
        ))}
      </div>
      <button
        type="button"
        onClick={downloadVcf}
        className={`${primaryBtn} mt-3 flex w-full items-center justify-center gap-2`}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Save contact (.vcf)
      </button>
    </div>
  );
}

function WifiPage({ data }: { data: PublicHostedPage }) {
  const c = data.page.config;
  const ssid = typeof c.ssid === "string" ? c.ssid : "";
  const password = typeof c.password === "string" ? c.password : "";
  const security = typeof c.security === "string" ? c.security : "WPA";
  const [qr, setQr] = useState("");
  const payload = ssid
    ? buildWifiPayload({
        ssid,
        password: password || undefined,
        security: security === "nopass" ? "nopass" : security === "WEP" ? "WEP" : "WPA",
        hidden: c.hidden === true,
      })
    : "";
  const canScan = Boolean(ssid && (password || security === "nopass"));

  useEffect(() => {
    let alive = true;
    if (!canScan) {
      setQr("");
      return;
    }
    generateQrPng(payload, { width: 512, margin: 2 })
      .then((url) => {
        if (alive) setQr(url);
      })
      .catch(() => {
        if (alive) setQr("");
      });
    return () => {
      alive = false;
    };
  }, [payload, canScan]);

  return (
    <div className={`${cardCls} mx-auto max-w-md text-center`}>
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#5738F5]">
        <Wifi className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-bold text-page-muted">Network name</p>
      <p className="mt-1 break-all text-xl font-black text-page-fg">{ssid || "Not set up yet"}</p>
      {ssid && (
        <button
          type="button"
          onClick={() => void copyValue(ssid, "Network name copied.")}
          className={`${outlineBtn} mt-3 inline-flex items-center gap-2`}
        >
          <Copy className="h-4 w-4" aria-hidden="true" /> Copy network name
        </button>
      )}
      {password ? (
        <>
          <p className="mt-6 text-sm font-bold text-page-muted">Password</p>
          <p className="mt-1 break-all font-mono text-lg font-bold text-page-fg">{password}</p>
          <button
            type="button"
            onClick={() => void copyValue(password, "WiFi password copied.")}
            className={`${primaryBtn} mt-3 inline-flex items-center gap-2`}
          >
            <Copy className="h-4 w-4" aria-hidden="true" /> Copy password
          </button>
        </>
      ) : (
        ssid &&
        security !== "nopass" && (
          <p className="mt-5 rounded-xl bg-[#F4F1FF] px-4 py-3 text-sm font-semibold text-[#4B4566]">
            The password is not published on this page. Please ask the staff for it.
          </p>
        )
      )}
      {qr && (
        <>
          <img
            src={qr}
            alt={`WiFi QR for ${ssid}`}
            width={512}
            height={512}
            className="mx-auto mt-6 h-52 w-52 rounded-2xl border border-page-fg/10 bg-white p-2"
          />
          <p className="mt-2 text-xs font-medium text-page-muted">
            Point your camera at the code to join.
          </p>
        </>
      )}
    </div>
  );
}

function EventPage({ data }: { data: PublicHostedPage }) {
  const c = data.page.config;
  const get = (key: string) => (typeof c[key] === "string" ? (c[key] as string) : "");
  const startsAt = get("startsAt");
  const endsAt = get("endsAt");
  const format = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
  };
  const downloadIcs = () => {
    const ics = buildCalendarPayload({
      title: data.page.title || "Event",
      start: startsAt,
      end: endsAt || startsAt,
      location: get("venue"),
      description: data.page.description,
    });
    if (!ics) {
      toast.error("Event dates are not set correctly.");
      return;
    }
    downloadFile(`${data.profile.username}-event.ics`, ics, "text/calendar");
    toast.success("Calendar file downloaded.");
  };
  return (
    <div className={`${cardCls} mx-auto max-w-xl`}>
      {get("hostName") && (
        <p className="text-sm font-bold text-page-muted">Hosted by {get("hostName")}</p>
      )}
      {startsAt && (
        <p className="mt-2 text-lg font-black text-page-fg">
          {format(startsAt)}
          {endsAt && format(endsAt) ? ` – ${format(endsAt)}` : ""}
        </p>
      )}
      {get("venue") && (
        <p className="mt-3 flex items-start gap-2 text-sm font-semibold text-page-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{get("venue")}</span>
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={downloadIcs}
          className={`${primaryBtn} inline-flex items-center gap-2`}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" /> Add to calendar
        </button>
        {get("locationUrl") && isSafeUrl(get("locationUrl")) && (
          <a
            href={get("locationUrl")}
            target="_blank"
            rel="noopener noreferrer"
            className={`${outlineBtn} inline-flex items-center gap-2`}
          >
            <MapPin className="h-4 w-4" aria-hidden="true" /> Open location
          </a>
        )}
      </div>
    </div>
  );
}

function FormPage({ data, preview }: { data: PublicHostedPage; preview?: boolean }) {
  const isBook = data.page.type === "book";
  const services = Array.isArray(data.page.config.services)
    ? (data.page.config.services as string[])
    : [];
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [service, setService] = useState(services[0] ?? "");
  const [preferredAt, setPreferredAt] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (preview || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await submitHostedForm({
        data: {
          username: data.profile.username,
          type: data.page.type,
          name,
          contact,
          rating: isBook ? null : rating || null,
          service,
          preferredAt,
          message,
          website,
        },
      });
      setResult(response);
      if (response.ok) {
        setRating(0);
        setMessage("");
      }
    } catch {
      setResult({ ok: false, message: "Something went wrong. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardCls} mx-auto max-w-xl space-y-4`}>
      {typeof data.page.config.prompt === "string" && data.page.config.prompt && (
        <p className="text-sm font-semibold leading-relaxed text-page-muted">
          {data.page.config.prompt}
        </p>
      )}
      {!isBook && (
        <fieldset>
          <legend className={labelCls}>Your rating</legend>
          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`${value} star${value > 1 ? "s" : ""}`}
                aria-pressed={rating === value}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DDD3FF] bg-white transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
              >
                <Star
                  className={`h-5 w-5 ${value <= rating ? "fill-[#5738F5] text-[#5738F5]" : "text-[#C9BFFB]"}`}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="hosted-name" className={labelCls}>
          Your name{isBook ? "" : " (optional)"}
        </label>
        <Input
          id="hosted-name"
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 120))}
          autoComplete="name"
          required={isBook}
          className={`${inputCls} mt-2`}
        />
      </div>
      {(isBook || data.page.config.askContact === true) && (
        <div>
          <label htmlFor="hosted-contact" className={labelCls}>
            Phone or email{isBook ? "" : " (optional)"}
          </label>
          <Input
            id="hosted-contact"
            value={contact}
            onChange={(event) => setContact(event.target.value.slice(0, 160))}
            autoComplete="tel"
            required={isBook}
            className={`${inputCls} mt-2`}
          />
        </div>
      )}
      {isBook && services.length > 0 && (
        <div>
          <label htmlFor="hosted-service" className={labelCls}>
            Service
          </label>
          <select
            id="hosted-service"
            value={service}
            onChange={(event) => setService(event.target.value)}
            className={`${inputCls} mt-2 w-full`}
          >
            {services.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      )}
      {isBook && (
        <div>
          <label htmlFor="hosted-when" className={labelCls}>
            Preferred date and time
          </label>
          <Input
            id="hosted-when"
            type="datetime-local"
            value={preferredAt}
            onChange={(event) => setPreferredAt(event.target.value)}
            className={`${inputCls} mt-2`}
          />
          <p className="mt-1.5 text-xs font-medium text-page-muted">
            This sends a request. Your appointment is confirmed only when they contact you back.
          </p>
        </div>
      )}
      <div>
        <label htmlFor="hosted-message" className={labelCls}>
          {isBook ? "Anything they should know? (optional)" : "Your feedback"}
        </label>
        <Textarea
          id="hosted-message"
          value={message}
          onChange={(event) => setMessage(event.target.value.slice(0, 2000))}
          rows={4}
          className="mt-2 rounded-xl border-page-fg/15 bg-white px-4 py-3 text-sm font-medium text-[#17142B] placeholder:text-[#6B6584] focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/20"
        />
      </div>
      {/* Honeypot: hidden from people, filled by naive bots. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
      >
        <label htmlFor="hosted-website">Website</label>
        <input
          id="hosted-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-bold ${
            result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {result.ok && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
          {result.message}
        </p>
      )}
      <Button
        type="submit"
        disabled={busy || preview}
        className={`${primaryBtn} w-full disabled:opacity-50`}
      >
        {preview
          ? "Preview only — form is live on the published page"
          : busy
            ? "Sending…"
            : isBook
              ? "Send booking request"
              : "Send feedback"}
      </Button>
    </form>
  );
}

export function HostedPageView({
  data,
  preview = false,
}: {
  data: PublicHostedPage;
  preview?: boolean;
}) {
  const themeDef = themeById(data.profile.theme);
  const theme = themeDef && (!themeDef.pro || isPaid(data.profile.plan)) ? themeDef.id : "violet";
  const title = data.page.title || data.profile.display_name || data.profile.username;

  return (
    <div
      className={`theme-${theme} page-theme-surface min-h-dvh w-full text-page-fg antialiased [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif]`}
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-[max(3.5rem,env(safe-area-inset-bottom))] pt-8 sm:px-6 lg:px-10 lg:pt-12">
        <header className="mx-auto max-w-3xl text-center">
          <Link
            to="/$username"
            params={{ username: data.profile.username }}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-white/80 py-1.5 pl-1.5 pr-4 text-sm font-extrabold text-[#17142B] shadow-sm ring-1 ring-page-fg/10 transition hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
          >
            {data.profile.avatar_url ? (
              <img
                src={data.profile.avatar_url}
                alt=""
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5738F5] text-xs font-black text-white">
                {(data.profile.display_name || data.profile.username).charAt(0).toUpperCase()}
              </span>
            )}
            {data.profile.display_name || `@${data.profile.username}`}
          </Link>
          <h1 className="mt-5 text-balance text-3xl font-black tracking-tight sm:text-4xl">
            {title}
          </h1>
          {data.page.description && (
            <p className="mx-auto mt-3 max-w-xl text-pretty text-sm font-medium leading-relaxed text-page-muted sm:text-base">
              {data.page.description}
            </p>
          )}
          {preview && !data.page.published && (
            <p className="mx-auto mt-4 w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
              Draft preview — not live yet
            </p>
          )}
        </header>

        <div className="mx-auto mt-8 max-w-5xl">
          {HOSTED_LIST_TYPES.includes(data.page.type) ? (
            <ListItems data={data} />
          ) : data.page.type === "pay" ? (
            <PayPage data={data} preview={preview} />
          ) : data.page.type === "contact" ? (
            <ContactPage data={data} />
          ) : data.page.type === "wifi" ? (
            <WifiPage data={data} />
          ) : data.page.type === "event" ? (
            <EventPage data={data} />
          ) : (
            <FormPage data={data} preview={preview} />
          )}
        </div>

        {data.showBranding && (
          <footer className="mt-10 flex justify-center">
            <a
              href="/sign-up?ref=hosted_page"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-page-fg/10 bg-white/80 px-4 py-2 text-xs font-bold text-page-muted shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
            >
              <Logo variant="icon" size="xs" link={false} />
              Made with <span className="font-black text-page-fg">QRslice</span>
            </a>
          </footer>
        )}
      </div>
    </div>
  );
}

export function HostedSetupNotice({ username }: { username: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F4F1FF] px-4 py-10 [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif]">
      <div className="w-full max-w-md rounded-3xl border border-[#DDD3FF] bg-white p-6 text-center shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)] sm:p-8">
        <div className="mx-auto mb-5 w-fit rounded-3xl border border-[#E4DEFF] bg-[#F7F5FF] p-3">
          <QrMotif className="h-20 w-20" />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-[#17142B]">Page being set up</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B4566]">
          This QRslice page is not live yet. Please check back shortly, or visit the profile
          instead.
        </p>
        <Link
          to="/$username"
          params={{ username }}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
        >
          View profile
        </Link>
      </div>
    </main>
  );
}
