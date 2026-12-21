import type { Block, Profile, PublicProduct } from "@/lib/types";

const now = new Date().toISOString();

export function sampleProfile(theme = "violet"): Omit<Profile, "user_id"> {
  return {
    id: "sample",
    username: "aaravcreates",
    display_name: "Aarav Creates",
    bio: "Creator sharing studio tours, setup guides and weekly ideas. Links, newsletter and UPI support in one place.",
    avatar_url: null,
    theme,
    background: null,
    upi_id: "aarav@okhdfcbank",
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
  b("6", "upi", "Support my work (UPI)"),
  b("7", "qr", "Scan to Share Profile"),
];

// Store products are not part of the launch product; kept empty for
// caller compatibility until the future store rebuild.
export const sampleProducts: PublicProduct[] = [];
