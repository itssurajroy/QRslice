import React from "react";
import { describe, expect, it } from "vitest";
import { render as rtlRender, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// PublicPageView branding renders Logo, which reads site settings via
// React Query, so every render needs a QueryClientProvider.
const render = (ui: React.ReactElement) =>
  rtlRender(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  );
import { PublicPageView } from "@/components/profile/PublicPageView";
import { MediaKitView } from "@/components/profile/MediaKitView";
import type { Block, Profile } from "@/lib/types";

const baseProfile: Omit<Profile, "user_id"> = {
  id: "test-prof-1",
  username: "testcreator",
  display_name: "Test Creator",
  bio: "Creator bio here",
  avatar_url: null,
  theme: "violet",
  background: null,
  upi_id: "test@upi",
  instagram: "https://instagram.com/test",
  youtube: null,
  x_url: null,
  linkedin: null,
  plan: "free",
  custom_domain: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  active: true,
  remove_branding: false,
  qr_color: "#2E1065",
  verified_badge: "none",
  verified_at: null,
  verified_category: null,
};

describe("PublicPageView UI & Visibility Rules", () => {
  it("renders QRslice branding CTA on free plan", () => {
    render(
      <PublicPageView
        profile={{ ...baseProfile, plan: "free" }}
        blocks={[]}
        products={[]}
        preview
      />,
    );
    expect(
      screen.getByRole("link", { name: /Create your free QR & link in bio.*QRslice/i }),
    ).toBeDefined();
  });

  it("renders branding on paid plan when remove_branding is not true", () => {
    render(
      <PublicPageView
        profile={{ ...baseProfile, plan: "pro", remove_branding: false }}
        blocks={[]}
        products={[]}
        preview
      />,
    );
    expect(
      screen.getByRole("link", { name: /Create your free QR & link in bio.*QRslice/i }),
    ).toBeDefined();
  });

  it("hides branding on paid plan when remove_branding is true", () => {
    render(
      <PublicPageView
        profile={{ ...baseProfile, plan: "pro", remove_branding: true }}
        blocks={[]}
        products={[]}
        preview
      />,
    );
    expect(screen.queryByRole("link", { name: /Create your free QR & link in bio/i })).toBeNull();
  });

  it("renders UPI box by default when no UPI block exists and upi_id is present", () => {
    render(
      <PublicPageView
        profile={{ ...baseProfile, upi_id: "creator@okhdfc" }}
        blocks={[]}
        products={[]}
        preview
      />,
    );
    expect(screen.getByText(/Support My Work/i)).toBeDefined();
  });

  it("does NOT render UPI box if creator has a UPI block that is inactive", () => {
    const inactiveUpiBlock: Block = {
      id: "b1",
      profile_id: baseProfile.id,
      type: "upi",
      title: "Tip Jar",
      url: null,
      image_url: null,
      product_id: null,
      price_inr: null,
      position: 0,
      active: false,
      data: {},
      created_at: new Date().toISOString(),
    };
    render(
      <PublicPageView
        profile={{ ...baseProfile, upi_id: "creator@okhdfc" }}
        blocks={[inactiveUpiBlock]}
        products={[]}
        preview
      />,
    );
    expect(screen.queryByText(/Support My Work/i)).toBeNull();
  });

  it("does NOT render bottom QR if creator has an inactive QR block", () => {
    const inactiveQrBlock: Block = {
      id: "b2",
      profile_id: baseProfile.id,
      type: "qr",
      title: "QR",
      url: null,
      image_url: null,
      product_id: null,
      price_inr: null,
      position: 0,
      active: false,
      data: {},
      created_at: new Date().toISOString(),
    };
    render(
      <PublicPageView profile={baseProfile} blocks={[inactiveQrBlock]} products={[]} preview />,
    );
    expect(screen.queryByText(/Download QR/i)).toBeNull();
  });
});

describe("MediaKitView Verification", () => {
  it("displays 30-day metrics, profile reach, and contact inquiries", () => {
    render(
      <MediaKitView
        data={{
          profile: baseProfile,
          kit: {
            profile_id: baseProfile.id,
            niche: "Technology & AI",
            location: "Bengaluru, India",
            languages: "English, Hindi",
            contact_email: "collabs@creator.com",
            instagram_followers: 125000,
            youtube_subscribers: 85000,
            x_followers: 42000,
            linkedin_followers: 18000,
            avg_views: null,
            engagement_rate: null,
            past_brands: null,
            rate_post: null,
            rate_reel: null,
            rate_story: null,
            rate_video: null,
            updated_at: new Date().toISOString(),
          },
          views30: 50000,
          clicks30: 10000,
          links: [{ title: "Latest Tech Review", url: "https://youtube.com/watch?v=123" }],
        }}
      />,
    );
    expect(screen.getByText("Test Creator")).toBeDefined();
    expect(screen.getByText("Technology & AI")).toBeDefined();
    expect(screen.getByText("50,000")).toBeDefined();
    expect(screen.getByText("10,000")).toBeDefined();
    expect(screen.getByText("20.0%")).toBeDefined();
    expect(screen.getByText(/collabs@creator.com/i)).toBeDefined();
  });
});
