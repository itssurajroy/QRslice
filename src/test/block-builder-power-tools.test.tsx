import { describe, expect, it, vi, beforeEach } from "vitest";
import { render as rtlRender, screen, fireEvent, waitFor } from "@testing-library/react";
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
import React from "react";
import type { Block, BlockData, Profile } from "@/lib/types";
import { PublicPageView } from "@/components/profile/PublicPageView";

// Mock router
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ to, children, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

// Mock server fns
vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return {
    ...actual,
    useServerFn: () => vi.fn(),
  };
});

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

describe("Power-User Block Builder Suite", () => {
  describe("Pinned Block Reordering & Prioritization", () => {
    it("renders pinned block at the very top of public link stack regardless of position", () => {
      const normalBlock: Block = {
        id: "block-normal",
        profile_id: "prof-1",
        type: "link",
        title: "Normal Link",
        url: "https://example.com/normal",
        image_url: null,
        product_id: null,
        price_inr: null,
        active: true,
        position: 0,
        data: {},
        created_at: new Date().toISOString(),
      };

      const pinnedBlock: Block = {
        id: "block-pinned",
        profile_id: "prof-1",
        type: "link",
        title: "Urgent Pinned Drop",
        url: "https://example.com/urgent",
        image_url: null,
        product_id: null,
        price_inr: null,
        active: true,
        position: 5, // Higher position index, but pinned
        data: { is_pinned: true },
        created_at: new Date().toISOString(),
      };

      render(
        <PublicPageView
          profile={mockProfile}
          blocks={[normalBlock, pinnedBlock]}
          products={[]}
          preview
        />,
      );

      const links = screen.getAllByRole("link");
      const linkTexts = links.map((l) => l.textContent);

      // Verify that Urgent Pinned Drop appears before Normal Link in the DOM order
      const pinnedIndex = linkTexts.findIndex((t) => t?.includes("Urgent Pinned Drop"));
      const normalIndex = linkTexts.findIndex((t) => t?.includes("Normal Link"));

      expect(pinnedIndex).toBeGreaterThanOrEqual(0);
      expect(normalIndex).toBeGreaterThan(pinnedIndex);
    });
  });

  describe("In-Page Block Search & Category Filtering Logic", () => {
    const sampleBlocks: Block[] = [
      {
        id: "b1",
        profile_id: "prof-1",
        type: "link",
        title: "Portfolio Website",
        url: "https://suraj.dev",
        image_url: null,
        product_id: null,
        price_inr: null,
        active: true,
        position: 0,
        data: { collection: "Dev" },
        created_at: "",
      },
      {
        id: "b2",
        profile_id: "prof-1",
        type: "poll",
        title: "Audience Poll",
        url: null,
        image_url: null,
        product_id: null,
        price_inr: null,
        active: true,
        position: 1,
        data: { poll_options: [{ id: "1", text: "Yes", votes: 0 }] },
        created_at: "",
      },
      {
        id: "b3",
        profile_id: "prof-1",
        type: "video",
        title: "Latest Vlog",
        url: "https://youtube.com/watch?v=123",
        image_url: null,
        product_id: null,
        price_inr: null,
        active: false,
        position: 2,
        data: {},
        created_at: "",
      },
    ];

    it("filters blocks matching query by title or type", () => {
      const filter = (blocks: Block[], query: string) => {
        const q = query.toLowerCase().trim();
        return blocks.filter((b) => {
          const d = (b.data ?? {}) as BlockData;
          return (
            (b.title ?? "").toLowerCase().includes(q) ||
            (b.url ?? "").toLowerCase().includes(q) ||
            b.type.toLowerCase().includes(q) ||
            (d.collection ?? "").toLowerCase().includes(q)
          );
        });
      };

      expect(filter(sampleBlocks, "portfolio")).toHaveLength(1);
      expect(filter(sampleBlocks, "poll")).toHaveLength(1);
      expect(filter(sampleBlocks, "youtube")).toHaveLength(1);
      expect(filter(sampleBlocks, "nonexistent")).toHaveLength(0);
    });

    it("filters blocks by status and categories", () => {
      const activeBlocks = sampleBlocks.filter((b) => b.active);
      const inactiveBlocks = sampleBlocks.filter((b) => !b.active);
      const mediaBlocks = sampleBlocks.filter((b) =>
        ["image", "video", "audio", "social"].includes(b.type),
      );

      expect(activeBlocks).toHaveLength(2);
      expect(inactiveBlocks).toHaveLength(1);
      expect(mediaBlocks).toHaveLength(1);
      expect(mediaBlocks[0]?.title).toBe("Latest Vlog");
    });
  });
});
