import type { Database } from "@/integrations/supabase/types";
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Block = Database["public"]["Tables"]["blocks"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductFile = Database["public"]["Tables"]["product_files"]["Row"];
export type DownloadToken = Database["public"]["Tables"]["download_tokens"]["Row"];
export type PayoutSettings = Database["public"]["Tables"]["payout_settings"]["Row"];
export type Payout = Database["public"]["Tables"]["payouts"]["Row"];
export type DiscountCode = Database["public"]["Tables"]["discount_codes"]["Row"];
export type VerifiedBadge = "none" | "blue" | "gold";

export interface VerificationRequest {
  id: string;
  profile_id: string;
  user_id: string;
  requested_badge: "blue" | "gold";
  category: string;
  evidence_url?: string;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}
export type MediaKit = Database["public"]["Tables"]["media_kits"]["Row"];
export type Campaign = Database["public"]["Tables"]["campaigns"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export type DynamicQr = Database["public"]["Tables"]["dynamic_qrs"]["Row"] & {
  total_scans?: number;
  last_scanned_at?: string | null;
  campaign?: Campaign | null;
};
export type DynamicQrScan = Database["public"]["Tables"]["dynamic_qr_scans"]["Row"];
export interface DynamicQrStyle {
  presetId?: string;
  darkColor?: string;
  lightColor?: string;
  gradientTo?: string;
  moduleStyle?: "square" | "rounded" | "dots";
  eyeStyle?: "rounded" | "square" | "dot";
  backgroundShape?: "rounded-card" | "square" | "circle" | "heart";
  shapeTint?: string;
  frameStyle?: "banner-top" | "banner-bottom" | "card" | "none";
  frameLabel?: string;
  frameColor?: string;
  logoUrl?: string;
  logoHaloShape?: "circle" | "square";
}
export type PublicProduct = Omit<Product, "file_url">;

export interface PriceListItem {
  id?: string;
  title?: string;
  description?: string;
  price?: number | string;
  currency?: "INR" | "USD" | string;
  button_text?: string;
  url?: string;
}

export interface SocialGridItem {
  id?: string;
  network?: string;
  label?: string;
  url?: string;
  handle?: string;
}

export type BlockData = {
  icon?: string;
  caption?: string;
  button_text?: string;
  upi_id?: string;
  is_grid?: boolean;
  socials?: { network: string; url: string }[];
  // Price List
  items?: PriceListItem[];
  // Video & Audio
  provider?: "youtube" | "vimeo" | "tiktok" | "spotify" | "soundcloud" | "apple_music" | string;
  aspect_ratio?: "16:9" | "9:16" | "1:1" | string;
  // Countdown
  target_date?: string;
  label?: string;
  expired_message?: string;
  // Custom HTML
  html?: string;
  // Social Grid
  grid_items?: SocialGridItem[];
  columns?: 2 | 3 | 4;
  // Multi-page navigation tab assignment
  tab?: string;
  // Scheduling & Expiry (Feature 2)
  scheduled_start?: string | null;
  scheduled_end?: string | null;
  // UTM tracking per link (Feature 3)
  utm?: {
    enabled?: boolean;
    source?: string;
    medium?: string;
    campaign?: string;
  };
  // Collections (Feature 4)
  collection?: string | null;
  // Poll block (Feature 6)
  poll_question?: string;
  poll_options?: { id: string; text: string; votes: number }[];
  // Announcement bar (Feature 6)
  announcement_badge?: string;
  announcement_message?: string;
  announcement_link?: string;
  announcement_button_text?: string;
  // Per-link QR Code (Feature 3)
  qr_code?: string;
  // Pinning to top
  is_pinned?: boolean;
};
