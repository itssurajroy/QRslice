/**
 * Site settings: the single source of truth for everything the owner can
 * manage from Admin > Integrations & Site without touching code.
 *
 * Storage: public.site_settings (one row per section, jsonb value) and
 * public.site_content (legal pages + guides). See migration
 * 0019_site_settings.sql. Every section has a hardcoded default below that
 * mirrors the values previously baked into the codebase, so the site renders
 * exactly as before when the table is empty or the migration is pending.
 *
 * Security model:
 * - Sections marked public contain only values that are served to every
 *   visitor anyway (analytics/ad IDs, script URLs, display prices). They
 *   hold no secrets, ever. Public read lets the server build a dynamic CSP
 *   and ads.txt from the enabled vendors only.
 * - Private sections (email templates) are admin-read/write only via RLS
 *   and are never returned by the public server function.
 * - Writes go through an admin-checked server function that re-validates
 *   every field with the validators in this file and writes an audit log
 *   entry (who / when / which fields changed). RLS is the second wall:
 *   only has_role(uid, 'admin') may INSERT/UPDATE/DELETE.
 * - Custom script slots are XSS-equivalent by design. They therefore accept
 *   only https script URLs on the vendor allowlist below, never inline
 *   code, never arbitrary hosts. Anything else is rejected on save and
 *   again at render time.
 */

export type AdPlacement = "tools-directory" | "tool-page" | "homepage" | "hosted-pages";
export type PlanId = "free" | "pro" | "business";

export interface IntegrationsSettings {
  ga4MeasurementId: string;
  gtmId: string;
  searchConsoleToken: string;
  adsensePublisherId: string;
  /** Extra ads.txt lines, one per line, exactly as the vendor provides. */
  adsTxtExtraLines: string;
  ezoicEnabled: boolean;
  /** Ezoic account / site identifier as shown in the Ezoic dashboard. */
  ezoicId: string;
  mediavineId: string;
  monumetricId: string;
  /** Allowlisted https script URLs only. Empty = off. */
  customHeadScripts: string[];
  customBodyScripts: string[];
  ads: {
    placements: Record<AdPlacement, boolean>;
    /** Per-plan ad visibility. Paid plans default to no ads. */
    showForPlans: Record<PlanId, boolean>;
    /** Optional AdSense ad-unit slot IDs per placement. */
    slotIds: Partial<Record<AdPlacement, string>>;
  };
}

export interface SiteSettings {
  siteName: string;
  /** Logo image URL. Empty = built-in QRslice SVG logo. */
  logoUrl: string;
  supportEmail: string;
  announcement: { enabled: boolean; text: string; linkUrl: string; linkLabel: string };
  maintenance: { enabled: boolean; message: string };
  seo: { defaultTitle: string; defaultDescription: string; ogImageUrl: string };
  socials: { instagram: string; youtube: string; x: string; linkedin: string; facebook: string };
}

export interface PlanDisplay {
  name: string;
  monthlyInr: number;
  annualInr: number;
  tagline: string;
  features: string[];
}

export interface PlansSettings {
  /** Display only. Actual charges come from Razorpay plan IDs in env. */
  plans: Record<PlanId, PlanDisplay>;
  features: {
    toolsEnabled: boolean;
    hostedPagesEnabled: boolean;
    adsEnabled: boolean;
    signupsEnabled: boolean;
  };
}

export interface EmailTemplate {
  subject: string;
  body: string;
}

export interface EmailSettings {
  fromName: string;
  replyTo: string;
  templates: Record<string, EmailTemplate>;
}

export interface AllSiteSettings {
  integrations: IntegrationsSettings;
  site: SiteSettings;
  plans: PlansSettings;
  email: EmailSettings;
}

export type SettingsSection = keyof AllSiteSettings;

export const PUBLIC_SECTIONS: SettingsSection[] = ["integrations", "site", "plans"];

export const DEFAULT_SETTINGS: AllSiteSettings = {
  integrations: {
    ga4MeasurementId: "G-Z70SFP9V8H",
    gtmId: "",
    searchConsoleToken: "",
    adsensePublisherId: "ca-pub-2551092406628412",
    adsTxtExtraLines: "",
    ezoicEnabled: false,
    ezoicId: "",
    mediavineId: "",
    monumetricId: "",
    customHeadScripts: [],
    customBodyScripts: [],
    ads: {
      placements: {
        "tools-directory": true,
        "tool-page": true,
        homepage: false,
        "hosted-pages": false,
      },
      showForPlans: { free: true, pro: false, business: false },
      slotIds: {},
    },
  },
  site: {
    siteName: "QRslice",
    logoUrl: "",
    supportEmail: "",
    announcement: { enabled: false, text: "", linkUrl: "", linkLabel: "" },
    maintenance: {
      enabled: false,
      message: "QRslice is briefly down for maintenance. Back shortly.",
    },
    seo: {
      defaultTitle: "QRslice — One link. Everything you are.",
      defaultDescription: "Share your links, videos and UPI payments from one fast page.",
      ogImageUrl: "https://qrslice.com/og-image.png",
    },
    socials: { instagram: "", youtube: "", x: "", linkedin: "", facebook: "" },
  },
  plans: {
    plans: {
      free: {
        name: "Free",
        monthlyInr: 0,
        annualInr: 0,
        tagline: "Permanently free",
        features: [
          "1 public creator page",
          "Up to 100 links",
          "12 classic themes",
          "Basic view & click counts",
          "UPI payment block + WhatsApp button",
          "Standard 512px page QR + PNG download",
          "Hosted menu, services, pay & more pages (1 per type, 30 items)",
        ],
      },
      pro: {
        name: "Pro",
        monthlyInr: 149,
        annualInr: 1430,
        tagline: "Everything in Free, plus:",
        features: [
          "All 18 themes + custom background color",
          "Full analytics with charts & CSV export",
          "Email lead capture block & CSV export",
          "Media kit generator & brand rates",
          "Remove QRslice branding",
          "High-res QR export & custom QR colors",
          "Unlimited hosted pages & items, 300 DPI standee exports",
        ],
      },
      business: {
        name: "Business",
        monthlyInr: 299,
        annualInr: 2870,
        tagline: "Everything in Pro, plus:",
        features: [
          "Custom domain support (yourdomain.com)",
          "Up to 3 creator pages",
          "Email support",
          "Countdown timer block",
          "Dynamic short links & redirect rules",
        ],
      },
    },
    features: {
      toolsEnabled: true,
      hostedPagesEnabled: true,
      adsEnabled: true,
      signupsEnabled: true,
    },
  },
  email: {
    fromName: "QRslice",
    replyTo: "",
    templates: {
      welcome: {
        subject: "Welcome to {{site_name}}",
        body: "Hi {{name}},\n\nYour {{site_name}} page is live at {{page_url}}.\n\nShare your QR code anywhere and watch the scans come in.\n\n— Team {{site_name}}",
      },
      password_reset: {
        subject: "Reset your {{site_name}} password",
        body: "Hi {{name}},\n\nUse this link to reset your password: {{reset_url}}\n\nIf you did not ask for this, ignore this email.",
      },
      payment_receipt: {
        subject: "Your {{site_name}} {{plan}} receipt",
        body: "Hi {{name}},\n\nPayment received: {{amount}} for {{plan}} ({{cycle}}).\nInvoice: {{invoice_url}}\n\nThank you for supporting {{site_name}}.",
      },
      support_reply: {
        subject: "Re: {{ticket_subject}}",
        body: "Hi {{name}},\n\n{{reply_body}}\n\n— {{site_name}} Support",
      },
    },
  },
};

/* ------------------------------------------------------------------ */
/* Vendor allowlist for custom script slots + dynamic CSP              */
/* ------------------------------------------------------------------ */

/**
 * Hosts a custom script URL may point at. Deliberately short: the ad and
 * analytics vendors the owner actually asked for. Adding a host is a code
 * change on purpose — that is the point of an allowlist.
 */
export const SCRIPT_HOST_ALLOWLIST = [
  "www.googletagmanager.com",
  "www.google-analytics.com",
  "pagead2.googlesyndication.com",
  "www.ezojs.com",
  "scripts.ezoic.net",
  "scripts.mediavine.com",
  "ads.mediavine.com",
  "d1r1fc3l1bmsr9.cloudfront.net",
  "ads.monumetric.com",
] as const;

export function isAllowlistedScriptUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return (
      url.protocol === "https:" &&
      (SCRIPT_HOST_ALLOWLIST as readonly string[]).includes(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

/** CSP source expressions each enabled vendor needs, keyed by vendor. */
export const VENDOR_CSP: Record<
  string,
  { script: string[]; connect: string[]; frame: string[]; img: string[]; style: string[] }
> = {
  ga4: {
    script: ["https://www.googletagmanager.com"],
    connect: [
      "https://www.google-analytics.com",
      "https://*.google-analytics.com",
      "https://analytics.google.com",
      "https://*.analytics.google.com",
      "https://www.google.com",
      "https://www.googletagmanager.com",
    ],
    frame: [],
    img: ["https://www.google-analytics.com", "https://www.googletagmanager.com"],
    style: [],
  },
  gtm: {
    script: ["https://www.googletagmanager.com"],
    connect: ["https://www.googletagmanager.com"],
    frame: ["https://www.googletagmanager.com"],
    img: ["https://www.googletagmanager.com"],
    style: [],
  },
  adsense: {
    script: [
      "https://pagead2.googlesyndication.com",
      "https://partner.googleadservices.com",
      "https://tpc.googlesyndication.com",
      "https://www.googletagservices.com",
    ],
    connect: ["https://pagead2.googlesyndication.com", "https://googleads.g.doubleclick.net"],
    frame: [
      "https://googleads.g.doubleclick.net",
      "https://tpc.googlesyndication.com",
      "https://www.google.com",
    ],
    img: ["https://pagead2.googlesyndication.com", "https://googleads.g.doubleclick.net"],
    style: [],
  },
  ezoic: {
    script: ["https://www.ezojs.com", "https://scripts.ezoic.net"],
    connect: ["https://scripts.ezoic.net", "https://www.ezojs.com"],
    frame: ["https://www.ezojs.com"],
    img: ["https://www.ezojs.com"],
    style: ["https://www.ezojs.com"],
  },
  mediavine: {
    script: ["https://scripts.mediavine.com", "https://ads.mediavine.com"],
    connect: ["https://scripts.mediavine.com"],
    frame: ["https://ads.mediavine.com"],
    img: ["https://ads.mediavine.com"],
    style: [],
  },
  monumetric: {
    script: ["https://ads.monumetric.com", "https://d1r1fc3l1bmsr9.cloudfront.net"],
    connect: ["https://ads.monumetric.com"],
    frame: ["https://ads.monumetric.com"],
    img: ["https://ads.monumetric.com"],
    style: [],
  },
};

export function enabledVendors(s: IntegrationsSettings): string[] {
  const vendors: string[] = [];
  if (s.ga4MeasurementId) vendors.push("ga4");
  if (s.gtmId) vendors.push("gtm");
  if (s.adsensePublisherId) vendors.push("adsense");
  if (s.ezoicEnabled && s.ezoicId) vendors.push("ezoic");
  if (s.mediavineId) vendors.push("mediavine");
  if (s.monumetricId) vendors.push("monumetric");
  return vendors;
}

/* ------------------------------------------------------------------ */
/* Validation — run on save (server) and inline in the admin UI       */
/* ------------------------------------------------------------------ */

export const ID_PATTERNS = {
  ga4: /^G-[A-Z0-9]{6,20}$/,
  gtm: /^GTM-[A-Z0-9]{5,12}$/,
  adsense: /^ca-pub-\d{10,20}$/,
  searchConsole: /^[A-Za-z0-9_-]{16,128}$/,
  genericVendorId: /^[A-Za-z0-9_-]{2,80}$/,
  slotId: /^\d{6,20}$/,
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

function isSafeLink(raw: string): boolean {
  const v = raw.trim();
  return v.startsWith("/") && !v.startsWith("//") ? true : isHttpsUrl(v);
}

export type ValidationErrors = Record<string, string>;

export function validateIntegrations(s: IntegrationsSettings): ValidationErrors {
  const e: ValidationErrors = {};
  if (s.ga4MeasurementId && !ID_PATTERNS.ga4.test(s.ga4MeasurementId.trim()))
    e.ga4MeasurementId = "Must look like G-XXXXXXXXXX (GA4 Admin > Data Streams).";
  if (s.gtmId && !ID_PATTERNS.gtm.test(s.gtmId.trim())) e.gtmId = "Must look like GTM-XXXXXXX.";
  if (s.searchConsoleToken && !ID_PATTERNS.searchConsole.test(s.searchConsoleToken.trim()))
    e.searchConsoleToken =
      "Paste only the token from the google-site-verification meta tag, not the whole tag.";
  if (s.adsensePublisherId && !ID_PATTERNS.adsense.test(s.adsensePublisherId.trim()))
    e.adsensePublisherId = "Must look like ca-pub- followed by digits, from your AdSense account.";
  if (s.ezoicId && !ID_PATTERNS.genericVendorId.test(s.ezoicId.trim()))
    e.ezoicId = "Letters, digits, dash and underscore only.";
  if (s.mediavineId && !ID_PATTERNS.genericVendorId.test(s.mediavineId.trim()))
    e.mediavineId = "Letters, digits, dash and underscore only.";
  if (s.monumetricId && !ID_PATTERNS.genericVendorId.test(s.monumetricId.trim()))
    e.monumetricId = "Letters, digits, dash and underscore only.";
  for (const line of s.adsTxtExtraLines
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)) {
    if (line.startsWith("#")) continue;
    if (
      !/^[a-z0-9.-]+\.[a-z]{2,}\s*,\s*[^,\s]+\s*,\s*(DIRECT|RESELLER)(\s*,\s*[A-Za-z0-9]+)?$/i.test(
        line,
      )
    ) {
      e.adsTxtExtraLines = `Not a valid ads.txt line: "${line.slice(0, 60)}". Expected: domain, seller-id, DIRECT|RESELLER[, cert-id].`;
      break;
    }
  }
  for (const [field, urls] of [
    ["customHeadScripts", s.customHeadScripts],
    ["customBodyScripts", s.customBodyScripts],
  ] as const) {
    const bad = urls
      .map((u) => u.trim())
      .filter(Boolean)
      .find((u) => !isAllowlistedScriptUrl(u));
    if (bad)
      e[field] =
        `"${bad.slice(0, 80)}" is not an https URL on the vendor allowlist (${SCRIPT_HOST_ALLOWLIST.join(", ")}). Inline code is never accepted.`;
  }
  for (const [placement, slot] of Object.entries(s.ads.slotIds)) {
    if (slot && !ID_PATTERNS.slotId.test(slot.trim()))
      e[`slot-${placement}`] = "Ad unit slot IDs are digits only.";
  }
  return e;
}

export function validateSite(s: SiteSettings): ValidationErrors {
  const e: ValidationErrors = {};
  if (!s.siteName.trim() || s.siteName.length > 60) e.siteName = "Required, up to 60 characters.";
  if (s.logoUrl && !isHttpsUrl(s.logoUrl) && !s.logoUrl.startsWith("/"))
    e.logoUrl = "Must be an https URL or a site path like /logo.png.";
  if (s.supportEmail && !EMAIL_RE.test(s.supportEmail.trim()))
    e.supportEmail = "Enter a valid email address.";
  if (s.announcement.enabled && !s.announcement.text.trim())
    e.announcementText = "Announcement is on but the text is empty.";
  if (s.announcement.linkUrl && !isSafeLink(s.announcement.linkUrl))
    e.announcementLink = "Must be an https URL or a site path.";
  if (s.seo.defaultTitle.length > 120) e.seoTitle = "Keep the default title under 120 characters.";
  if (s.seo.defaultDescription.length > 300)
    e.seoDescription = "Keep the default description under 300 characters.";
  if (s.seo.ogImageUrl && !isHttpsUrl(s.seo.ogImageUrl)) e.ogImageUrl = "Must be an https URL.";
  for (const [key, url] of Object.entries(s.socials)) {
    if (url && !isHttpsUrl(url)) e[`social-${key}`] = "Must be an https URL.";
  }
  return e;
}

export function validatePlans(s: PlansSettings): ValidationErrors {
  const e: ValidationErrors = {};
  for (const plan of ["free", "pro", "business"] as PlanId[]) {
    const p = s.plans[plan];
    if (!p.name.trim()) e[`plan-${plan}-name`] = "Plan name is required.";
    for (const [field, value] of [
      ["monthlyInr", p.monthlyInr],
      ["annualInr", p.annualInr],
    ] as const) {
      if (!Number.isFinite(value) || value < 0 || value > 100000 || !Number.isInteger(value))
        e[`plan-${plan}-${field}`] = "Whole rupees, 0 to 100000.";
    }
    if (p.features.length > 20 || p.features.some((f) => f.length > 160))
      e[`plan-${plan}-features`] = "Up to 20 features, 160 characters each.";
  }
  return e;
}

export function validateEmail(s: EmailSettings): ValidationErrors {
  const e: ValidationErrors = {};
  if (s.replyTo && !EMAIL_RE.test(s.replyTo.trim())) e.replyTo = "Enter a valid email address.";
  for (const [key, t] of Object.entries(s.templates)) {
    if (!t.subject.trim() || t.subject.length > 200)
      e[`template-${key}-subject`] = "Subject required, up to 200 characters.";
    if (!t.body.trim() || t.body.length > 20000)
      e[`template-${key}-body`] = "Body required, up to 20000 characters.";
    if (/<\s*(script|iframe|object|embed)/i.test(t.body))
      e[`template-${key}-body`] = "Scripts and embeds are not allowed in email templates.";
  }
  return e;
}

export function validateSection(section: SettingsSection, value: unknown): ValidationErrors {
  switch (section) {
    case "integrations":
      return validateIntegrations(value as IntegrationsSettings);
    case "site":
      return validateSite(value as SiteSettings);
    case "plans":
      return validatePlans(value as PlansSettings);
    case "email":
      return validateEmail(value as EmailSettings);
  }
}

/* ------------------------------------------------------------------ */
/* Merging stored rows over defaults (tolerates partial/old shapes)    */
/* ------------------------------------------------------------------ */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function mergeSettings(stored: Partial<Record<SettingsSection, unknown>>): AllSiteSettings {
  const out = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, unknown>;
  for (const section of Object.keys(DEFAULT_SETTINGS) as SettingsSection[]) {
    const value = stored[section];
    if (isRecord(value)) out[section] = deepMerge(out[section], value);
  }
  return out as unknown as AllSiteSettings;
}

function deepMerge(base: unknown, patch: unknown): unknown {
  if (Array.isArray(patch)) return patch;
  if (!isRecord(base) || !isRecord(patch)) return patch ?? base;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    out[key] = key in base ? deepMerge(base[key], value) : value;
  }
  return out;
}

/** Trim IDs and drop blank script URLs before persisting or rendering. */
export function normalizeIntegrations(s: IntegrationsSettings): IntegrationsSettings {
  const trim = (v: string) => v.trim();
  return {
    ...s,
    ga4MeasurementId: trim(s.ga4MeasurementId).toUpperCase(),
    gtmId: trim(s.gtmId).toUpperCase(),
    searchConsoleToken: trim(s.searchConsoleToken),
    adsensePublisherId: trim(s.adsensePublisherId).toLowerCase(),
    ezoicId: trim(s.ezoicId),
    mediavineId: trim(s.mediavineId),
    monumetricId: trim(s.monumetricId),
    customHeadScripts: s.customHeadScripts.map(trim).filter(Boolean),
    customBodyScripts: s.customBodyScripts.map(trim).filter(Boolean),
  };
}

/* ------------------------------------------------------------------ */
/* ads.txt                                                             */
/* ------------------------------------------------------------------ */

export function buildAdsTxt(s: IntegrationsSettings): string {
  const lines: string[] = [];
  if (s.adsensePublisherId) {
    // AdSense seller line: pub- id without the ca- prefix, Google's cert id.
    const pub = s.adsensePublisherId.replace(/^ca-/, "");
    lines.push(`google.com, ${pub}, DIRECT, f08c47fec0942fa0`);
  }
  for (const line of s.adsTxtExtraLines
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)) {
    if (!lines.includes(line)) lines.push(line);
  }
  if (lines.length === 0) {
    return [
      "# QRslice ads.txt",
      "# No advertising seller is authorized yet. Add your AdSense publisher",
      "# ID in Admin > Integrations & Site and this file updates automatically.",
      "",
    ].join("\n");
  }
  return lines.join("\n") + "\n";
}

/* ------------------------------------------------------------------ */
/* Consent (shared with CookieConsentBanner storage)                   */
/* ------------------------------------------------------------------ */

export const CONSENT_STORAGE_KEY = "qrslice_cookie_consent_v1";
export const CONSENT_CHANGED_EVENT = "qrslice-consent-changed";

export interface ConsentState {
  analytics: boolean;
  marketing: boolean;
  decided: boolean;
}

export function readConsent(): ConsentState {
  if (typeof window === "undefined") return { analytics: false, marketing: false, decided: false };
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return { analytics: false, marketing: false, decided: false };
    const parsed = JSON.parse(raw) as { analytics?: boolean; marketing?: boolean };
    return {
      analytics: parsed.analytics === true,
      marketing: parsed.marketing === true,
      decided: true,
    };
  } catch {
    return { analytics: false, marketing: false, decided: false };
  }
}

/* ------------------------------------------------------------------ */
/* Content (legal pages + guides) — markdown-lite, never raw HTML      */
/* ------------------------------------------------------------------ */

export const LEGAL_SLUGS = ["privacy", "terms", "cookie-policy", "refund-policy"] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

export interface SiteContent {
  id: string;
  kind: "legal" | "guide";
  slug: string;
  title: string;
  bodyMarkdown: string;
  published: boolean;
  version: number;
  updatedAt: string;
  updatedBy: string | null;
}

export function validateContent(input: {
  kind: string;
  slug: string;
  title: string;
  bodyMarkdown: string;
}): ValidationErrors {
  const e: ValidationErrors = {};
  if (input.kind !== "legal" && input.kind !== "guide") e.kind = "Kind must be legal or guide.";
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(input.slug))
    e.slug = "Lowercase letters, digits and dashes only.";
  if (input.kind === "legal" && !(LEGAL_SLUGS as readonly string[]).includes(input.slug))
    e.slug = `Legal pages must use one of: ${LEGAL_SLUGS.join(", ")}.`;
  if (!input.title.trim() || input.title.length > 160)
    e.title = "Title required, up to 160 characters.";
  if (input.bodyMarkdown.length > 60000) e.body = "Body is limited to 60000 characters.";
  return e;
}

export type MarkdownBlock =
  { type: "h2" | "h3" | "p" | "li"; text: string } | { type: "ul"; items: string[] };

/**
 * Parse the small markdown subset admin content supports (## / ### headings,
 * - lists, paragraphs, **bold**, [label](https://...) links). Raw HTML in
 * the source is treated as plain text and rendered escaped by React, so
 * stored content can never inject markup or scripts.
 */
export function parseMarkdownLite(source: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let list: string[] = [];
  const flushList = () => {
    if (list.length) blocks.push({ type: "ul", items: list });
    list = [];
  };
  for (const rawLine of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith("### ")) {
      flushList();
      blocks.push({ type: "h3", text: line.slice(4) });
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      flushList();
      blocks.push({ type: "h2", text: line.replace(/^#{1,2} /, "") });
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      list.push(line.slice(2));
    } else {
      flushList();
      blocks.push({ type: "p", text: line });
    }
  }
  flushList();
  return blocks;
}

/** Render {{variable}} placeholders in an email template. Unknown vars stay visible. */
export function renderEmailTemplate(template: EmailTemplate, vars: Record<string, string>) {
  const fill = (text: string) =>
    text.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (match, key: string) =>
      key in vars ? (vars[key] ?? match) : match,
    );
  return { subject: fill(template.subject), body: fill(template.body) };
}
