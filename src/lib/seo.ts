/**
 * Central SEO head + structured-data helpers for public marketing pages.
 *
 * Every public route should build its head() through buildPageHead (or
 * buildToolHead in tools-catalog for tool pages) so title, description,
 * canonical, Open Graph and Twitter tags can never drift apart or fall
 * back to the root defaults. Schema helpers only describe content that
 * is actually visible on the page; never add ratings or review counts
 * without verified review data behind them.
 */

export const SITE_URL = "https://www.qrslice.com";
export const OG_IMAGE_URL = `${SITE_URL}/og-image.png`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = "QRslice — Link-in-bio page and free QR code generator for India";

export interface FaqEntry {
  q: string;
  a: string;
}

/** JSON-LD script tag for a route head(). Escapes "<" so copy can never close the tag. */
export function jsonLdScript(data: Record<string, unknown>) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "QRslice",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: ["https://www.instagram.com/qrslice1", "https://www.linkedin.com/company/qrslice"],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "QRslice",
    url: SITE_URL,
    inLanguage: "en-IN",
    publisher: { "@type": "Organization", name: "QRslice", url: SITE_URL },
  };
}

/** Breadcrumb trail; pass items in order, last item is the current page. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${item.path}`,
    })),
  };
}

/** FAQPage schema. Only pass questions that are rendered on the page. */
export function faqJsonLd(faqs: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

/** HowTo schema. Only pass steps that are rendered on the page, in order. */
export function howToJsonLd(name: string, steps: string[], path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    url: `${SITE_URL}${path}`,
    step: steps.map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text,
    })),
  };
}

interface PageHeadOptions {
  title: string;
  description: string;
  /** Route path starting with "/", e.g. "/pricing". Use "/" for the homepage. */
  path: string;
  type?: "website" | "article";
  /** Optional absolute Open Graph / Twitter image URL override. */
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  /** Extra JSON-LD objects (FAQ, breadcrumb, offers...) for this page. */
  jsonLd?: Record<string, unknown>[];
}

/**
 * Complete, self-canonical head for a public page: unique title and
 * description mirrored into Open Graph and Twitter tags, canonical URL,
 * shared preview image and en_IN locale.
 */
export function buildPageHead({
  title,
  description,
  path,
  type = "website",
  image = OG_IMAGE_URL,
  imageAlt = OG_IMAGE_ALT,
  imageWidth = OG_IMAGE_WIDTH,
  imageHeight = OG_IMAGE_HEIGHT,
  jsonLd = [],
}: PageHeadOptions) {
  const canonicalUrl = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: canonicalUrl },
      { property: "og:site_name", content: "QRslice" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: image },
      { property: "og:image:alt", content: imageAlt },
      { property: "og:image:width", content: String(imageWidth) },
      { property: "og:image:height", content: String(imageHeight) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
    scripts: jsonLd.map(jsonLdScript),
  };
}
