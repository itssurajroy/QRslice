import type { Block, Profile, PublicProduct } from "@/lib/types";

const now = new Date().toISOString();

export function sampleProfile(theme = "violet"): Omit<Profile, "user_id"> {
  return {
    id: "sample",
    username: "demo_creator",
    display_name: "Demo Creator",
    bio: "Sample QRslice profile preview. Share links, digital downloads, and direct UPI support from one page.",
    avatar_url: null,
    theme,
    background: null,
    upi_id: "demo@upi",
    instagram: "https://instagram.com",
    youtube: "https://youtube.com",
    x_url: "https://x.com",
    linkedin: "https://linkedin.com",
    plan: "pro",
    custom_domain: null,
    created_at: now,
    updated_at: now,
    active: true,
    qr_color: "#5738F5",
    remove_branding: false,
    verified_badge: "none",
    verified_at: null,
    verified_category: null,
  };
}

const b = (id: string, type: string, title: string, extra: Partial<Block> = {}): Block => ({
  id,
  profile_id: "sample",
  type,
  title,
  url: "https://example.com",
  image_url: null,
  price_inr: null,
  product_id: null,
  data: {},
  position: 0,
  active: true,
  created_at: now,
  ...extra,
});

export const sampleBlocks: Block[] = [
  b("1", "header", "Featured Projects"),
  b("2", "link", "Studio Tour & 4K Setup", {
    url: "https://youtube.com",
    data: {},
  }),
  b("3", "link", "Creator Notion System", {
    url: "https://example.com",
    data: {},
  }),
  b("4", "link", "Weekly Newsletter", {
    url: "https://example.com",
    data: {},
  }),
  b("5", "email", "Brand Pitch Deck", {
    data: { button_text: "Get Free Access" },
  }),
  b("6", "upi", "Support the Creator (UPI)"),
  b("7", "qr", "Scan to Share Profile"),
];

export const sampleProducts: PublicProduct[] = [
  {
    id: "prod-1",
    profile_id: "sample",
    creator_id: "sample-user",
    title: "Sample Preset Pack (Demo)",
    slug: "sample-preset-pack-demo",
    summary: "Example digital download with instant file delivery after payment.",
    description: "Example digital download with instant file delivery after payment.",
    price_inr: 499,
    pay_what_you_want: false,
    min_price_inr: null,
    suggested_price_inr: null,
    status: "published",
    payment_url: "https://example.com",
    cover_url: null,
    image_url: null,
    created_at: now,
    updated_at: now,
  },
  {
    id: "prod-2",
    profile_id: "sample",
    creator_id: "sample-user",
    title: "Sample PDF Guide (Demo)",
    slug: "sample-pdf-guide-demo",
    summary: "Example creator guide demonstrating digital storefront cards.",
    description: "Example creator guide demonstrating digital storefront cards.",
    price_inr: 299,
    pay_what_you_want: false,
    min_price_inr: null,
    suggested_price_inr: null,
    status: "published",
    payment_url: "https://example.com",
    cover_url: null,
    image_url: null,
    created_at: now,
    updated_at: now,
  },
];
