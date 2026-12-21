// Hosted pages engine: one typed page per kind, hosted on the creator's
// QRslice link (qrslice.com/{username}/menu, /services, /pay, ...).
// This module is shared by the dashboard editor, the public page view and
// the server functions, so limits and config sanitization cannot drift.
// English code/comments only, per project convention.

import { isPaid } from "./plans";
import { isSafeUrl, PUBLIC_HOST } from "./validation";

export const HOSTED_TYPES = [
  "menu",
  "services",
  "pay",
  "contact",
  "wifi",
  "offers",
  "event",
  "feedback",
  "book",
] as const;
export type HostedType = (typeof HOSTED_TYPES)[number];

/**
 * JSON-serializable value. TanStack server functions reject
 * Record<string, unknown> in return types (unknown is not provably
 * serializable), so every config/detail blob that crosses a server
 * function boundary is typed with this instead.
 */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** Types whose content is a category/item list (hosted_items). */
export const HOSTED_LIST_TYPES: HostedType[] = ["menu", "services", "offers"];
/** Types that accept public form submissions. */
export const HOSTED_FORM_TYPES: HostedType[] = ["feedback", "book"];
/** Types that may have extra slugged pages on Pro/Business. */
export const HOSTED_MULTI_TYPES: HostedType[] = ["menu", "services", "offers"];

export const HOSTED_TYPE_META: Record<
  HostedType,
  { label: string; path: string; tagline: string; defaultTitle: string }
> = {
  menu: {
    label: "Menu",
    path: "menu",
    tagline: "Restaurant menu with categories, veg/non-veg marks and prices.",
    defaultTitle: "Our Menu",
  },
  services: {
    label: "Services",
    path: "services",
    tagline: "Price list for salons, shops and services.",
    defaultTitle: "Services & Prices",
  },
  pay: {
    label: "Pay",
    path: "pay",
    tagline: "UPI payment page. Money goes straight to your UPI ID, 0% fee.",
    defaultTitle: "Pay via UPI",
  },
  contact: {
    label: "Contact",
    path: "contact",
    tagline: "Contact card with call, WhatsApp, email and a downloadable vCard.",
    defaultTitle: "Contact",
  },
  wifi: {
    label: "WiFi",
    path: "wifi",
    tagline: "Guest WiFi card. The password shows only if you publish it.",
    defaultTitle: "Guest WiFi",
  },
  offers: {
    label: "Offers",
    path: "offers",
    tagline: "Offers and coupon codes. Display only, no checkout.",
    defaultTitle: "Offers",
  },
  event: {
    label: "Event",
    path: "event",
    tagline: "Event details with add-to-calendar and a location link.",
    defaultTitle: "Event",
  },
  feedback: {
    label: "Feedback",
    path: "feedback",
    tagline: "Rating and feedback form. Replies land in your dashboard inbox.",
    defaultTitle: "Share your feedback",
  },
  book: {
    label: "Book",
    path: "book",
    tagline: "Appointment request form. You confirm manually, nothing is auto-booked.",
    defaultTitle: "Request an appointment",
  },
};

export function isHostedType(value: string): value is HostedType {
  return (HOSTED_TYPES as readonly string[]).includes(value);
}

// Plan gating (default-deny: anything that is not a paid plan is Free).
// Free: 1 page per type, 30 items per page, QRslice branding in the footer.
// Pro/Business: unlimited pages and items, no branding. The same caps are
// enforced in the server functions and by database triggers (migration
// 0015); MAX_ITEMS_PER_SAVE is an abuse guard that applies to every plan.
export const FREE_PAGES_PER_TYPE = 1;
export const FREE_ITEMS_PER_PAGE = 30;
export const MAX_ITEMS_PER_SAVE = 500;
export const MAX_CATEGORIES_PER_PAGE = 60;

export function hostedLimits(plan: string | null | undefined) {
  const paid = isPaid(plan);
  return {
    paid,
    pagesPerType: paid ? Number.POSITIVE_INFINITY : FREE_PAGES_PER_TYPE,
    itemsPerPage: paid ? MAX_ITEMS_PER_SAVE : FREE_ITEMS_PER_PAGE,
    showBranding: !paid,
  };
}

// Menu-photo OCR scan allowance. Counted in the browser (localStorage)
// because scans run entirely client-side; a server-side usage table is the
// enforcement point if this ever needs to be hard. The item cap above is
// the real Free limit on what a scan can publish.
export function scanAllowance(plan: string | null | undefined): number {
  return isPaid(plan) ? 50 : 3;
}

export interface HostedPageRow {
  id: string;
  profile_id: string;
  type: HostedType;
  slug: string;
  title: string;
  description: string;
  published: boolean;
  is_primary: boolean;
  config: Record<string, JsonValue>;
  created_at: string;
  updated_at: string;
}

export interface HostedItemRow {
  id: string;
  page_id: string;
  profile_id: string;
  category: string;
  name: string;
  description: string;
  price_inr: number | null;
  price_label: string;
  badge: string;
  available: boolean;
  position: number;
  config: Record<string, JsonValue>;
}

export interface HostedSubmissionRow {
  id: string;
  page_id: string;
  profile_id: string;
  type: "feedback" | "book";
  name: string;
  contact: string;
  rating: number | null;
  service: string;
  preferred_at: string | null;
  message: string;
  status: "new" | "read" | "archived";
  created_at: string;
}

export interface HostedProfileSummary {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  theme: string;
  plan: string;
  remove_branding: boolean;
}

/** Public payload returned by getPublicHostedPage (already sanitized). */
export interface PublicHostedPage {
  profile: HostedProfileSummary;
  page: Omit<HostedPageRow, "profile_id">;
  items: HostedItemRow[];
  /** Pay pages only: present only inside the payment intent payload. */
  upiId: string | null;
  showBranding: boolean;
}

export function hostedPath(username: string, type: HostedType, slug = ""): string {
  const base = `/${username}/${HOSTED_TYPE_META[type].path}`;
  return slug ? `${base}/${slug}` : base;
}

export function hostedUrl(username: string, type: HostedType, slug = ""): string {
  return `https://${PUBLIC_HOST}${hostedPath(username, type, slug)}`;
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatINR(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "";
  // Whole rupees read cleaner on a menu: ₹249, not ₹249.00.
  return Number.isInteger(value) ? `₹${value.toLocaleString("en-IN")}` : inr.format(value);
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function bool(value: unknown): boolean {
  return value === true;
}

/**
 * Whitelist-sanitize a page config for storage. Unknown keys are dropped,
 * strings are length-capped, URLs must be safe https. The WiFi password is
 * stored only here (config has no direct SELECT grant for anon or
 * authenticated; see migrations 0015 and 0020). It is read back only by
 * server functions using the service role, after ownership verification
 * or public sanitization.
 */
export function sanitizeHostedConfig(
  type: HostedType,
  raw: Record<string, unknown> | null | undefined,
): Record<string, JsonValue> {
  const c = raw ?? {};
  switch (type) {
    case "menu":
    case "services":
      return {
        currencyNote: str(c.currencyNote, 120),
        footerNote: str(c.footerNote, 240),
      };
    case "pay":
      return {
        payeeName: str(c.payeeName, 80),
        note: str(c.note, 120),
        allowCustomAmount: c.allowCustomAmount !== false,
        suggestedAmounts: Array.isArray(c.suggestedAmounts)
          ? c.suggestedAmounts
              .map((n) => Number(n))
              .filter((n) => Number.isFinite(n) && n > 0 && n <= 100000)
              .slice(0, 6)
          : [],
      };
    case "contact": {
      const website = str(c.website, 300);
      return {
        name: str(c.name, 120),
        role: str(c.role, 120),
        organization: str(c.organization, 120),
        phone: str(c.phone, 24).replace(/[^+0-9 ()-]/g, ""),
        whatsapp: str(c.whatsapp, 24).replace(/[^+0-9]/g, ""),
        email: str(c.email, 160),
        website: website && isSafeUrl(website) ? website : "",
        address: str(c.address, 300),
      };
    }
    case "wifi":
      return {
        ssid: str(c.ssid, 64),
        password: typeof c.password === "string" ? c.password.slice(0, 128) : "",
        security: ["WPA", "WEP", "nopass"].includes(String(c.security))
          ? String(c.security)
          : "WPA",
        hidden: bool(c.hidden),
        // Explicit owner opt-in: without this the password never leaves
        // the server, even on a published page.
        publishPassword: bool(c.publishPassword),
      };
    case "offers":
      return { footerNote: str(c.footerNote, 240) };
    case "event": {
      const locationUrl = str(c.locationUrl, 500);
      return {
        startsAt: str(c.startsAt, 40),
        endsAt: str(c.endsAt, 40),
        venue: str(c.venue, 200),
        locationUrl: locationUrl && isSafeUrl(locationUrl) ? locationUrl : "",
        hostName: str(c.hostName, 120),
      };
    }
    case "feedback":
      return { prompt: str(c.prompt, 200), askContact: bool(c.askContact) };
    case "book":
      return {
        prompt: str(c.prompt, 200),
        services: Array.isArray(c.services)
          ? c.services
              .map((s) => str(s, 80))
              .filter(Boolean)
              .slice(0, 30)
          : [],
      };
  }
}

/**
 * Sanitize a stored config for the public page. This is the last gate
 * before anything reaches a visitor: the WiFi password is included only
 * when the owner explicitly published it.
 */
export function publicHostedConfig(
  type: HostedType,
  config: Record<string, unknown>,
): Record<string, JsonValue> {
  const clean = sanitizeHostedConfig(type, config);
  if (type === "wifi" && clean.publishPassword !== true) {
    return { ...clean, password: "" };
  }
  return clean;
}

export interface HostedItemInput {
  category: string;
  name: string;
  description: string;
  price_inr: number | null;
  price_label: string;
  badge: string;
  available: boolean;
  config: Record<string, JsonValue>;
}

export function sanitizeHostedItem(raw: Partial<HostedItemInput>): HostedItemInput | null {
  const name = str(raw.name, 160);
  if (!name) return null;
  const price =
    raw.price_inr == null || raw.price_inr === ("" as unknown) ? null : Number(raw.price_inr);
  const config = (raw.config ?? {}) as Record<string, unknown>;
  return {
    category: str(raw.category, 80),
    name,
    description: str(raw.description, 500),
    price_inr:
      price != null && Number.isFinite(price) && price >= 0 && price <= 10000000
        ? Math.round(price * 100) / 100
        : null,
    price_label: str(raw.price_label, 60),
    badge: str(raw.badge, 40),
    available: raw.available !== false,
    config: {
      // Offers: coupon code + validity. Services: duration label.
      code: str(config.code, 40),
      validUntil: str(config.validUntil, 40),
      terms: str(config.terms, 240),
      duration: str(config.duration, 40),
    },
  };
}

export function slugifyHosted(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** True when an error means migration 0015 has not been applied yet. */
export function isMissingHostedTable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string };
  const message = typeof e.message === "string" ? e.message : "";
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    message.includes("PGRST205") ||
    message.includes("42P01") ||
    message.includes("schema cache") ||
    message.includes("Could not find the table") ||
    (message.includes("hosted_") && message.includes("does not exist"))
  );
}

export const HOSTED_SETUP_MESSAGE =
  "Hosted pages need a one-time database update (migration 0015) before they can be saved. Your other QRslice pages keep working in the meantime.";
