import type { Block, Profile, PublicProduct } from "@/lib/types";

const now = new Date().toISOString();

export function sampleProfile(theme = "violet"): Omit<Profile, "user_id"> {
  return {
    id: "sample",
    username: "rohan_creates",
    display_name: "Rohan Kapoor",
    bio: "Filmmaker and digital creator. Sharing production insights, camera setups, and workflow guides.",
    avatar_url:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&h=240&fit=crop&crop=faces&q=80",
    theme,
    background: null,
    upi_id: "rohan@upi",
    instagram: "https://instagram.com",
    youtube: "https://youtube.com",
    x_url: "https://x.com",
    linkedin: "https://linkedin.com",
    plan: "pro",
    custom_domain: null,
    created_at: now,
    updated_at: now,
    active: true,
    qr_color: "#7C3AED",
    remove_branding: false,
    verified_badge: "blue",
    verified_at: now,
    verified_category: "creator",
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
    title: "Cinematic Film LUTs & Presets (2026)",
    slug: "cinematic-film-luts-presets-2026",
    summary: "18 custom cinema LUTs calibrated for Sony, Canon, and iPhone 16 Pro Log.",
    description: "18 custom cinema LUTs calibrated for Sony, Canon, and iPhone 16 Pro Log.",
    price_inr: 499,
    pay_what_you_want: false,
    min_price_inr: null,
    suggested_price_inr: null,
    status: "published",
    payment_url: "https://example.com",
    cover_url:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=300&fit=crop&q=80",
    image_url:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=300&fit=crop&q=80",
    created_at: now,
    updated_at: now,
  },
  {
    id: "prod-2",
    profile_id: "sample",
    creator_id: "sample-user",
    title: "The Solo Creator Roadmap (PDF Guide)",
    slug: "the-solo-creator-roadmap-pdf-guide",
    summary: "Proven tactics to land ₹50,000+ brand sponsorships in your first 6 months.",
    description: "Proven tactics to land ₹50,000+ brand sponsorships in your first 6 months.",
    price_inr: 799,
    pay_what_you_want: false,
    min_price_inr: null,
    suggested_price_inr: null,
    status: "published",
    payment_url: "https://example.com",
    cover_url:
      "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=400&h=300&fit=crop&q=80",
    image_url:
      "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=400&h=300&fit=crop&q=80",
    created_at: now,
    updated_at: now,
  },
];
