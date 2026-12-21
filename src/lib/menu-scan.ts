// Menu scan parser: turns OCR text (or pasted menu text) into draft
// categories/items for the owner to review. This is a heuristic line
// parser, not AI: it never saves or publishes anything by itself, and
// every parsed item is shown in an editable review list first.
//
// Heuristics, in order:
// * A line ending in a price (₹249, Rs. 249, 249/-, or a bare trailing
//   number) is an item; the text before the price is the dish name.
// * A short line with no price, in title/upper case or ending with ':',
//   is a category heading for the items that follow.
// * Veg/non-veg/egg keywords in the dish name set the badge.
// * Lines that look like phone numbers, addresses or page furniture
//   ("menu", "gst extra", timings) are skipped, not guessed at.

export interface ScannedMenuItem {
  category: string;
  name: string;
  description: string;
  price_inr: number | null;
  badge: "" | "veg" | "non-veg" | "egg";
  include: boolean;
}

const PRICE_RE =
  /(?:₹|rs\.?|inr)\s*(\d{1,6}(?:\.\d{1,2})?)\s*\/?-?\s*$|(\d{1,6}(?:\.\d{1,2})?)\s*\/-\s*$|[\s.:·-](\d{2,6}(?:\.\d{1,2})?)\s*$/i;

const SKIP_RE = /^(menu|food menu|our menu|price list)$/i;

const NON_VEG_RE =
  /\b(chicken|mutton|fish|prawn|shrimp|crab|meat|beef|pork|bacon|ham|keema|butter chicken|non[-\s]?veg)\b/i;
const EGG_RE = /\begg\b/i;
const VEG_RE = /\b(veg|vegetarian|paneer|dal|aloo|gobi|bhindi|palak|mushroom|soya|chole|rajma)\b/i;

function badgeFor(name: string): ScannedMenuItem["badge"] {
  if (NON_VEG_RE.test(name)) return "non-veg";
  if (EGG_RE.test(name)) return "egg";
  if (VEG_RE.test(name)) return "veg";
  return "";
}

function cleanName(raw: string): string {
  return raw
    .replace(/[.\-_·•]{2,}/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—:·•*]+|[\s\-–—:·•*]+$/g, "")
    .trim();
}

function titleCase(value: string): string {
  if (value !== value.toUpperCase()) return value;
  return value.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function isCategoryLine(line: string): boolean {
  if (line.length > 42) return false;
  if (/\d/.test(line)) return false;
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 5) return false;
  if (line.endsWith(":")) return true;
  // ALL CAPS headings are the common printed-menu convention.
  const letters = line.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 3 && letters === letters.toUpperCase()) return true;
  return false;
}

export function parseMenuText(text: string): ScannedMenuItem[] {
  const items: ScannedMenuItem[] = [];
  let category = "";
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  for (const line of lines) {
    if (SKIP_RE.test(line)) continue;
    if (
      /^(gst|taxes?|t&c|terms|open|timings?|hours|phone|call|whatsapp|address|www\.|https?:)/i.test(
        line,
      )
    )
      continue;
    if (/^\+?\d[\d\s-]{8,}\d$/.test(line)) continue;
    // A line that is only a price belongs to the previous item if that
    // item has no price yet (two-column menus OCR this way sometimes).
    const onlyPrice = line.match(/^(?:₹|rs\.?)?\s*(\d{1,6}(?:\.\d{1,2})?)\s*\/?-?$/i);
    if (onlyPrice && items.length > 0 && items[items.length - 1]!.price_inr == null) {
      items[items.length - 1]!.price_inr = Number(onlyPrice[1]);
      continue;
    }

    const priceMatch = line.match(PRICE_RE);
    if (priceMatch) {
      const price = Number(priceMatch[1] ?? priceMatch[2] ?? priceMatch[3]);
      const name = cleanName(line.slice(0, priceMatch.index));
      if (name.length >= 2 && Number.isFinite(price) && price > 0 && price <= 100000) {
        items.push({
          category,
          name: titleCase(name),
          description: "",
          price_inr: price,
          badge: badgeFor(name),
          include: true,
        });
        continue;
      }
    }

    if (isCategoryLine(line)) {
      category = titleCase(cleanName(line.replace(/:$/, "")));
      continue;
    }

    // A plain line right after an item, with no price of its own, is most
    // often that item's description (ingredients / serves note).
    const last = items[items.length - 1];
    if (last && !last.description && line.length <= 120 && !/\d{5,}/.test(line)) {
      last.description = line;
    }
  }
  return items;
}

/** Count distinct categories in a parsed draft, for the review summary. */
export function scannedCategoryCount(items: ScannedMenuItem[]): number {
  return new Set(items.map((item) => item.category).filter(Boolean)).size;
}
