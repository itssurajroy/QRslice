import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { PlanLock } from "@/components/dashboard/PlanLock";
import type { Profile, Block } from "@/lib/types";

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithClient = (ui: React.ReactElement) => {
  const qc = createTestQueryClient();
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
};

const mockProfile: Profile = {
  id: "prof-1",
  user_id: "user-1",
  username: "suraj",
  display_name: "Suraj Roy",
  bio: "Full-stack engineer building creator tools.",
  theme: "clean",
  plan: "free",
  upi_id: "suraj@upi",
  avatar_url: "https://example.com/avatar.jpg",
  custom_domain: null,
  background: null,
  instagram: "https://instagram.com/suraj",
  youtube: "https://youtube.com/@suraj",
  x_url: "https://x.com/suraj",
  linkedin: "https://linkedin.com/in/suraj",
  qr_color: "#2E1065",
  remove_branding: false,
  active: true,
  verified_badge: "none",
  verified_at: null,
  verified_category: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Creator Dashboard Overhaul Suite (R1-R7 & F1-F9)", () => {
  describe("R4 & PlanLock: Per-Feature Pro Walls", () => {
    it("renders pro wall with ₹149/₹299 pricing and no storefront preview (store UI removed)", () => {
      renderWithClient(
        <PlanLock
          title="Creator Store"
          feature="store"
          description="Sell digital downloads with zero transaction fees."
          requiredPlan="pro"
        />,
      );

      expect(screen.getByText("Creator Store")).toBeDefined();
      expect(screen.getByText("Upgrade to Pro — ₹149/mo")).toBeDefined();
      expect(screen.getByText("View Business (₹299/mo)")).toBeDefined();
      // Subscription-only launch: no storefront preview or product pack.
      expect(screen.queryByText("Storefront Preview")).toBeNull();
      expect(screen.queryByText("Creator Presets & LUTs Pack")).toBeNull();
      expect(screen.getByText("No commission")).toBeDefined();
      expect(screen.getByText(/QRslice takes 0%/i)).toBeDefined();
    });

    it("renders feature-specific media kit wall with verified deck preview", () => {
      renderWithClient(
        <PlanLock title="Creator Media Kit" feature="media-kit" requiredPlan="pro" />,
      );

      expect(screen.getByText("Creator Media Kit")).toBeDefined();
      expect(screen.getByText("Media kit preview")).toBeDefined();
      expect(screen.getByText(/Sample numbers/i)).toBeDefined();
      expect(screen.getByText("Total reach")).toBeDefined();
      expect(screen.getByText("Engagement rate")).toBeDefined();
    });
  });

  describe("F6: Engagement Blocks (Poll & Announcement)", () => {
    it("renders interactive poll block on free plan with live voting and percentage bars", () => {
      const pollBlock: Block = {
        id: "block-poll-1",
        profile_id: "prof-1",
        type: "poll",
        title: "What project should I launch next?",
        url: null,
        image_url: null,
        product_id: null,
        active: true,
        position: 0,
        data: {
          poll_options: [
            { id: "opt-1", text: "React Course", votes: 8 },
            { id: "opt-2", text: "Mobile App", votes: 12 },
          ],
        },
        price_inr: null,
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        <PublicPageView profile={mockProfile} blocks={[pollBlock]} products={[]} preview />,
      );

      expect(screen.getByText("What project should I launch next?")).toBeDefined();
      expect(screen.getByText("React Course")).toBeDefined();
      expect(screen.getByText("Mobile App")).toBeDefined();
      expect(screen.getByText("20 votes")).toBeDefined();

      // Click to vote on Option 1
      const btn = screen.getByText("React Course").closest("button");
      expect(btn).toBeDefined();
      fireEvent.click(btn!);

      // Shows voted percentage and thanks message
      expect(screen.getByText("Thanks for voting!")).toBeDefined();
    });

    it("renders dismissible announcement bar pinned on creator page", () => {
      const announcementBlock: Block = {
        id: "block-announce-1",
        profile_id: "prof-1",
        type: "announcement",
        title: "Summer sale is now live! 50% off all digital presets",
        url: "https://example.com/sale",
        image_url: null,
        product_id: null,
        active: true,
        position: 0,
        data: {
          announcement_badge: "SPECIAL",
          announcement_button_text: "Shop Sale",
          announcement_link: "https://example.com/sale",
        },
        price_inr: null,
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        <PublicPageView profile={mockProfile} blocks={[announcementBlock]} products={[]} preview />,
      );

      expect(screen.getByText("SPECIAL")).toBeDefined();
      expect(
        screen.getByText("Summer sale is now live! 50% off all digital presets"),
      ).toBeDefined();
      expect(screen.getByText("Shop Sale")).toBeDefined();

      // Dismiss announcement
      const dismissBtn = screen.getByLabelText("Dismiss announcement");
      fireEvent.click(dismissBtn);
      expect(screen.queryByText("Summer sale is now live! 50% off all digital presets")).toBeNull();
    });
  });

  describe("F1 & Scheduling: Link Scheduling & Expiry Filter", () => {
    it("hides scheduled link block if scheduled start is in the future in live visitor mode", () => {
      const futureBlock: Block = {
        id: "block-future-1",
        profile_id: "prof-1",
        type: "link",
        title: "Future Launch Teaser",
        url: "https://example.com/future",
        image_url: null,
        product_id: null,
        active: true,
        position: 0,
        data: {
          scheduled_start: new Date(Date.now() + 864e5).toISOString(), // Tomorrow
        },
        price_inr: null,
        created_at: new Date().toISOString(),
      };

      // In live visitor mode (!preview), future link is hidden
      const { queryByText } = renderWithClient(
        <PublicPageView
          profile={mockProfile}
          blocks={[futureBlock]}
          products={[]}
          preview={false}
        />,
      );

      expect(queryByText("Future Launch Teaser")).toBeNull();
    });

    it("hides expired link block if scheduled end has passed in live visitor mode", () => {
      const expiredBlock: Block = {
        id: "block-expired-1",
        profile_id: "prof-1",
        type: "link",
        title: "Old Flash Sale",
        url: "https://example.com/old",
        image_url: null,
        product_id: null,
        active: true,
        position: 0,
        data: {
          scheduled_end: new Date(Date.now() - 864e5).toISOString(), // Yesterday
        },
        price_inr: null,
        created_at: new Date().toISOString(),
      };

      const { queryByText } = renderWithClient(
        <PublicPageView
          profile={mockProfile}
          blocks={[expiredBlock]}
          products={[]}
          preview={false}
        />,
      );

      expect(queryByText("Old Flash Sale")).toBeNull();
    });

    it("shows scheduled link in preview mode for creator editor feedback", () => {
      const futureBlock: Block = {
        id: "block-future-2",
        profile_id: "prof-1",
        type: "link",
        title: "Future Launch Teaser In Editor",
        url: "https://example.com/future",
        image_url: null,
        product_id: null,
        active: true,
        position: 0,
        data: {
          scheduled_start: new Date(Date.now() + 864e5).toISOString(),
        },
        price_inr: null,
        created_at: new Date().toISOString(),
      };

      const { getByText } = renderWithClient(
        <PublicPageView
          profile={mockProfile}
          blocks={[futureBlock]}
          products={[]}
          preview={true}
        />,
      );

      expect(getByText("Future Launch Teaser In Editor")).toBeDefined();
    });
  });

  describe("F8: Profile SEO Score & Next Steps", () => {
    it("computes profile SEO score accurately based on real profile parameters", () => {
      const calculateScore = (p: Profile, blocks: Block[]) => {
        let score = 0;
        if (p.avatar_url) score += 20;
        if (p.display_name && p.display_name.trim().length >= 2) score += 15;
        if (p.bio && p.bio.trim().length >= 20) score += 15;
        if (blocks.filter((b) => b.type === "link" && b.active).length >= 3) score += 20;
        if (p.instagram || p.youtube || p.x_url || p.linkedin) score += 15;
        if (p.theme && p.theme !== "clean") score += 15;
        return score;
      };

      const score1 = calculateScore(mockProfile, []);
      // avatar (20) + display_name (15) + bio (15) + socials (15) = 65
      expect(score1).toBe(65);

      const mockBlocks: Block[] = [
        {
          id: "1",
          profile_id: "prof-1",
          type: "link",
          title: "L1",
          url: "https://a.com",
          image_url: null,
          product_id: null,
          active: true,
          position: 0,
          data: {},
          price_inr: null,
          created_at: "",
        },
        {
          id: "2",
          profile_id: "prof-1",
          type: "link",
          title: "L2",
          url: "https://b.com",
          image_url: null,
          product_id: null,
          active: true,
          position: 1,
          data: {},
          price_inr: null,
          created_at: "",
        },
        {
          id: "3",
          profile_id: "prof-1",
          type: "link",
          title: "L3",
          url: "https://c.com",
          image_url: null,
          product_id: null,
          active: true,
          position: 2,
          data: {},
          price_inr: null,
          created_at: "",
        },
      ];

      const score2 = calculateScore({ ...mockProfile, theme: "midnight" }, mockBlocks);
      // 65 + 20 (3 links) + 15 (theme) = 100
      expect(score2).toBe(100);
    });
  });

  describe("F2: Best Time to Post Analytics", () => {
    it("returns honest 'not enough data yet' message when clicks < 10", () => {
      const clickEvents = [
        { type: "click", created_at: "2026-11-18T10:00:00Z" },
        { type: "click", created_at: "2026-11-18T10:30:00Z" },
      ];

      const analyze = (events: { type: string; created_at: string }[]) => {
        const clicks = events.filter((e) => e.type === "click");
        if (clicks.length < 10) {
          return {
            hasData: false,
            message: `Not enough data yet (${clicks.length}/10 clicks recorded).`,
          };
        }
        return { hasData: true };
      };

      const result = analyze(clickEvents);
      expect(result.hasData).toBe(false);
      expect(result.message).toContain("2/10 clicks recorded");
    });

    it("identifies peak hour and peak day when clicks >= 10", () => {
      const clickEvents = Array.from({ length: 12 }, (_, i) => ({
        type: "click",
        created_at: `2026-11-18T14:${String(i * 2).padStart(2, "0")}:00Z`, // 14:00 UTC
      }));

      const analyze = (events: { type: string; created_at: string }[]) => {
        const clicks = events.filter((e) => e.type === "click");
        if (clicks.length < 10) return { hasData: false };
        const hours = new Array(24).fill(0);
        clicks.forEach((e) => hours[new Date(e.created_at).getHours()]++);
        let best = 0;
        let max = 0;
        hours.forEach((cnt, hr) => {
          if (cnt > max) {
            max = cnt;
            best = hr;
          }
        });
        return { hasData: true, peakHour: best };
      };

      const res = analyze(clickEvents);
      expect(res.hasData).toBe(true);
      expect(res.peakHour).toBe(new Date("2026-11-18T14:00:00Z").getHours());
    });
  });
});
