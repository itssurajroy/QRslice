// Assignable printed QR inventory: shared types, product/print metadata
// and pure validation for the admin inventory tool, the public
// /q/{code} resolver, the buyer claim flow and the owner dashboard.
// Server-only work (auth, database, PIN hashing) lives in
// qr-assignments.functions.ts. English code/comments only.

import { HOSTED_TYPE_META, type HostedType, type JsonValue } from "./hosted";
import { dynamicQrLimit } from "./plans";

export { dynamicQrLimit };
import { PUBLIC_HOST, isSafeUrl, isValidUpiId, validateQrUrlInput } from "./validation";

/* ------------------------------------------------------------------ */
/* Codes                                                               */
/* ------------------------------------------------------------------ */

// 32 symbols, no 0/O/1/I look-alikes, so a code read off a printed
// standee or typed from a back label cannot be misread. 8 chars is
// 32^8 (~1.1e12) codes: unguessable and safe to print in bulk.
export const QR_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const QR_CODE_LENGTH = 8;
export const QR_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8,12}$/;

export function normalizeQrCode(raw: string | null | undefined): string {
  return (raw ?? "").trim().toUpperCase().replace(/[\s-]/g, "");
}

export function isQrCode(raw: string | null | undefined): boolean {
  return QR_CODE_PATTERN.test(normalizeQrCode(raw));
}

/** Cryptographically random code (Web Crypto exists on server + browser). */
export function generateQrCode(length = QR_CODE_LENGTH): string {
  // Rejection sampling: 256 is an exact multiple of the 32-symbol
  // alphabet today, but stay unbiased if the alphabet ever changes.
  const limit = 256 - (256 % QR_CODE_ALPHABET.length);
  let out = "";
  while (out.length < length) {
    const bytes = new Uint8Array(length - out.length);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < limit) out += QR_CODE_ALPHABET[byte % QR_CODE_ALPHABET.length];
    }
  }
  return out;
}

/** One-time claim PIN: 6 digits, printed only on the admin sheet/back label. */
export function generateClaimPin(): string {
  // Rejection sampling so every PIN 000000-999999 is equally likely.
  const limit = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  const bytes = new Uint32Array(1);
  do {
    crypto.getRandomValues(bytes);
  } while ((bytes[0] ?? 0) >= limit);
  return String((bytes[0] ?? 0) % 1_000_000).padStart(6, "0");
}

export function qrCodeUrl(code: string): string {
  return `https://${PUBLIC_HOST}/q/${normalizeQrCode(code)}`;
}

export function qrCodeDisplay(code: string): string {
  return `${PUBLIC_HOST}/q/${normalizeQrCode(code)}`;
}

/* ------------------------------------------------------------------ */
/* Product types, print formats, inventory status                      */
/* ------------------------------------------------------------------ */

export const QR_PRODUCT_TYPES = [
  "menu",
  "review",
  "upi",
  "wifi",
  "instagram",
  "profile",
  "custom",
] as const;
export type QrProductType = (typeof QR_PRODUCT_TYPES)[number];

export interface QrProductMeta {
  label: string;
  /** Customer-facing standee headline. */
  headline: string;
  eyebrow: string;
  subline: string;
  /** Destination kind the admin/claim form should preselect. */
  defaultDestination: QrDestinationKind;
  /** Hosted page type preselected when the destination is a hosted page. */
  defaultHostedType?: HostedType;
  hint: string;
}

export const QR_PRODUCT_META: Record<QrProductType, QrProductMeta> = {
  menu: {
    label: "Menu",
    headline: "Scan for Menu",
    eyebrow: "Our menu",
    subline: "Point your camera at the code to see the menu",
    defaultDestination: "hosted",
    defaultHostedType: "menu",
    hint: "Point it at the shop's hosted menu page, or any menu link.",
  },
  review: {
    label: "Google Review",
    headline: "Review us on Google",
    eyebrow: "Loved it here?",
    subline: "Scan and tell Google how we did",
    defaultDestination: "review",
    hint: "Paste the shop's Google review link (g.page or Google Maps).",
  },
  upi: {
    label: "UPI Payment",
    headline: "Pay here",
    eyebrow: "UPI accepted",
    subline: "Scan with any UPI app to pay",
    defaultDestination: "upi",
    hint: "Enter the shop's UPI ID, or point it at their hosted pay page.",
  },
  wifi: {
    label: "WiFi",
    headline: "Connect to WiFi",
    eyebrow: "Guest WiFi",
    subline: "Scan to see the guest WiFi details",
    defaultDestination: "hosted",
    defaultHostedType: "wifi",
    hint: "Point it at the hosted WiFi page. The password shows only if the owner published it.",
  },
  instagram: {
    label: "Instagram",
    headline: "Follow us",
    eyebrow: "On Instagram",
    subline: "Scan to open our Instagram",
    defaultDestination: "instagram",
    hint: "Enter the Instagram handle or profile link.",
  },
  profile: {
    label: "Profile / Link page",
    headline: "Scan to connect",
    eyebrow: "Find us online",
    subline: "All our links in one place",
    defaultDestination: "profile",
    hint: "Point it at a QRslice profile page.",
  },
  custom: {
    label: "Custom",
    headline: "Scan me",
    eyebrow: "QRslice",
    subline: "Point your camera at the code",
    defaultDestination: "external",
    hint: "Any https link. Change it any time without reprinting.",
  },
};

export function isQrProductType(value: string): value is QrProductType {
  return (QR_PRODUCT_TYPES as readonly string[]).includes(value);
}

export const QR_PRINT_FORMATS = ["standee", "card", "sticker"] as const;
export type QrPrintFormat = (typeof QR_PRINT_FORMATS)[number];

export const QR_PRINT_FORMAT_META: Record<QrPrintFormat, { label: string; sizes: string }> = {
  standee: { label: "Standee", sizes: "Table tent 100 x 150 mm, A6, A5" },
  card: { label: "Card", sizes: "A6 card, counter card" },
  sticker: { label: "Sticker", sizes: "100 x 100 mm, 150 x 150 mm" },
};

export function isQrPrintFormat(value: string): value is QrPrintFormat {
  return (QR_PRINT_FORMATS as readonly string[]).includes(value);
}

// Inventory lifecycle. generated -> printed -> sold (buyer can claim)
// -> active. assigned = destination set before handover, not live yet.
// paused = destination kept but the redirect is off (e.g. unpaid).
export const QR_ASSIGNMENT_STATUSES = [
  "generated",
  "printed",
  "sold",
  "assigned",
  "active",
  "paused",
] as const;
export type QrAssignmentStatus = (typeof QR_ASSIGNMENT_STATUSES)[number];

export const QR_STATUS_META: Record<QrAssignmentStatus, { label: string; hint: string }> = {
  generated: { label: "Generated", hint: "Code created, not printed yet." },
  printed: { label: "Printed", hint: "Printed and in stock, not sold." },
  sold: { label: "Sold", hint: "Sold. The buyer can claim it with the PIN." },
  assigned: { label: "Assigned", hint: "Destination set, not live until activated." },
  active: { label: "Active", hint: "Live. Scans redirect to the destination." },
  paused: { label: "Paused", hint: "Redirect off. Scans see a paused page." },
};

export function isQrAssignmentStatus(value: string): value is QrAssignmentStatus {
  return (QR_ASSIGNMENT_STATUSES as readonly string[]).includes(value);
}

/* ------------------------------------------------------------------ */
/* Destinations                                                        */
/* ------------------------------------------------------------------ */

export const QR_DESTINATION_KINDS = [
  "hosted",
  "profile",
  "external",
  "review",
  "instagram",
  "upi",
] as const;
export type QrDestinationKind = (typeof QR_DESTINATION_KINDS)[number];

export const QR_DESTINATION_META: Record<QrDestinationKind, { label: string }> = {
  hosted: { label: "Hosted page (menu, pay, WiFi...)" },
  profile: { label: "QRslice profile" },
  external: { label: "External https link" },
  review: { label: "Google review link" },
  instagram: { label: "Instagram" },
  upi: { label: "UPI ID" },
};

export function isQrDestinationKind(value: string): value is QrDestinationKind {
  return (QR_DESTINATION_KINDS as readonly string[]).includes(value);
}

/** What the admin / claim / owner form submits. Resolved server-side. */
export interface QrDestinationInput {
  kind: QrDestinationKind;
  /** hosted + profile: the shop's QRslice username. */
  username?: string;
  hostedType?: HostedType;
  hostedSlug?: string;
  /** external + review: full https URL. instagram: handle or URL. */
  url?: string;
  /** upi: the payee UPI ID and display name. */
  upiId?: string;
  payeeName?: string;
}

export interface ResolvedQrDestination {
  kind: QrDestinationKind;
  url: string;
  label: string;
  profileUsername: string | null;
  hostedType: HostedType | null;
  hostedSlug: string;
}

/**
 * A redirect target is safe only when it is a public https URL (no
 * localhost/private/metadata hosts, no userinfo) or a UPI pay intent.
 * Printed codes are scanned on strangers' phones, so the localhost
 * allowance used for local-dev links must never apply here.
 */
export function isSafeQrAssignmentDestination(raw: string | null | undefined): boolean {
  if (!raw || !isSafeUrl(raw)) return false;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "upi:") return /^upi:\/\/pay\?/i.test(raw.trim());
    return (
      u.protocol === "https:" &&
      u.hostname !== "localhost" &&
      u.hostname !== "127.0.0.1" &&
      !u.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function httpsDestination(
  kind: QrDestinationKind,
  rawUrl: string,
  label: string,
): ResolvedQrDestination {
  const checked = validateQrUrlInput(rawUrl);
  if (!checked.ok) throw new Error(checked.error);
  if (!isSafeQrAssignmentDestination(checked.url)) {
    throw new Error(
      "Enter a valid public https link. Local and private addresses are not supported.",
    );
  }
  return {
    kind,
    url: checked.url,
    label,
    profileUsername: null,
    hostedType: null,
    hostedSlug: "",
  };
}

/**
 * Resolve the destination kinds that need no database lookup (external,
 * review, instagram, upi). Hosted/profile destinations are resolved in
 * the server function, which verifies the profile and page exist.
 * Throws with a user-readable message on invalid input.
 */
export function resolveStandaloneDestination(input: QrDestinationInput): ResolvedQrDestination {
  switch (input.kind) {
    case "external":
      return httpsDestination("external", input.url ?? "", "External link");
    case "review": {
      const resolved = httpsDestination("review", input.url ?? "", "Google review");
      const host = new URL(resolved.url).hostname.toLowerCase();
      const googleish =
        host === "g.page" ||
        host.endsWith(".google.com") ||
        host === "google.com" ||
        host.endsWith(".google.co.in") ||
        host === "maps.app.goo.gl" ||
        host === "goo.gl";
      if (!googleish) {
        throw new Error(
          "That does not look like a Google review link. Paste the g.page or Google Maps review link, or use External link instead.",
        );
      }
      return resolved;
    }
    case "instagram": {
      const raw = (input.url ?? "").trim().replace(/^@/, "");
      if (!raw) throw new Error("Enter the Instagram handle, for example yourshop.");
      const handle = raw.includes("instagram.com")
        ? ((raw.split("instagram.com/")[1] ?? "").split(/[/?#]/)[0] ?? "")
        : raw;
      if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
        throw new Error("Enter a valid Instagram handle (letters, numbers, dots and underscores).");
      }
      return {
        kind: "instagram",
        url: `https://www.instagram.com/${handle}/`,
        label: `Instagram @${handle}`,
        profileUsername: null,
        hostedType: null,
        hostedSlug: "",
      };
    }
    case "upi": {
      const upiId = (input.upiId ?? "").trim();
      if (!isValidUpiId(upiId)) {
        throw new Error("Enter a valid UPI ID, for example shopname@okhdfcbank.");
      }
      const payee = (input.payeeName ?? "").trim().slice(0, 80) || upiId;
      const params = new URLSearchParams({ pa: upiId, pn: payee, cu: "INR" });
      return {
        kind: "upi",
        url: `upi://pay?${params.toString()}`,
        label: `UPI ${upiId}`,
        profileUsername: null,
        hostedType: null,
        hostedSlug: "",
      };
    }
    case "hosted":
    case "profile":
      throw new Error("This destination is resolved on the server.");
  }
}

export function hostedDestinationLabel(username: string, type: HostedType, slug: string): string {
  const base = `@${username} ${HOSTED_TYPE_META[type].label}`;
  return slug ? `${base} / ${slug}` : base;
}

/* ------------------------------------------------------------------ */
/* Rows returned to the admin / owner UI                               */
/* ------------------------------------------------------------------ */

export interface QrAssignmentRow {
  id: string;
  code: string;
  product_type: QrProductType;
  print_format: QrPrintFormat;
  batch_label: string;
  label: string;
  status: QrAssignmentStatus;
  destination_type: QrDestinationKind | null;
  destination_url: string | null;
  destination_profile_id: string | null;
  destination_hosted_type: HostedType | null;
  destination_hosted_slug: string;
  destination_label: string;
  owner_profile_id: string | null;
  owner_username: string | null;
  buyer_name: string;
  buyer_phone: string;
  sale_price_inr: number | null;
  sold_at: string | null;
  notes: string;
  pause_reason: string;
  has_claim_pin: boolean;
  claim_expires_at: string | null;
  claimed_at: string | null;
  scans_count: number;
  last_scanned_at: string | null;
  assigned_by_label: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QrAssignmentEventRow {
  id: string;
  action: string;
  actor_kind: string;
  detail: Record<string, JsonValue>;
  created_at: string;
}

/* ------------------------------------------------------------------ */
/* Owner plan limits (claimed / own dynamic codes)                     */
/* ------------------------------------------------------------------ */

// Free includes 1 claimed dynamic code so a shop that bought one
// standee can always manage it; Pro/Business raise the cap. Admins
// bypass. Enforced in the server functions, never trusted from the UI.
export const QR_ASSIGNMENTS_SETUP_MESSAGE =
  "Assignable QR inventory needs a one-time database update (migration 0017) before codes can be generated. Your other QRslice pages keep working in the meantime.";

/** True when an error means migration 0017 has not been applied yet. */
export function isMissingQrAssignmentsTable(error: unknown): boolean {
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
    (message.includes("qr_assignment") && message.includes("does not exist"))
  );
}
