import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// PublicPageView branding renders Logo, which reads site settings via
// React Query, so every render (and rerender) needs a QueryClientProvider.
const renderWithClient = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrap = (el: React.ReactElement) =>
    React.createElement(QueryClientProvider, { client: qc }, el);
  const result = render(wrap(ui));
  return { ...result, rerender: (el: React.ReactElement) => result.rerender(wrap(el)) };
};
import {
  parseVideoUrl,
  parseAudioUrl,
  calculateCountdown,
  sanitizeHtml,
  generateProfileSchema,
} from "@/lib/media";
import { buildProfileHead } from "@/routes/$username";
import { PublicPageView } from "@/components/profile/PublicPageView";
import type { Block, Profile } from "@/lib/types";

const mockProfile: Omit<Profile, "user_id"> = {
  id: "prof-creator-1",
  username: "supercreator",
  display_name: "Super Creator",
  bio: "Anime musician and streamer creating lo-fi beats and digital packs.",
  avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
  theme: "violet",
  background: null,
  upi_id: "creator@okhdfc",
  instagram: "https://instagram.com/supercreator",
  youtube: "https://youtube.com/@supercreator",
  x_url: "https://x.com/supercreator",
  linkedin: "https://linkedin.com/in/supercreator",
  plan: "business",
  custom_domain: null,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-06-01T00:00:00.000Z",
  active: true,
  remove_branding: true,
  qr_color: "#7C3AED",
  verified_badge: "gold",
  verified_at: "2026-06-01T00:00:00.000Z",
  verified_category: "creator",
};

describe("Phase 3: Creator Media, Blocks & Customization Suite", () => {
  describe("1. Video Embed URL Parsing (parseVideoUrl)", () => {
    it("parses standard YouTube watch URLs", () => {
      const res = parseVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("youtube");
      expect(res?.id).toBe("dQw4w9WgXcQ");
      expect(res?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
      expect(res?.aspectRatio).toBe("16:9");
      expect(res?.isShort).toBe(false);
    });

    it("parses youtu.be shortlinks", () => {
      const res = parseVideoUrl("https://youtu.be/dQw4w9WgXcQ");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("youtube");
      expect(res?.id).toBe("dQw4w9WgXcQ");
      expect(res?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
      expect(res?.aspectRatio).toBe("16:9");
    });

    it("parses YouTube Shorts with vertical 9:16 aspect ratio", () => {
      const res = parseVideoUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("youtube");
      expect(res?.id).toBe("dQw4w9WgXcQ");
      expect(res?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
      expect(res?.aspectRatio).toBe("9:16");
      expect(res?.isShort).toBe(true);
    });

    it("parses Vimeo video URLs", () => {
      const res = parseVideoUrl("https://vimeo.com/76979871");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("vimeo");
      expect(res?.id).toBe("76979871");
      expect(res?.embedUrl).toBe("https://player.vimeo.com/video/76979871");
      expect(res?.aspectRatio).toBe("16:9");
    });

    it("parses Vimeo player embed URLs", () => {
      const res = parseVideoUrl("https://player.vimeo.com/video/76979871");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("vimeo");
      expect(res?.id).toBe("76979871");
      expect(res?.embedUrl).toBe("https://player.vimeo.com/video/76979871");
    });

    it("parses TikTok video URLs with vertical 9:16 aspect ratio", () => {
      const res = parseVideoUrl("https://www.tiktok.com/@creator/video/7106594312292453675");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("tiktok");
      expect(res?.id).toBe("7106594312292453675");
      expect(res?.embedUrl).toBe("https://www.tiktok.com/embed/v2/7106594312292453675");
      expect(res?.aspectRatio).toBe("9:16");
    });

    it("returns null for invalid, non-safe, or unsupported video links", () => {
      expect(parseVideoUrl("")).toBeNull();
      expect(parseVideoUrl("javascript:alert(1)")).toBeNull();
      expect(parseVideoUrl("https://example.com/not-a-video")).toBeNull();
      expect(parseVideoUrl(null)).toBeNull();
    });
  });

  describe("2. Audio Embed URL Parsing (parseAudioUrl)", () => {
    it("parses Spotify track URLs into compact player embed", () => {
      const res = parseAudioUrl("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("spotify");
      expect(res?.embedUrl).toContain(
        "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT",
      );
      expect(res?.height).toBe(152);
    });

    it("parses Spotify album/playlist URLs into expanded player embed", () => {
      const res = parseAudioUrl("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("spotify");
      expect(res?.embedUrl).toContain(
        "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M",
      );
      expect(res?.height).toBe(352);
    });

    it("parses SoundCloud track URLs into widget embed", () => {
      const res = parseAudioUrl("https://soundcloud.com/artist/lofi-chill-beat");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("soundcloud");
      expect(res?.embedUrl).toContain("w.soundcloud.com/player/?url=");
      expect(res?.embedUrl).toContain(
        encodeURIComponent("https://soundcloud.com/artist/lofi-chill-beat"),
      );
      expect(res?.height).toBe(166);
    });

    it("parses Apple Music album/track URLs into embed player", () => {
      const res = parseAudioUrl("https://music.apple.com/us/album/song-title/123456789");
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("apple_music");
      expect(res?.embedUrl).toContain(
        "https://embed.music.apple.com/us/album/song-title/123456789",
      );
      expect(res?.height).toBe(380);
    });

    it("parses Apple Music URLs with www or individual track query params", () => {
      const res = parseAudioUrl(
        "https://www.music.apple.com/jp/album/album-name/123456789?i=987654321",
      );
      expect(res).not.toBeNull();
      expect(res?.provider).toBe("apple_music");
      expect(res?.embedUrl).toContain(
        "https://embed.music.apple.com/jp/album/album-name/123456789?i=987654321",
      );
      expect(res?.height).toBe(175);
    });

    it("returns null for invalid audio URLs", () => {
      expect(parseAudioUrl("")).toBeNull();
      expect(parseAudioUrl("https://random.com/song.mp3")).toBeNull();
      expect(parseAudioUrl(null)).toBeNull();
    });
  });

  describe("3. Countdown Timer Calculation (calculateCountdown)", () => {
    it("calculates exact days, hours, minutes, and seconds for future dates", () => {
      const now = new Date("2026-11-17T12:00:00.000Z").getTime();
      // Target is exactly 2 days, 3 hours, 4 minutes, and 5 seconds later
      const target = new Date("2026-11-19T15:04:05.000Z").getTime();

      const res = calculateCountdown(target, now);
      expect(res.isExpired).toBe(false);
      expect(res.days).toBe(2);
      expect(res.hours).toBe(3);
      expect(res.minutes).toBe(4);
      expect(res.seconds).toBe(5);
      expect(res.totalMs).toBe(target - now);
    });

    it("flags past dates as expired with zeroed counters", () => {
      const now = new Date("2026-11-17T12:00:00.000Z").getTime();
      const past = new Date("2026-11-10T12:00:00.000Z").getTime();

      const res = calculateCountdown(past, now);
      expect(res.isExpired).toBe(true);
      expect(res.days).toBe(0);
      expect(res.hours).toBe(0);
      expect(res.minutes).toBe(0);
      expect(res.seconds).toBe(0);
      expect(res.totalMs).toBe(0);
    });

    it("handles exactly 0 remaining milliseconds as expired", () => {
      const timestamp = 1763380800000;
      const res = calculateCountdown(timestamp, timestamp);
      expect(res.isExpired).toBe(true);
      expect(res.days).toBe(0);
    });

    it("handles invalid date strings gracefully without throwing", () => {
      const res = calculateCountdown("not-a-valid-date");
      expect(res.isExpired).toBe(true);
      expect(res.days).toBe(0);
      expect(res.totalMs).toBe(0);
    });
  });

  describe("4. HTML Sanitization (sanitizeHtml)", () => {
    it("strips script tags and inner contents", () => {
      const raw = '<div>Safe text<script>alert("xss")</script> and more</div>';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<script");
      expect(clean).not.toContain("alert");
      expect(clean).toContain("Safe text and more");
    });

    it("strips inline event listeners like onerror and onclick", () => {
      const raw =
        '<img src="https://example.com/pic.jpg" onerror="alert(1)" onclick="run()" alt="photo" />';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("onerror");
      expect(clean).not.toContain("onclick");
      expect(clean).toContain('src="https://example.com/pic.jpg"');
    });

    it("strips event listeners using slash separators without whitespace", () => {
      const raw = '<svg/onload=alert(1)><img/src="x"/onerror=alert(2)>';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("onload");
      expect(clean).not.toContain("onerror");
      expect(clean).not.toContain("alert");
    });

    it("strips unclosed script and style tags", () => {
      const raw =
        '<p>Normal text</p><script src="https://evil.com/xss.js"><style>body { color: red; }';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<script");
      expect(clean).not.toContain("<style");
      expect(clean).toContain("<p>Normal text</p>");
    });

    it("strips javascript: URIs in anchor links", () => {
      const raw = '<a href="javascript:alert(1)">Click Me</a>';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("javascript:");
      expect(clean).toContain("Click Me");
    });

    it("strips unsafe embeds, objects, applets, and style tags", () => {
      const raw =
        '<style>body { display: none; }</style><object data="evil.swf"></object><p>Hello</p>';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<style");
      expect(clean).not.toContain("<object");
      expect(clean).toContain("<p>Hello</p>");
    });

    it("preserves safe HTML markup including headings, links, and bold text", () => {
      const raw =
        '<h3>VIP Announcement</h3><p>Check out our <b>latest</b> release: <a href="https://example.com">Visit site</a></p>';
      const clean = sanitizeHtml(raw);
      expect(clean).toContain("<h3>VIP Announcement</h3>");
      expect(clean).toContain("<b>latest</b>");
      expect(clean).toContain(
        '<a href="https://example.com" rel="noopener noreferrer">Visit site</a>',
      );
    });
  });

  describe("5. Schema.org JSON-LD Structured Data & Metadata", () => {
    it("generates Schema.org ProfilePage and Person metadata correctly", () => {
      const schema = generateProfileSchema(mockProfile);
      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("ProfilePage");
      expect(schema.dateCreated).toBe(mockProfile.created_at);
      expect(schema.mainEntity["@type"]).toBe("Person");
      expect(schema.mainEntity.name).toBe("Super Creator");
      expect(schema.mainEntity.alternateName).toBe("@supercreator");
      expect(schema.mainEntity.url).toBe("https://qrslice.com/supercreator");
      expect(schema.mainEntity.sameAs).toEqual([
        "https://instagram.com/supercreator",
        "https://youtube.com/@supercreator",
        "https://x.com/supercreator",
        "https://linkedin.com/in/supercreator",
      ]);
    });

    it("builds comprehensive head tags with canonical link, OG, and Twitter card", () => {
      const head = buildProfileHead(mockProfile);
      expect(head.meta).toBeDefined();

      const metaMap = new Map<string, string>();
      for (const m of head.meta) {
        if ("title" in m) metaMap.set("title", m.title as string);
        if ("name" in m) metaMap.set(`name:${m.name}`, m.content as string);
        if ("property" in m) metaMap.set(`prop:${m.property}`, m.content as string);
      }

      expect(metaMap.get("title")).toBe("Super Creator | QRslice");
      expect(metaMap.get("prop:og:title")).toBe("Super Creator | QRslice");
      expect(metaMap.get("prop:og:type")).toBe("profile");
      expect(metaMap.get("prop:og:url")).toBe("https://qrslice.com/supercreator");
      expect(metaMap.get("prop:og:image")).toBe(mockProfile.avatar_url);
      expect(metaMap.get("name:twitter:card")).toBe("summary_large_image");

      // Canonical link check
      expect(head.links).toEqual([{ rel: "canonical", href: "https://qrslice.com/supercreator" }]);

      // JSON-LD script check
      expect(head.scripts).toBeDefined();
      const scripts = head.scripts ?? [];
      expect(scripts[0]?.type).toBe("application/ld+json");
      const parsed = JSON.parse((scripts[0]?.children as string) || "{}");
      expect(parsed["@type"]).toBe("ProfilePage");
    });
  });

  describe("6. PublicPageView Enriched Block Rendering", () => {
    it("renders video embeds with responsive iframe", () => {
      const videoBlock: Block = {
        id: "vb-1",
        profile_id: mockProfile.id,
        type: "video",
        title: "Latest Stream Highlight",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {},
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "free" },
          blocks: [videoBlock],
          products: [],
        }),
      );

      expect(screen.getByText("Latest Stream Highlight")).toBeDefined();
      const iframe = screen.getByTitle(
        /latest stream highlight|youtube video/i,
      ) as HTMLIFrameElement;
      expect(iframe).toBeDefined();
      expect(iframe.src).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    });

    it("renders audio embeds with music player iframe", () => {
      const audioBlock: Block = {
        id: "ab-1",
        profile_id: mockProfile.id,
        type: "audio",
        title: "Featured Album",
        url: "https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3",
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {},
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "pro" },
          blocks: [audioBlock],
          products: [],
        }),
      );

      expect(screen.getByText("Featured Album")).toBeDefined();
      const iframe = screen.getByTitle(/featured album|spotify player/i) as HTMLIFrameElement;
      expect(iframe).toBeDefined();
      expect(iframe.src).toContain("open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3");
    });

    it("renders price list block with items, currency symbols, and actions", () => {
      const onLinkClick = vi.fn();
      const priceListBlock: Block = {
        id: "pl-1",
        profile_id: mockProfile.id,
        type: "price_list",
        title: "Creator Offerings",
        url: null,
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {
          items: [
            {
              title: "1-on-1 Consultation",
              description: "45-minute live stream strategy call",
              price: 1500,
              currency: "INR",
              button_text: "Book",
              url: "https://calendly.com/supercreator",
            },
            {
              title: "Digital Audio Stem Pack",
              description: "Exclusive WAV stems and synth presets",
              price: 25,
              currency: "USD",
              button_text: "Get Stems",
              url: "https://store.supercreator.com/stems",
            },
          ],
        },
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "pro" },
          blocks: [priceListBlock],
          products: [],
          actions: { onLinkClick },
        }),
      );

      expect(screen.getByText("Creator Offerings")).toBeDefined();
      expect(screen.getByText("1-on-1 Consultation")).toBeDefined();
      expect(screen.getByText("45-minute live stream strategy call")).toBeDefined();
      expect(screen.getByText("₹1500")).toBeDefined();

      expect(screen.getByText("Digital Audio Stem Pack")).toBeDefined();
      expect(screen.getByText("$25")).toBeDefined();

      const bookBtn = screen.getByText("Book");
      fireEvent.click(bookBtn);
      expect(onLinkClick).toHaveBeenCalledWith(priceListBlock, "https://calendly.com/supercreator");
    });

    it("renders live countdown timer block and handles expired state", () => {
      // Future drop countdown
      const futureDate = new Date(Date.now() + 86400000 * 3).toISOString();
      const countdownBlock: Block = {
        id: "cd-1",
        profile_id: mockProfile.id,
        type: "countdown",
        title: "Merch Drop Countdown",
        url: "https://store.supercreator.com",
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {
          target_date: futureDate,
          expired_message: "Drop is now available!",
          button_text: "Visit Store",
        },
        created_at: new Date().toISOString(),
      };

      const { rerender } = renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "business" },
          blocks: [countdownBlock],
          products: [],
        }),
      );

      expect(screen.getByText(/Merch Drop Countdown/i)).toBeDefined();
      expect(screen.getByText("DAYS")).toBeDefined();
      expect(screen.getByText("HOURS")).toBeDefined();
      expect(screen.getByText("Visit Store")).toBeDefined();

      // Expired countdown block
      const expiredBlock: Block = {
        ...countdownBlock,
        id: "cd-2",
        data: {
          target_date: new Date(Date.now() - 10000).toISOString(),
          expired_message: "Drop is Live Now!",
        },
      };

      rerender(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "business" },
          blocks: [expiredBlock],
          products: [],
        }),
      );

      expect(screen.getByText("Drop is Live Now!")).toBeDefined();

      // Countdown timer must be locked on Pro and Free plans (requires Business)
      rerender(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "pro" },
          blocks: [countdownBlock],
          products: [],
        }),
      );
      expect(screen.queryByText(/Merch Drop Countdown/i)).toBeNull();

      rerender(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "free" },
          blocks: [countdownBlock],
          products: [],
        }),
      );
      expect(screen.queryByText(/Merch Drop Countdown/i)).toBeNull();
    });

    it("renders sanitized custom HTML block on paid plan and locks on free plan", () => {
      const customHtmlBlock: Block = {
        id: "ch-1",
        profile_id: mockProfile.id,
        type: "custom_html",
        title: null,
        url: null,
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {
          html: '<div data-testid="custom-banner" class="bg-violet-900 text-white font-bold p-3">Anime Watch Party Live!</div>',
        },
        created_at: new Date().toISOString(),
      };

      // Pro / Business plan: custom HTML renders
      const { rerender } = renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "pro" },
          blocks: [{ ...customHtmlBlock, title: "Special Broadcast" }],
          products: [],
        }),
      );

      expect(screen.getByTestId("custom-html-block")).toBeDefined();
      // The sanitizer strips non-allowlisted attributes such as data-testid.
      expect(screen.queryByTestId("custom-banner")).toBeNull();
      expect(screen.getByText("Special Broadcast")).toBeDefined();
      expect(screen.getByText(/Anime Watch Party Live!/i)).toBeDefined();

      // Free plan: custom HTML is locked and does not render
      rerender(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "free" },
          blocks: [customHtmlBlock],
          products: [],
        }),
      );

      expect(screen.queryByTestId("custom-html-block")).toBeNull();
      expect(screen.queryByText(/Anime Watch Party Live!/i)).toBeNull();
    });

    it("renders social grid block with channels in card layout", () => {
      const socialGridBlock: Block = {
        id: "sg-1",
        profile_id: mockProfile.id,
        type: "social_grid",
        title: "Join the Community",
        url: null,
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: {
          columns: 2,
          grid_items: [
            {
              network: "youtube",
              label: "YouTube Main",
              handle: "@supercreator",
              url: "https://youtube.com/@supercreator",
            },
            {
              network: "instagram",
              label: "Instagram Visuals",
              handle: "@supercreator",
              url: "https://instagram.com/supercreator",
            },
          ],
        },
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "free" },
          blocks: [socialGridBlock],
          products: [],
        }),
      );

      expect(screen.getByText("Join the Community")).toBeDefined();
      expect(screen.getByText("YouTube Main")).toBeDefined();
      expect(screen.getByText("Instagram Visuals")).toBeDefined();
    });

    it("renders multi-page tabs navigation seamlessly on Business plan and filters tab views", () => {
      const linkBlock: Block = {
        id: "l-1",
        profile_id: mockProfile.id,
        type: "link",
        title: "Latest Music Release",
        url: "https://example.com/music",
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 0,
        active: true,
        data: { tab: "links" },
        created_at: new Date().toISOString(),
      };

      const priceListBlock: Block = {
        id: "pl-2",
        profile_id: mockProfile.id,
        type: "price_list",
        title: "Studio Services",
        url: null,
        image_url: null,
        product_id: null,
        price_inr: null,
        position: 1,
        active: true,
        data: {
          tab: "shop",
          items: [{ title: "Custom Mix & Master", price: 5000, currency: "INR" }],
        },
        created_at: new Date().toISOString(),
      };

      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "business" },
          blocks: [linkBlock, priceListBlock],
          products: [],
        }),
      );

      // Verify business navigation tabs are present. There is no Shop
      // tab in the subscription-only launch.
      expect(screen.getByRole("navigation", { name: /creator page tabs/i })).toBeDefined();
      expect(screen.getByRole("button", { name: "Links" })).toBeDefined();
      expect(screen.queryByRole("button", { name: "Shop" })).toBeNull();
      expect(screen.getByRole("button", { name: "About" })).toBeDefined();
      expect(screen.getByRole("button", { name: "Contact" })).toBeDefined();

      // On initial "Links" tab both blocks show: a legacy tab:"shop"
      // assignment now lands on Links instead of disappearing.
      expect(screen.getByText("Latest Music Release")).toBeDefined();
      expect(screen.getByText("Studio Services")).toBeDefined();

      // Switch to "About" tab: link/price-list blocks are filtered out
      fireEvent.click(screen.getByRole("button", { name: "About" }));
      expect(screen.queryByText("Latest Music Release")).toBeNull();
      expect(screen.queryByText("Studio Services")).toBeNull();

      // Back to "Links": both return
      fireEvent.click(screen.getByRole("button", { name: "Links" }));
      expect(screen.getByText("Latest Music Release")).toBeDefined();
      expect(screen.getByText("Studio Services")).toBeDefined();
    });

    it("does NOT show multi-page navigation tabs on Free plan", () => {
      renderWithClient(
        React.createElement(PublicPageView, {
          profile: { ...mockProfile, plan: "free" },
          blocks: [],
          products: [],
        }),
      );

      expect(screen.queryByRole("navigation", { name: /creator page tabs/i })).toBeNull();
    });
  });
});
