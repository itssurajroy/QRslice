import type { LucideIcon } from "lucide-react";
import {
  Link as LinkIcon,
  IndianRupee,
  Wifi,
  MessageSquare,
  Contact,
  Palette,
  Smartphone,
  Scan,
  QrCode,
  Sparkles,
  Calculator,
  FileText,
  TrendingUp,
} from "lucide-react";
import { PUBLIC_HOST } from "./validation";

export type ToolCategoryId =
  "all" | "qr-suite" | "scanner" | "monetization" | "audience" | "marketing";

export interface ToolCategoryInfo {
  id: ToolCategoryId;
  label: string;
}

export const TOOL_CATEGORIES: ToolCategoryInfo[] = [
  { id: "all", label: "All Tools" },
  { id: "qr-suite", label: "QR Suite" },
  { id: "scanner", label: "QR Scanner" },
  { id: "monetization", label: "Monetization & Invoicing" },
  { id: "audience", label: "Audience & Bio" },
  { id: "marketing", label: "Marketing & Growth" },
];

export interface ToolItem {
  id: string;
  name: string;
  href: string;
  categories: ToolCategoryId[];
  categoryLabel: string;
  badge: string;
  icon: LucideIcon;
  tagline: string;
  description: string;
  features: string[];
  ctaLabel: string;
  keywords: string[];
  relatedToolIds: string[];
  seoTitle: string;
  seoDescription: string;
  applicationCategory: string;
}

export const ALL_TOOLS: ToolItem[] = [
  {
    id: "url-qr-generator",
    name: "URL QR Code Generator",
    href: "/tools/url-qr-generator",
    categories: ["qr-suite"],
    categoryLabel: "QR Suite",
    badge: "Most Popular",
    icon: LinkIcon,
    tagline: "Instant website & landing page QR codes",
    description:
      "Convert any website URL into a scannable, custom-colored QR code with genuine vector SVG and PNG downloads.",
    features: [
      "Custom foreground & background colors",
      "Vector SVG & 1024px PNG export",
      "URL validation & live test link",
      "Adjustable error correction level",
    ],
    ctaLabel: "Generate URL QR",
    keywords: [
      "url",
      "website",
      "link",
      "web",
      "svg",
      "png",
      "download",
      "static qr",
      "landing page",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["custom-qr-generator", "link-in-bio-qr-generator", "utm-builder"],
    seoTitle: "URL QR Generator — Free Custom QR Code | QRslice",
    seoDescription:
      "Convert any website URL into a high-resolution, custom-colored QR code for free. Download in HD PNG and vector SVG with zero login required.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "upi-qr-generator",
    name: "UPI QR Code Generator",
    href: "/tools/upi-qr-generator",
    categories: ["qr-suite", "monetization"],
    categoryLabel: "Monetization & Invoicing",
    badge: "0% Commission",
    icon: IndianRupee,
    tagline: "Direct payments for Google Pay, PhonePe, Paytm",
    description:
      "Generate instant UPI payment QR codes. Accept direct bank transfers with 0% platform cuts and custom amount tags.",
    features: [
      "NPCI standard upi://pay format",
      "Fixed or open amount support",
      "Universal Indian UPI app compatibility",
      "One-click UPI ID clipboard copy",
    ],
    ctaLabel: "Generate UPI QR",
    keywords: [
      "upi",
      "payment",
      "gpay",
      "phonepe",
      "paytm",
      "bhim",
      "rupee",
      "inr",
      "zero fee",
      "commission free",
      "bank transfer",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["invoice-generator", "rate-calculator", "income-calculator"],
    seoTitle: "UPI QR Code Generator — Free Payment QR | QRslice",
    seoDescription:
      "Generate free UPI QR codes for GPay, PhonePe, Paytm and BHIM. Accept direct payments with 0% platform commission.",
    applicationCategory: "FinanceApplication",
  },
  {
    id: "wifi-qr-generator",
    name: "WiFi QR Code Generator",
    href: "/tools/wifi-qr-generator",
    categories: ["qr-suite"],
    categoryLabel: "QR Suite",
    badge: "Instant Connect",
    icon: Wifi,
    tagline: "Passwordless wireless connection for guests",
    description:
      "Connect guests, clients, and visitors to your WiFi network instantly without typing complex passwords.",
    features: [
      "WPA/WPA2/WPA3, WEP & Open networks",
      "Hidden SSID network support",
      "100% private client-side payload",
      "Printable cafe & studio tent format",
    ],
    ctaLabel: "Generate WiFi QR",
    keywords: [
      "wifi",
      "wi-fi",
      "wireless",
      "password",
      "network",
      "guest",
      "wpa",
      "wpa2",
      "wpa3",
      "router",
      "internet",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["url-qr-generator", "custom-qr-generator", "qr-code-scanner"],
    seoTitle: "WiFi QR Code Generator — Instant Wireless Connection | QRslice",
    seoDescription:
      "Create printable WiFi QR codes for guests and customers. Connect instantly to WPA/WPA2/WPA3 networks without typing passwords.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "whatsapp-qr-generator",
    name: "WhatsApp QR Generator",
    href: "/tools/whatsapp-qr-generator",
    categories: ["qr-suite", "audience"],
    categoryLabel: "Audience & Bio",
    badge: "Direct Chat",
    icon: MessageSquare,
    tagline: "Click-to-chat without saving contact numbers",
    description:
      "Start instant WhatsApp chats with a single scan and optional greeting — zero contact saving required.",
    features: [
      "Official wa.me deep-link protocol",
      "Pre-filled inquiry message",
      "Works on WhatsApp & WhatsApp Business",
      "Instant test link verification",
    ],
    ctaLabel: "Generate WhatsApp QR",
    keywords: [
      "whatsapp",
      "chat",
      "message",
      "wa.me",
      "phone",
      "contact",
      "support",
      "dm",
      "audience",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["vcard-qr-generator", "bio-generator", "link-in-bio-qr-generator"],
    seoTitle: "WhatsApp QR Code Generator — Direct Chat Links | QRslice",
    seoDescription:
      "Create free WhatsApp QR codes with pre-filled messages. Let customers start conversations without saving numbers.",
    applicationCategory: "CommunicationApplication",
  },
  {
    id: "vcard-qr-generator",
    name: "vCard QR Generator",
    href: "/tools/vcard-qr-generator",
    categories: ["qr-suite", "audience"],
    categoryLabel: "Audience & Bio",
    badge: "Digital Card",
    icon: Contact,
    tagline: "Digital business card with 1-tap contact saving",
    description:
      "Encode contact details, email, phone, company, and links into a digital business card that saves directly to phone contacts.",
    features: [
      "Standard vCard 3.0 specification",
      "Instant iOS & Android contact save",
      "Downloadable .vcf file export",
      "Eliminates paper business card waste",
    ],
    ctaLabel: "Generate vCard QR",
    keywords: [
      "vcard",
      "business card",
      "contact",
      "phone",
      "email",
      "address",
      "digital business card",
      "vcf",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["whatsapp-qr-generator", "link-in-bio-qr-generator", "custom-qr-generator"],
    seoTitle: "vCard QR Generator — Free Digital Business Card | QRslice",
    seoDescription:
      "Create scannable vCard QR codes for 1-tap address book contact saving on iPhone and Android. Export .vcf contact card.",
    applicationCategory: "BusinessApplication",
  },
  {
    id: "custom-qr-generator",
    name: "Custom QR Designer",
    href: "/tools/custom-qr-generator",
    categories: ["qr-suite"],
    categoryLabel: "QR Suite",
    badge: "Branding Studio",
    icon: Palette,
    tagline: "Designer QR codes with company logo & frames",
    description:
      "Design branded QR codes with your company logo, call-to-action frames, custom color palettes, and contrast scan-safety verification.",
    features: [
      "Brand logo badge upload",
      "Scan Me frame templates",
      "Contrast ratio scan-safety validation",
      "Reed-Solomon 30% error recovery",
    ],
    ctaLabel: "Open QR Designer",
    keywords: [
      "custom",
      "designer",
      "logo",
      "frame",
      "branding",
      "scan me",
      "color",
      "palette",
      "brand",
      "design",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["qr-generator", "url-qr-generator", "link-in-bio-qr-generator"],
    seoTitle: "Custom QR Code Designer — Branded Logo & Frames | QRslice",
    seoDescription:
      "Design custom QR codes with brand logos, high-contrast colors, and Scan Me frame borders. High-res vector SVG and PNG downloads.",
    applicationCategory: "DesignApplication",
  },
  {
    id: "link-in-bio-qr-generator",
    name: "Link-in-Bio QR Generator",
    href: "/tools/link-in-bio-qr-generator",
    categories: ["qr-suite", "audience"],
    categoryLabel: "Audience & Bio",
    badge: "Always Dynamic",
    icon: Smartphone,
    tagline: "Offline to online bridge for creator profiles",
    description:
      "Generate an always-dynamic QR code for your bio page. Update links, videos, and products anytime without reprinting your QR.",
    features: [
      "Points to dynamic QRslice page",
      "Live interactive mobile preview",
      "Merchandise & video outro ready",
      "Built-in 0% fee creator storefront",
    ],
    ctaLabel: "Generate Bio QR",
    keywords: [
      "link in bio",
      "bio",
      "profile",
      "creator",
      "dynamic",
      "social media",
      "instagram",
      "tiktok",
      "youtube",
      "qr code",
      "qr",
    ],
    relatedToolIds: ["bio-generator", "custom-qr-generator", "utm-builder"],
    seoTitle: "Link-in-Bio QR Generator — Dynamic Creator Profile | QRslice",
    seoDescription:
      "Connect offline audiences to your link-in-bio page with an always-dynamic QR code that never expires when links change.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "qr-code-scanner",
    name: "Online QR Code Scanner",
    href: "/tools/qr-code-scanner",
    categories: ["scanner"],
    categoryLabel: "QR Scanner",
    badge: "Camera & Upload",
    icon: Scan,
    tagline: "Scan & decode QR codes safely in your browser",
    description:
      "Scan QR codes using your device camera or uploaded image files. Decodes locally in your browser with safe URL preview.",
    features: [
      "Webcam & phone camera scanning",
      "Image upload drag-and-drop",
      "Safe URL inspection before opening",
      "100% private — zero server uploads",
    ],
    ctaLabel: "Launch QR Scanner",
    keywords: [
      "scanner",
      "camera",
      "webcam",
      "upload",
      "decode",
      "read qr",
      "scan qr",
      "barcode",
      "detect",
      "qr code",
      "qr scanner",
    ],
    relatedToolIds: ["url-qr-generator", "wifi-qr-generator", "custom-qr-generator"],
    seoTitle: "Online QR Code Scanner — Web Camera & Image Upload | QRslice",
    seoDescription:
      "Free browser-based QR code scanner. Scan codes with your webcam or upload image files with instant client-side decoding.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "qr-generator",
    name: "Custom QR Code Generator",
    href: "/tools/qr-generator",
    categories: ["qr-suite"],
    categoryLabel: "QR Suite",
    badge: "Fast & Free",
    icon: QrCode,
    tagline: "Free high-resolution QR code generator for creators",
    description:
      "Generate custom, high-resolution QR codes for free. Customize colors, download in HD PNG format, and connect offline audiences.",
    features: [
      "Instant high-res PNG download",
      "Custom hex color picker",
      "Real-time QR matrix rendering",
      "Zero sign-up or attribution required",
    ],
    ctaLabel: "Create QR Code",
    keywords: [
      "qr code",
      "generator",
      "free qr",
      "matrix",
      "high res",
      "hd png",
      "color qr",
      "quick response",
      "classic qr",
    ],
    relatedToolIds: ["custom-qr-generator", "url-qr-generator", "utm-builder"],
    seoTitle: "Free QR Code Generator for Creators — QRslice",
    seoDescription:
      "Generate custom, high-resolution QR codes for free. Customize colors, download in HD PNG format, and connect offline audiences.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "utm-builder",
    name: "UTM Campaign Builder",
    href: "/tools/utm-builder",
    categories: ["marketing"],
    categoryLabel: "Marketing & Growth",
    badge: "Campaign Tracking",
    icon: Sparkles,
    tagline: "Build campaign-tagged URLs with parameter validation",
    description:
      "Build error-free Google Analytics UTM tracking links with presets, auto-sanitization, and simulated custom short links.",
    features: [
      "Live campaign URL breakdown",
      "Social platform presets (Instagram, TikTok, YouTube)",
      "Automatic parameter sanitization",
      "Instant campaign QR code generator",
    ],
    ctaLabel: "Build UTM Link",
    keywords: [
      "utm",
      "campaign",
      "tracking",
      "google analytics",
      "shortener",
      "marketing",
      "source",
      "medium",
      "growth",
    ],
    relatedToolIds: ["rate-calculator", "income-calculator", "url-qr-generator"],
    seoTitle: "Free UTM Builder & Link Shortener Simulator — QRslice",
    seoDescription:
      "Build campaign-tagged URLs with parameter validation, live syntax breakdown, simulated custom short links, and instant QR code generator for creators.",
    applicationCategory: "BusinessApplication",
  },
  {
    id: "bio-generator",
    name: "Bio & Social Caption Generator",
    href: "/tools/bio-generator",
    categories: ["audience"],
    categoryLabel: "Audience & Bio",
    badge: "Social Copywriting",
    icon: Sparkles,
    tagline: "High-converting bio hooks & social media captions",
    description:
      "Craft engaging bios and captions tailored for Instagram, TikTok, X, and YouTube with custom tone and niche presets.",
    features: [
      "Platform-specific character counters",
      "Niche-tailored hook generators",
      "Call-to-action link teasers",
      "One-click clipboard copy",
    ],
    ctaLabel: "Generate Bio",
    keywords: [
      "bio",
      "caption",
      "instagram bio",
      "tiktok bio",
      "twitter bio",
      "social media",
      "copywriting",
      "hook",
      "audience",
    ],
    relatedToolIds: ["link-in-bio-qr-generator", "whatsapp-qr-generator", "vcard-qr-generator"],
    seoTitle: "Free Social Bio & Caption Generator — QRslice",
    seoDescription:
      "Craft high-converting bios and hooks for Instagram, TikTok, YouTube, and X with custom creator niche presets and copy templates.",
    applicationCategory: "UtilitiesApplication",
  },
  {
    id: "income-calculator",
    name: "Creator Income Calculator",
    href: "/tools/income-calculator",
    categories: ["marketing"],
    categoryLabel: "Marketing & Growth",
    badge: "Revenue Forecaster",
    icon: Calculator,
    tagline: "Forecast your potential monthly & annual earnings",
    description:
      "Simulate expected earnings from digital products, brand deals, and fan tips across major platforms with 0% fee comparisons.",
    features: [
      "Niche-specific revenue multipliers",
      "Product & sponsorship earnings split",
      "0% fee platform savings calculation",
      "Annual projection charts",
    ],
    ctaLabel: "Calculate Income",
    keywords: [
      "income",
      "calculator",
      "earnings",
      "revenue",
      "creator revenue",
      "monetization",
      "subscribers",
      "sponsorships",
      "affiliate",
    ],
    relatedToolIds: ["rate-calculator", "invoice-generator", "utm-builder"],
    seoTitle: "Creator Earnings & Income Calculator — QRslice",
    seoDescription:
      "Calculate your potential creator revenue from brand sponsorships, digital product sales, and tips. See how much you save with QRslice 0% platform fee.",
    applicationCategory: "FinanceApplication",
  },
  {
    id: "invoice-generator",
    name: "Creator Invoice Generator",
    href: "/tools/invoice-generator",
    categories: ["monetization"],
    categoryLabel: "Monetization & Invoicing",
    badge: "Professional PDF",
    icon: FileText,
    tagline: "Create & print client sponsorship invoices",
    description:
      "Generate clean, professional PDF invoices for brand deals and sponsorships with automatic tax calculation and UPI QR payment tags.",
    features: [
      "Custom line-item pricing and discounts",
      "Dynamic tax & GST computation",
      "Embedded UPI QR payment code",
      "Instant browser print & PDF save",
    ],
    ctaLabel: "Create Invoice",
    keywords: [
      "invoice",
      "billing",
      "freelance",
      "pdf",
      "client",
      "payment",
      "sponsorship invoice",
      "receipt",
      "gst",
      "tax",
    ],
    relatedToolIds: ["upi-qr-generator", "rate-calculator", "income-calculator"],
    seoTitle: "Free Creator Invoice Generator — QRslice",
    seoDescription:
      "Generate professional sponsorship invoices for brands and clients with line items, tax calculations, and instant print to PDF.",
    applicationCategory: "BusinessApplication",
  },
  {
    id: "rate-calculator",
    name: "Sponsorship Rate Calculator",
    href: "/tools/rate-calculator",
    categories: ["marketing"],
    categoryLabel: "Marketing & Growth",
    badge: "Brand Deal Pricing",
    icon: TrendingUp,
    tagline: "Calculate fair brand sponsorship rates for deals",
    description:
      "Benchmark your sponsorship rate card across YouTube, Instagram, TikTok, and newsletters with ready-to-pitch email copy.",
    features: [
      "CPM-based cross-platform pricing",
      "Engagement rate adjustment factor",
      "INR (₹) and USD ($) currency switch",
      "Ready-to-send pitch email template",
    ],
    ctaLabel: "Calculate Rate",
    keywords: [
      "sponsorship",
      "rate calculator",
      "brand deals",
      "pricing",
      "pitch",
      "influencer rates",
      "cpm",
      "media kit",
    ],
    relatedToolIds: ["income-calculator", "invoice-generator", "utm-builder"],
    seoTitle: "Creator Sponsorship Rate Calculator — QRslice",
    seoDescription:
      "Calculate standard brand sponsorship rates for YouTube videos, Instagram reels, TikToks, and newsletters with pitch proposal formatter.",
    applicationCategory: "FinanceApplication",
  },
];

export function getToolById(id: string): ToolItem | undefined {
  return ALL_TOOLS.find((t) => t.id === id);
}

export function getToolByHref(href: string): ToolItem | undefined {
  return ALL_TOOLS.find((t) => t.href === href);
}

export function getRelatedTools(currentToolId: string, limit = 3): ToolItem[] {
  const current = getToolById(currentToolId);
  if (!current) return ALL_TOOLS.slice(0, limit);

  // First pick explicitly configured relatedToolIds
  const explicit = current.relatedToolIds
    .map((id) => getToolById(id))
    .filter((t): t is ToolItem => !!t && t.id !== currentToolId);

  if (explicit.length >= limit) {
    return explicit.slice(0, limit);
  }

  // Fallback to same-category tools
  const sameCategory = ALL_TOOLS.filter(
    (t) =>
      t.id !== currentToolId &&
      !explicit.some((e) => e.id === t.id) &&
      t.categories.some((c) => current.categories.includes(c)),
  );

  // Fill up with any other tools if needed
  const remaining = ALL_TOOLS.filter(
    (t) =>
      t.id !== currentToolId &&
      !explicit.some((e) => e.id === t.id) &&
      !sameCategory.some((s) => s.id === t.id),
  );

  return [...explicit, ...sameCategory, ...remaining].slice(0, limit);
}

export function searchTools(
  tools: ToolItem[],
  activeCategory: ToolCategoryId,
  searchQuery: string,
): ToolItem[] {
  const q = searchQuery.toLowerCase().trim();
  const terms = q.split(/\s+/).filter(Boolean);

  return tools.filter((tool) => {
    const matchesCategory = activeCategory === "all" || tool.categories.includes(activeCategory);

    if (!matchesCategory) return false;
    if (!q || terms.length === 0) return true;

    const catLabels = tool.categories
      .map((c) => {
        const catInfo = TOOL_CATEGORIES.find((tc) => tc.id === c);
        return catInfo ? catInfo.label : "";
      })
      .join(" ");

    const fullSearchableText = [
      tool.name,
      tool.tagline,
      tool.description,
      tool.categoryLabel,
      catLabels,
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();

    // Match either full query substring or all whitespace-separated search terms
    return (
      fullSearchableText.includes(q) || terms.every((term) => fullSearchableText.includes(term))
    );
  });
}

export function generateToolJsonLd(tool: ToolItem, host = PUBLIC_HOST) {
  const baseUrl =
    host.startsWith("http://") || host.startsWith("https://")
      ? host.replace(/\/$/, "")
      : `https://${host.replace(/\/$/, "")}`;
  const canonicalUrl = `${baseUrl}${tool.href}`;

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    headline: tool.tagline,
    description: tool.seoDescription || tool.description,
    url: canonicalUrl,
    applicationCategory: tool.applicationCategory || "UtilitiesApplication",
    operatingSystem: "All",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    softwareVersion: "1.0",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    creator: {
      "@type": "Organization",
      name: "QRslice",
      url: baseUrl,
    },
  };
}

export function buildToolHead(toolId: string, host = PUBLIC_HOST) {
  const tool = getToolById(toolId);
  if (!tool) {
    return {
      meta: [{ title: "Free Creator & QR Tools | QRslice" }],
      links: [],
      scripts: [],
    };
  }

  const baseUrl =
    host.startsWith("http://") || host.startsWith("https://")
      ? host.replace(/\/$/, "")
      : `https://${host.replace(/\/$/, "")}`;
  const canonicalUrl = `${baseUrl}${tool.href}`;
  const jsonLd = generateToolJsonLd(tool, baseUrl);

  const meta: Array<Record<string, string>> = [
    { title: tool.seoTitle },
    { name: "description", content: tool.seoDescription },
    { property: "og:title", content: tool.seoTitle },
    { property: "og:description", content: tool.seoDescription },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:site_name", content: "QRslice" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: tool.seoTitle },
    { name: "twitter:description", content: tool.seoDescription },
    { name: "robots", content: "index, follow" },
  ];

  const links = [{ rel: "canonical", href: canonicalUrl }];
  const scripts = [
    {
      type: "application/ld+json",
      children: JSON.stringify(jsonLd),
    },
  ];

  return { meta, links, scripts };
}
