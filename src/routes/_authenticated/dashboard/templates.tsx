import { panelHead } from "@/lib/metadata";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Music,
  Dumbbell,
  Clapperboard,
  UtensilsCrossed,
  GraduationCap,
  Camera,
  BookOpen,
  Briefcase,
  Gamepad2,
  Radio,
  CheckCircle2,
  Layers,
  ArrowRight,
  Eye,
  Undo2,
  Search,
  X,
  Smartphone,
  Tablet,
  QrCode,
  ExternalLink,
  Check,
  Lock,
  Palette,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, useDash, useProfile, SAVE_ERROR } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { isPaid } from "@/lib/plans";
import {
  THEME_DEFS,
  FREE_THEMES,
  PRO_THEMES,
  themeById,
  type ThemeDef,
  type ThemeMood,
} from "@/lib/themes";
import type { Block, BlockData, Profile } from "@/lib/types";
import { PublicPageView } from "@/components/profile/PublicPageView";

export const Route = createFileRoute("/_authenticated/dashboard/templates")({
  head: () => panelHead("Templates", "Themes and starter layouts for your page."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  ),
  component: TemplatesGallery,
});

type TemplateCategory = "all" | "free" | "pro" | "media" | "coaching" | "food" | "business";

interface TemplateItem {
  id: string;
  name: string;
  role: string;
  category: TemplateCategory;
  theme: string;
  badge: "Free" | "Pro";
  isPro?: boolean;
  desc: string;
  icon: typeof Music;
  color: string;
  bgLight: string;
  blocksCount: number;
  tags: string[];
  highlights: string[];
  mockup: {
    avatarClass: string;
    avatarText: string;
    creatorName: string;
    tagline: string;
    bgClass: string;
    textClass: string;
    cardClass: string;
    btnClass: string;
    btnTextClass: string;
  };
  templateBlocks: Array<{
    type: string;
    title: string | null;
    url?: string | null;
    data: BlockData;
  }>;
}

const TEMPLATES: TemplateItem[] = [
  {
    id: "musician",
    name: "Musician & Band",
    role: "Music & Audio",
    category: "media",
    theme: "violet-ink",
    badge: "Free",
    desc: "For artists releasing new singles, tour dates, and streaming links.",
    icon: Music,
    color: "#7C3AED",
    bgLight: "bg-lavender/40 text-primary",
    blocksCount: 5,
    tags: ["Streaming", "Tour Dates", "Socials", "Zero Fee UPI"],
    highlights: [
      "Latest single streaming link (Spotify / Apple Music)",
      "Tour concert tickets booking link",
      "Full album stream link with album art icon",
      "YouTube & Instagram social channels row",
      "Theme: Violet Ink (Clean contrast)",
    ],
    mockup: {
      avatarClass: "bg-[#5738F5] text-white",
      avatarText: "AR",
      creatorName: "Aarav Records",
      tagline: "Indie / Ambient Music",
      bgClass: "bg-[#2E1065] text-white",
      textClass: "text-violet-100",
      cardClass: "bg-white/10 border-white/15 text-white",
      btnClass: "bg-violet-600 text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Latest Releases & Tour",
        data: {},
      },
      {
        type: "link",
        title: "Listen to Latest Single on Spotify",
        url: "https://open.spotify.com",
        data: {},
      },
      {
        type: "link",
        title: "Summer 2026 Tour Tickets",
        url: "https://example.com/tickets",
        data: {},
      },
      {
        type: "link",
        title: "Stream Latest Album (Apple & Spotify)",
        url: "https://open.spotify.com",
        data: {},
      },
      {
        type: "social",
        title: null,
        data: {
          socials: [
            { network: "youtube", url: "https://youtube.com" },
            { network: "instagram", url: "https://instagram.com" },
          ],
        },
      },
    ],
  },
  {
    id: "fitness",
    name: "Fitness Coach",
    role: "Health & Training",
    category: "coaching",
    theme: "violet",
    badge: "Free",
    desc: "Built for personal trainers, fitness influencers, and health & nutrition consultants.",
    icon: Dumbbell,
    color: "#2563EB",
    bgLight: "bg-blue-50 text-blue-600",
    blocksCount: 6,
    tags: ["Coaching", "Workout Plans", "Zero Fee UPI", "Telegram"],
    highlights: [
      "Custom 4-week workout & nutrition plan link",
      "Free daily workout routine on YouTube",
      "Book 1-on-1 consultation session link",
      "Direct zero-fee UPI payment block",
      "Free community channel on Telegram",
    ],
    mockup: {
      avatarClass: "bg-[#2563EB] text-white",
      avatarText: "CR",
      creatorName: "Coach Rohan",
      tagline: "Strength & Mobility Trainer",
      bgClass: "bg-[#F6F3FF] text-[#171714]",
      textClass: "text-zinc-800",
      cardClass: "bg-white border-violet-100 shadow-sm text-zinc-800",
      btnClass: "bg-[#7C3AED] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Coaching Programs & Workouts",
        data: {},
      },
      {
        type: "link",
        title: "Custom 4-Week Workout & Nutrition Plan",
        url: "https://example.com/apply",
        data: {},
      },
      {
        type: "link",
        title: "Free Daily Routine on YouTube",
        url: "https://youtube.com",
        data: {},
      },
      {
        type: "link",
        title: "Book 1-on-1 Consultation Session",
        url: "https://example.com/coaching",
        data: {},
      },
      {
        type: "upi",
        title: "Pay Consultation Fee (Zero Fee UPI)",
        data: {},
      },
      {
        type: "link",
        title: "Join Free Community on Telegram",
        url: "https://t.me/example",
        data: {},
      },
    ],
  },
  {
    id: "creator",
    name: "Content Creator",
    role: "Digital & Social",
    category: "media",
    theme: "lavender",
    badge: "Free",
    desc: "For multi-platform video creators, podcasters, newsletters, and tech reviewers.",
    icon: Clapperboard,
    color: "#D97706",
    bgLight: "bg-amber-50 text-amber-600",
    blocksCount: 6,
    tags: ["YouTube", "Newsletter", "Social Grid", "Dynamic QR"],
    highlights: [
      "Weekly newsletter deep dive link",
      "YouTube channel subscribe link",
      "Recommended camera gear & setup guide",
      "2-column social channels grid card",
      "Dynamic Page QR code preview",
    ],
    mockup: {
      avatarClass: "bg-[#D97706] text-white",
      avatarText: "TT",
      creatorName: "Tech & Tales",
      tagline: "Weekly Tech & Visuals",
      bgClass: "bg-[#EDE9FE] text-[#171714]",
      textClass: "text-zinc-800",
      cardClass: "bg-white border-purple-200/60 shadow-sm text-zinc-800",
      btnClass: "bg-[#7C3AED] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Portfolio",
        data: {},
      },
      {
        type: "link",
        title: "Read My Weekly Newsletter Deep Dive",
        url: "https://example.com/newsletter",
        data: {},
      },
      {
        type: "link",
        title: "Subscribe on YouTube for New Tech Videos",
        url: "https://youtube.com",
        data: {},
      },
      {
        type: "link",
        title: "Camera Gear & Studio Equipment I Recommend",
        url: "https://example.com/gear",
        data: {},
      },
      {
        type: "social_grid",
        title: "Social Channels",
        data: {
          columns: 2,
          grid_items: [
            {
              network: "youtube",
              label: "YouTube",
              url: "https://youtube.com",
              handle: "@creator",
            },
            {
              network: "instagram",
              label: "Instagram",
              url: "https://instagram.com",
              handle: "@creator",
            },
          ],
        },
      },
      {
        type: "qr",
        title: "Scan Page QR",
        data: {},
      },
    ],
  },
  {
    id: "cafe_bakery",
    name: "Cafe & Bakery",
    role: "Food & Dining",
    category: "food",
    theme: "sunset",
    badge: "Pro",
    isPro: true,
    desc: "Tailored for cafes, bakeries, and cloud kitchens with a menu, WhatsApp ordering, and UPI payments.",
    icon: UtensilsCrossed,
    color: "#EA580C",
    bgLight: "bg-orange-50 text-orange-600",
    blocksCount: 5,
    tags: ["Digital Menu", "WhatsApp Order", "Zero Fee UPI", "Google Maps"],
    highlights: [
      "Today's bakery & cafe specials header",
      "Featured daily specials price-list menu block",
      "Order on WhatsApp for instant pickup",
      "Find us on Google Maps navigation link",
      "Zero-fee direct UPI bill payment",
    ],
    mockup: {
      avatarClass: "bg-[#EA580C] text-white",
      avatarText: "RR",
      creatorName: "The Roast Room",
      tagline: "Artisan Coffee & Bakes",
      bgClass: "bg-[#FFF7ED] text-[#7C2D12]",
      textClass: "text-[#7C2D12]",
      cardClass: "bg-white/90 border-orange-200 shadow-sm text-zinc-800",
      btnClass: "bg-[#EA580C] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Today's Bakery & Cafe Menu",
        data: {},
      },
      {
        type: "price_list",
        title: "Today's Specials",
        data: {
          items: [
            { title: "Masala Chai", price: 60, currency: "INR" },
            { title: "Butter Croissant", price: 120, currency: "INR" },
            { title: "Cold Coffee", price: 180, currency: "INR" },
          ],
        },
      },
      {
        type: "link",
        title: "Order on WhatsApp for Pickup",
        url: "https://wa.me/919999999999",
        data: {},
      },
      {
        type: "link",
        title: "Find Us on Google Maps",
        url: "https://maps.google.com",
        data: {},
      },
      {
        type: "upi",
        title: "Pay Bill via UPI (Zero Fee)",
        data: {},
      },
    ],
  },
  {
    id: "educator",
    name: "Educator & Mentor",
    role: "Education & Courses",
    category: "coaching",
    theme: "lavender",
    badge: "Pro",
    isPro: true,
    desc: "Built for workshop instructors, cohort bootcamps, and tutors.",
    icon: GraduationCap,
    color: "#6D28D9",
    bgLight: "bg-purple-50 text-purple-600",
    blocksCount: 5,
    tags: ["Video Embed", "Announcement", "Course Enroll", "Free PDF"],
    highlights: [
      "Preview Lesson 1 free video embed",
      "Batch enrollment booking link",
      "Download free 24-page PDF notes link",
      "Batch enrollment closing announcement banner",
      "Theme: Lavender with rich interactive cards",
    ],
    mockup: {
      avatarClass: "bg-[#7C3AED] text-white",
      avatarText: "CA",
      creatorName: "Code Academy",
      tagline: "Full-Stack Web Mentorship",
      bgClass: "bg-[#EDE9FE] text-[#171714]",
      textClass: "text-zinc-800",
      cardClass: "bg-white border-purple-200 shadow-sm text-zinc-800",
      btnClass: "bg-[#7C3AED] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Courses & Mentorship",
        data: {},
      },
      {
        type: "video",
        title: "Preview: Lesson 1 (Free Full Lesson)",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        data: {},
      },
      {
        type: "link",
        title: "Enroll in Full Stack Masterclass (Batch 4)",
        url: "https://example.com/course",
        data: {},
      },
      {
        type: "link",
        title: "Download Free 24-Page Architecture Notes (PDF)",
        url: "https://example.com/notes.pdf",
        data: {},
      },
      {
        type: "announcement",
        title: "Batch 4 Enrollment Closing Soon",
        url: "https://example.com/waitlist",
        data: {
          announcement_badge: "",
          announcement_message: "Batch 4 Enrollment Closing Soon — Reserve your seat!",
          announcement_button_text: "Join Waitlist",
          announcement_link: "https://example.com/waitlist",
        },
      },
    ],
  },
  {
    id: "photographer",
    name: "Photographer & Visuals",
    role: "Visual Arts & Photos",
    category: "media",
    theme: "midnight",
    badge: "Pro",
    isPro: true,
    desc: "For photographers, visual creators, cinematographers, and studio artists.",
    icon: Camera,
    color: "#38BDF8",
    bgLight: "bg-sky-50 text-sky-600",
    blocksCount: 5,
    tags: ["Portfolio", "Lightroom Presets", "Book Shoot", "Instagram Grid"],
    highlights: [
      "View 2026 editorial portfolio full gallery link",
      "Book portrait or commercial photoshoot link",
      "Download signature Lightroom presets pack",
      "Instagram & YouTube visual portfolio grid",
      "Theme: Midnight (High-contrast dark mode)",
    ],
    mockup: {
      avatarClass: "bg-[#0284C7] text-white",
      avatarText: "LL",
      creatorName: "Lens & Light",
      tagline: "Commercial & Portrait Studio",
      bgClass: "bg-[#0F172A] text-[#F8FAFC]",
      textClass: "text-slate-100",
      cardClass: "bg-slate-800/80 border-sky-500/20 shadow-sm text-white",
      btnClass: "bg-[#38BDF8] text-[#0F172A]",
      btnTextClass: "text-[#0F172A]",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Selected Photography & Portfolio",
        data: {},
      },
      {
        type: "link",
        title: "View 2026 Editorial Portfolio (Full Gallery)",
        url: "https://example.com/portfolio",
        data: {},
      },
      {
        type: "link",
        title: "Book a Portrait or Brand Photoshoot",
        url: "https://example.com/book-shoot",
        data: {},
      },
      {
        type: "link",
        title: "Download My Signature Lightroom Presets",
        url: "https://example.com/presets",
        data: {},
      },
      {
        type: "social_grid",
        title: "Visual Channels",
        data: {
          columns: 2,
          grid_items: [
            {
              network: "instagram",
              label: "Instagram Portfolio",
              url: "https://instagram.com",
              handle: "@lenscraft",
            },
            {
              network: "youtube",
              label: "Behind The Scenes (YouTube)",
              url: "https://youtube.com",
              handle: "@lenscraft",
            },
          ],
        },
      },
    ],
  },
  {
    id: "writer",
    name: "Writer & Journalist",
    role: "Editorial & Newsletters",
    category: "media",
    theme: "mono",
    badge: "Pro",
    isPro: true,
    desc: "Built for essayists, Substack journalists, book authors, and newsletter curators.",
    icon: BookOpen,
    color: "#E2E8F0",
    bgLight: "bg-zinc-100 text-zinc-900",
    blocksCount: 5,
    tags: ["Substack", "Published Books", "Email Capture", "Essays"],
    highlights: [
      "Subscribe to weekly essays on Substack link",
      "Order latest published book on Amazon",
      "Featured long-form essay reader link",
      "VIP Reader Circle email subscriber capture",
      "Theme: Mono (Minimalist editorial print style)",
    ],
    mockup: {
      avatarClass: "bg-[#3F3F46] text-white",
      avatarText: "SE",
      creatorName: "The Signal Essay",
      tagline: "Culture, Tech & Society",
      bgClass: "bg-[#0A0A0A] text-[#EDEDED]",
      textClass: "text-zinc-100",
      cardClass: "bg-[#171717] border-white/10 shadow-sm text-zinc-200",
      btnClass: "bg-white text-black",
      btnTextClass: "text-black",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Essays, Books & Inquiries",
        data: {},
      },
      {
        type: "link",
        title: "Subscribe to My Weekly Essay on Substack",
        url: "https://example.com/substack",
        data: {},
      },
      {
        type: "link",
        title: "Order My Latest Book on Amazon",
        url: "https://amazon.com",
        data: {},
      },
      {
        type: "link",
        title: "Read: 'The Future of Independent Journalism'",
        url: "https://example.com/essays/future",
        data: {},
      },
      {
        type: "email",
        title: "Join VIP Readers Circle",
        data: { button_text: "Subscribe" },
      },
    ],
  },
  {
    id: "small_business",
    name: "Agency & Consultancy",
    role: "Business Services",
    category: "business",
    theme: "mint",
    badge: "Pro",
    isPro: true,
    desc: "For digital agencies, tech consultancies, boutique firms, and freelance professionals.",
    icon: Briefcase,
    color: "#059669",
    bgLight: "bg-emerald-50 text-emerald-600",
    blocksCount: 5,
    tags: ["Discovery Call", "Case Studies", "WhatsApp Chat", "Invoice Settlement"],
    highlights: [
      "Book a free 20-minute discovery call link",
      "Client results & growth case studies link",
      "Direct WhatsApp chat consultation link",
      "Zero-fee retainer & invoice UPI settlement",
      "Theme: Mint (Clean trust green theme)",
    ],
    mockup: {
      avatarClass: "bg-[#059669] text-white",
      avatarText: "VM",
      creatorName: "Vertex Media",
      tagline: "Growth & Brand Strategy",
      bgClass: "bg-[#F0FDF4] text-[#064E3B]",
      textClass: "text-[#064E3B]",
      cardClass: "bg-white border-emerald-200/80 shadow-sm text-zinc-800",
      btnClass: "bg-[#059669] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Client Services & Inquiries",
        data: {},
      },
      {
        type: "link",
        title: "Book a Free 20-Minute Discovery Call",
        url: "https://example.com/discovery",
        data: {},
      },
      {
        type: "link",
        title: "Client Results & Growth Case Studies",
        url: "https://example.com/case-studies",
        data: {},
      },
      {
        type: "link",
        title: "Chat with Us Directly on WhatsApp",
        url: "https://wa.me/919999999999",
        data: {},
      },
      {
        type: "upi",
        title: "Pay Retainer or Invoice (Zero Fee UPI)",
        data: {},
      },
    ],
  },
  {
    id: "streamer",
    name: "Gamer & Live Streamer",
    role: "Gaming & Drops",
    category: "media",
    theme: "midnight",
    badge: "Pro",
    isPro: true,
    desc: "Built for Twitch/YouTube streamers, competitive esports players, and gaming communities.",
    icon: Gamepad2,
    color: "#A855F7",
    bgLight: "bg-purple-50 text-purple-600",
    blocksCount: 5,
    tags: ["Live Stream", "Discord", "Gaming Gear", "Tip Jar"],
    highlights: [
      "Live stream link on Twitch & YouTube",
      "Join official Discord server invite",
      "Gaming PC specs & hardware gear list",
      "Zero-fee direct fan tip jar with UPI",
      "Theme: Midnight (Neon cyber gaming vibe)",
    ],
    mockup: {
      avatarClass: "bg-[#9333EA] text-white",
      avatarText: "KP",
      creatorName: "Kryptic Plays",
      tagline: "FPS Pro & Daily Streams",
      bgClass: "bg-[#0F172A] text-[#F8FAFC]",
      textClass: "text-purple-200",
      cardClass: "bg-slate-800/90 border-purple-500/30 shadow-sm text-white",
      btnClass: "bg-[#38BDF8] text-[#0F172A]",
      btnTextClass: "text-[#0F172A]",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Live Streams & Community",
        data: {},
      },
      {
        type: "link",
        title: "Watch Live on Twitch (Daily 8 PM)",
        url: "https://twitch.tv",
        data: {},
      },
      {
        type: "link",
        title: "Join Official Discord Server (15k+ Gamers)",
        url: "https://discord.gg",
        data: {},
      },
      {
        type: "link",
        title: "My Full Streaming PC Specs & Peripherals",
        url: "https://example.com/specs",
        data: {},
      },
      {
        type: "upi",
        title: "Support the Stream via UPI (0% Fee Tip)",
        data: {},
      },
    ],
  },
  {
    id: "podcaster",
    name: "Podcaster & Talk Show",
    role: "Audio Show & Talks",
    category: "media",
    theme: "sunset",
    badge: "Pro",
    isPro: true,
    desc: "For weekly podcast hosts, talk shows, audio essays, and interview series.",
    icon: Radio,
    color: "#F59E0B",
    bgLight: "bg-amber-50 text-amber-600",
    blocksCount: 5,
    tags: ["Audio Embed", "Spotify", "Apple Podcasts", "Sponsor Perks"],
    highlights: [
      "Latest episode streaming audio embed",
      "Listen on Spotify & Apple Podcasts link",
      "Listener offers",
      "Propose guest or submit audio voice note",
      "Theme: Sunset (Warm cozy broadcast palette)",
    ],
    mockup: {
      avatarClass: "bg-[#D97706] text-white",
      avatarText: "FL",
      creatorName: "The Founder Lounge",
      tagline: "Weekly Tech & Startup Talks",
      bgClass: "bg-[#FFF7ED] text-[#7C2D12]",
      textClass: "text-[#7C2D12]",
      cardClass: "bg-white/90 border-orange-200 shadow-sm text-zinc-800",
      btnClass: "bg-[#EA580C] text-white",
      btnTextClass: "text-white",
    },
    templateBlocks: [
      {
        type: "header",
        title: "Latest Episodes & Show Notes",
        data: {},
      },
      {
        type: "link",
        title: "Listen to Episode #84: Zero to One",
        url: "https://open.spotify.com",
        data: {},
      },
      {
        type: "link",
        title: "Subscribe on Apple Podcasts & Spotify",
        url: "https://podcasts.apple.com",
        data: {},
      },
      {
        type: "link",
        title: "Sponsor offers",
        url: "https://example.com/perks",
        data: {},
      },
      {
        type: "upi",
        title: "Support the Podcast (0% Platform Fee)",
        data: {},
      },
    ],
  },
];

function TemplateVisualMockup({ tmpl }: { tmpl: TemplateItem }) {
  const m = tmpl.mockup;

  return (
    <div
      className={`relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm flex flex-col justify-between p-3.5 select-none transition-all duration-500 ${m.bgClass}`}
    >
      {/* Status bar */}
      <div className="flex items-center justify-between opacity-70 text-[10px] font-mono tracking-wider mb-2">
        <span>9:41</span>
        <div className="h-1.5 w-12 rounded-full bg-current/25" />
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
        </div>
      </div>

      {/* Profile */}
      <div className="flex flex-col items-center text-center space-y-1 mb-2">
        <div
          className={`h-11 w-11 rounded-full ${m.avatarClass} flex items-center justify-center text-base shadow-sm ring-2 ring-white/20`}
        >
          {m.avatarText}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs font-bold leading-tight truncate max-w-[140px]">
            {m.creatorName}
          </span>
          <span className="h-3 w-3 rounded-full bg-blue-500 text-white flex items-center justify-center text-[7px] font-bold">
            ✓
          </span>
        </div>
        <span className="text-[10px] opacity-75 font-medium leading-none">{m.tagline}</span>
      </div>

      {/* Sample blocks */}
      <div className="space-y-1.5 flex-1 flex flex-col justify-center">
        {/* Sample block */}
        <div
          className={`h-7 px-2.5 rounded-xl flex items-center justify-between text-[10px] font-bold shadow-xs ${m.btnClass}`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <span className="truncate">{tmpl.templateBlocks[1]?.title || "Primary Action"}</span>
          </div>
          <ArrowRight className="h-3 w-3 opacity-80 flex-none ml-1" />
        </div>

        {/* Sample block */}
        <div
          className={`h-7 px-2.5 rounded-xl border flex items-center justify-between text-[10px] font-medium transition-transform duration-300 ${m.cardClass}`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <span className="truncate">{tmpl.templateBlocks[2]?.title || "Featured Link"}</span>
          </div>
          <ExternalLink className="h-2.5 w-2.5 opacity-60 flex-none ml-1" />
        </div>

        {/* Sample block */}
        <div
          className={`h-6 px-2 rounded-lg flex items-center justify-between text-[10px] font-semibold border ${m.cardClass}`}
        >
          <div className="flex items-center gap-1">
            <span className="text-[8px] font-bold text-emerald-600 dark:text-emerald-400">
              UPI payments
            </span>
          </div>
          <div className="flex items-center gap-1 text-[8px] opacity-75">
            <span>Paytm</span>
            <span>•</span>
            <span>GPay</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/5 text-[10px] opacity-75">
        <span className="font-mono text-[8px]">qrslice.com/{tmpl.id}</span>
        <div className="flex items-center gap-1 bg-black/10 dark:bg-white/10 px-1.5 py-0.5 rounded-md font-mono text-[8px]">
          <QrCode className="h-2.5 w-2.5" />
          <span>SCAN</span>
        </div>
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-4">
        <div className="bg-white text-zinc-900 rounded-full px-4 py-2 font-bold text-xs shadow-sm flex items-center gap-2 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
          <Eye className="h-3.5 w-3.5 text-primary" />
          <span>Preview</span>
        </div>
      </div>
    </div>
  );
}

type ThemeFilter = "all" | "free" | "pro" | ThemeMood;

/**
 * Mini phone preview of a theme using the creator's real name, avatar and
 * link titles. It carries the same `theme-<id>` + `page-theme-surface`
 * classes as PublicPageView, so colours and fonts match the
 * live page exactly without rendering 18 full pages (and 18 QR codes).
 */
function ThemeMock({
  theme,
  profile,
  linkTitles,
}: {
  theme: ThemeDef;
  profile: Profile;
  linkTitles: string[];
}) {
  const name = profile.display_name || `@${profile.username}`;
  return (
    <div
      className={`theme-${theme.id} page-theme-surface relative flex h-48 flex-col items-center overflow-hidden rounded-2xl px-4 pb-4 pt-4 text-center`}
    >
      {profile.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt=""
          loading="lazy"
          className="relative h-11 w-11 shrink-0 rounded-full object-cover shadow-sm ring-[3px] ring-page-card"
        />
      ) : (
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-page-card text-lg font-bold text-page-fg shadow-sm ring-[3px] ring-page-card">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <p className="relative mt-2 max-w-full truncate text-sm font-bold text-page-fg" title={name}>
        {name}
      </p>
      <p className="relative max-w-full truncate text-[11px] font-semibold text-page-muted">
        @{profile.username}
      </p>
      <div className="relative mt-3 flex w-full flex-col gap-1.5">
        {linkTitles.slice(0, 3).map((title, i) => (
          <div
            key={i}
            className="page-link flex min-h-8 w-full items-center justify-between gap-2 bg-page-btn px-3 py-1.5 text-left text-[11px] font-bold leading-tight text-page-btn-fg"
            title={title}
          >
            <span className="line-clamp-2 min-w-0">{title}</span>
            <ArrowRight className="h-3 w-3 flex-none opacity-80" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TemplatesGallery() {
  const profile = useProfile();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { flashSaved } = useDash();
  const paid = isPaid(profile.plan);
  const blocksState = useQuery(blocksQuery(profile.id));
  const existingBlocks = blocksState.data ?? [];

  const [activeCategory, setActiveCategory] = useState<TemplateCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateItem | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateItem | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "tablet">("mobile");
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [applying, setApplying] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [backupBlocks, setBackupBlocks] = useState<{
    blocks: typeof existingBlocks;
    theme: string | null;
  } | null>(null);
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>("all");
  const [previewThemeId, setPreviewThemeId] = useState<string>(
    themeById(profile.theme)?.id ?? "violet",
  );
  const [applyingTheme, setApplyingTheme] = useState<string | null>(null);
  const themePreviewRef = useRef<HTMLDivElement>(null);

  const previewTheme = themeById(previewThemeId) ?? THEME_DEFS[0]!;
  const realBlocks = useMemo(
    () => existingBlocks.filter((b) => b.type !== "seo"),
    [existingBlocks],
  );
  const hasRealContent = realBlocks.length > 0;
  const realTitles = realBlocks.filter((b) => b.title).map((b) => b.title as string);
  const mockLinkTitles =
    realTitles.length > 0 ? realTitles : ["My latest video", "My favourite links", "Work with me"];
  const filteredThemes = THEME_DEFS.filter((t) => {
    if (themeFilter === "all") return true;
    if (themeFilter === "free") return !t.pro;
    if (themeFilter === "pro") return t.pro;
    return t.mood === themeFilter;
  });

  // Live theme preview: the creator's real profile and blocks, only the
  // theme swapped. Clearly labelled sample blocks when the page is empty.
  const themePreviewBlocks: Block[] = useMemo(() => {
    if (hasRealContent) return realBlocks;
    return mockLinkTitles.map((title, i) => ({
      id: `sample-${i}`,
      profile_id: profile.id,
      position: i,
      type: "link",
      title,
      url: "https://qrslice.com",
      data: {},
      active: true,
      image_url: null,
      price_inr: null,
      product_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRealContent, realBlocks, profile.id]);

  const themePreviewProfile: Profile = useMemo(
    () => ({ ...profile, theme: previewTheme.id }),
    [profile, previewTheme.id],
  );

  function selectTheme(theme: ThemeDef) {
    setPreviewThemeId(theme.id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      themePreviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function applyTheme(theme: ThemeDef) {
    if (theme.pro && !paid) {
      toast.info(`"${theme.name}" is a Pro theme. Upgrade to apply it to your page.`);
      setCheckoutOpen(true);
      return;
    }
    if (profile.theme === theme.id) return;
    const prevTheme = profile.theme;
    setApplyingTheme(theme.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ theme: theme.id })
        .eq("id", profile.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["my-profile"] });
      flashSaved();
      toast.success(`Theme "${theme.name}" is now live on your page.`, {
        action: prevTheme
          ? {
              label: "Undo",
              onClick: async () => {
                await supabase.from("profiles").update({ theme: prevTheme }).eq("id", profile.id);
                await qc.invalidateQueries({ queryKey: ["my-profile"] });
                setPreviewThemeId(prevTheme);
              },
            }
          : undefined,
        duration: 8000,
      });
    } catch {
      toast.error(SAVE_ERROR);
    } finally {
      setApplyingTheme(null);
    }
  }

  // Filter templates based on active category & search keyword
  const filteredTemplates = useMemo(() => {
    return TEMPLATES.filter((tmpl) => {
      // Category check
      if (activeCategory === "free" && tmpl.isPro) return false;
      if (activeCategory === "pro" && !tmpl.isPro) return false;
      if (
        activeCategory !== "all" &&
        activeCategory !== "free" &&
        activeCategory !== "pro" &&
        tmpl.category !== activeCategory
      ) {
        return false;
      }

      // Search query check
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = tmpl.name.toLowerCase().includes(q);
        const matchRole = tmpl.role.toLowerCase().includes(q);
        const matchDesc = tmpl.desc.toLowerCase().includes(q);
        const matchTags = tmpl.tags.some((t) => t.toLowerCase().includes(q));
        const matchBlocks = tmpl.templateBlocks.some((b) =>
          (b.title || "").toLowerCase().includes(q),
        );
        if (!matchName && !matchRole && !matchDesc && !matchTags && !matchBlocks) {
          return false;
        }
      }

      return true;
    });
  }, [activeCategory, searchQuery]);

  function handleSelect(tmpl: TemplateItem) {
    if (tmpl.isPro && !paid) {
      setCheckoutOpen(true);
      return;
    }
    setSelectedTemplate(tmpl);
    setConfirmDialog(true);
  }

  async function undoTemplate(savedBlocks: typeof existingBlocks, savedTheme: string | null) {
    try {
      const { data: currentBlocks, error: loadErr } = await supabase
        .from("blocks")
        .select("id")
        .eq("profile_id", profile.id)
        .neq("type", "seo");
      if (loadErr) throw loadErr;
      if (currentBlocks && currentBlocks.length > 0) {
        const { error: delErr } = await supabase
          .from("blocks")
          .delete()
          .in(
            "id",
            currentBlocks.map((b) => b.id),
          );
        if (delErr) throw delErr;
      }
      if (savedBlocks.length > 0) {
        const restores = savedBlocks
          .filter((b) => b.type !== "seo")
          .map((b) => ({
            profile_id: profile.id,
            position: b.position,
            type: b.type,
            title: b.title,
            url: b.url,
            data: b.data,
            active: b.active,
            image_url: b.image_url,
            price_inr: b.price_inr,
            product_id: b.product_id,
          }));
        if (restores.length > 0) {
          const { error: insErr } = await supabase.from("blocks").insert(restores);
          if (insErr) throw insErr;
        }
      }
      if (savedTheme) {
        const { error: themeErr } = await supabase
          .from("profiles")
          .update({ theme: savedTheme })
          .eq("id", profile.id);
        if (themeErr) throw themeErr;
        await qc.invalidateQueries({ queryKey: ["my-profile"] });
      }
      await qc.invalidateQueries({ queryKey: blocksQuery(profile.id).queryKey });
      flashSaved();
      setBackupBlocks(null);
      toast.success("Previous layout restored.");
    } catch {
      toast.error("Could not undo template application.");
    }
  }

  async function applyTemplate(mode: "replace" | "add") {
    if (!selectedTemplate) return;
    if (selectedTemplate.isPro && !paid) {
      setCheckoutOpen(true);
      return;
    }
    if (blocksState.isLoading || blocksState.isError) {
      toast.error("Your current blocks have not loaded yet. Wait a moment and try again.");
      return;
    }
    setApplying(true);

    const prevBlocks = [...existingBlocks];
    const prevTheme = profile.theme;
    setBackupBlocks({ blocks: prevBlocks, theme: prevTheme });

    try {
      if (mode === "replace") {
        const nonSystemBlocks = existingBlocks.filter((b) => b.type !== "seo");
        if (nonSystemBlocks.length > 0) {
          const ids = nonSystemBlocks.map((b) => b.id);
          const { error: delErr } = await supabase.from("blocks").delete().in("id", ids);
          if (delErr) throw delErr;
        }
      }

      const startPos = mode === "replace" ? 0 : existingBlocks.length;
      // Sample/placeholder destinations must never go live on a public page:
      // those blocks are added inactive so the creator edits them first.
      const isPlaceholder = (value: unknown) =>
        typeof value === "string" &&
        /example\.com|919999999999|dQw4w9WgXcQ|t\.me\/example/i.test(value);
      const inserts = selectedTemplate.templateBlocks.map((b, i) => ({
        profile_id: profile.id,
        position: startPos + i,
        type: b.type,
        title: b.title,
        url: b.url ?? null,
        data: b.data as never,
        active: !isPlaceholder(b.url) && !isPlaceholder(JSON.stringify(b.data ?? {})),
      }));

      const { error: insErr } = await supabase.from("blocks").insert(inserts);
      if (insErr) {
        // Fallback: If database blocks.type enum/check constraint rejects "social_grid", map to "social" with is_grid flag
        const fallbackInserts = inserts.map((ins) => {
          if (ins.type === "social_grid") {
            const dataObj = ((ins.data as Record<string, unknown>) ?? {}) as any;
            const items = dataObj.grid_items ?? dataObj.socials ?? [];
            return {
              ...ins,
              type: "social",
              data: {
                ...dataObj,
                is_grid: true,
                socials: items.map((it: any) => ({
                  network: it.network || "instagram",
                  url: it.url || "",
                  label: it.label || "",
                })),
              } as never,
            };
          }
          return ins;
        });
        const { error: retryErr } = await supabase.from("blocks").insert(fallbackInserts);
        if (retryErr) throw retryErr;
      }

      if (selectedTemplate.theme) {
        const { error: themeErr } = await supabase
          .from("profiles")
          .update({ theme: selectedTemplate.theme })
          .eq("id", profile.id);
        if (themeErr) throw themeErr;
        await qc.invalidateQueries({ queryKey: ["my-profile"] });
      }

      await qc.invalidateQueries({ queryKey: blocksQuery(profile.id).queryKey });
      flashSaved();
      toast.success(`Template "${selectedTemplate.name}" applied.`, {
        action: {
          label: "Undo",
          onClick: () => undoTemplate(prevBlocks, prevTheme),
        },
        duration: 10000,
      });
      setConfirmDialog(false);
      navigate({ to: "/dashboard/blocks" });
    } catch {
      toast.error(SAVE_ERROR);
    } finally {
      setApplying(false);
    }
  }

  const previewBlocks: Block[] = useMemo(() => {
    if (!previewTemplate) return [];
    return previewTemplate.templateBlocks.map((b, i) => ({
      id: `preview-${i}`,
      profile_id: profile.id,
      position: i,
      type: b.type,
      title: b.title,
      url: b.url ?? null,
      data: b.data as any,
      active: true,
      image_url: null,
      price_inr: null,
      product_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
  }, [previewTemplate, profile.id]);

  const previewProfile: Profile = useMemo(() => {
    if (!previewTemplate) return profile;
    return {
      ...profile,
      theme: previewTemplate.theme || profile.theme,
      // Business plan in preview only, so Pro blocks in the layout are
      // visible before upgrading. Identity, badge and UPI stay real.
      plan: "business",
    };
  }, [previewTemplate, profile]);

  const categoryFilters: Array<{ id: TemplateCategory; label: string; count: number }> = [
    { id: "all", label: "All Templates", count: TEMPLATES.length },
    { id: "free", label: "Free Plan", count: TEMPLATES.filter((t) => !t.isPro).length },
    { id: "pro", label: "Pro Templates", count: TEMPLATES.filter((t) => t.isPro).length },
    {
      id: "media",
      label: "Content & Media",
      count: TEMPLATES.filter((t) => t.category === "media").length,
    },
    {
      id: "coaching",
      label: "Coaching & Fitness",
      count: TEMPLATES.filter((t) => t.category === "coaching").length,
    },
    {
      id: "food",
      label: "Food & Local",
      count: TEMPLATES.filter((t) => t.category === "food").length,
    },
    {
      id: "business",
      label: "Business & Agency",
      count: TEMPLATES.filter((t) => t.category === "business").length,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
          Templates
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {FREE_THEMES.length} of {THEME_DEFS.length} themes are free. Preview uses your page
          content.
        </p>
      </div>

      {/* Undo */}
      {backupBlocks && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Undo2 className="h-4 w-4 text-primary flex-none" />
            <span className="font-semibold text-foreground">
              Template applied. You can restore your previous blocks and theme.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => undoTemplate(backupBlocks.blocks, backupBlocks.theme)}
            className="min-h-11 text-xs font-bold gap-1.5 flex-none"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
        </div>
      )}

      {/* Themes */}
      <section
        aria-label="Themes"
        className="rounded-2xl border border-primary/10 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Palette className="h-5 w-5 text-primary" /> Themes
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {FREE_THEMES.length} free themes. {PRO_THEMES.length} more are included with Pro.
            </p>
          </div>
          <span className="rounded-full bg-lavender px-3 py-1 text-[11px] font-bold text-primary">
            Current: {themeById(profile.theme)?.name ?? profile.theme ?? "Violet"}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ["all", "All themes"],
              ["free", "Free"],
              ["pro", "Pro"],
              ["light", "Light"],
              ["dark", "Dark"],
              ["gradient", "Gradient"],
              ["pastel", "Pastel"],
              ["bold", "Bold"],
            ] as Array<[ThemeFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setThemeFilter(id)}
              aria-pressed={themeFilter === id}
              className={`min-h-11 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                themeFilter === id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Live preview (first on mobile, sticky rail on desktop) */}
          <div
            ref={themePreviewRef}
            className="order-2 scroll-mt-24 rounded-2xl border border-primary/10 bg-[#fbfaff] p-4 xl:sticky xl:top-24"
          >
            <p className="label-tiny text-muted-foreground">Theme preview</p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold text-foreground">
                {previewTheme.name}
                {previewTheme.pro ? (
                  <span className="ml-2 align-middle">
                    <ProBadge />
                  </span>
                ) : (
                  <span className="ml-2 rounded-full bg-[#EEEAFE] px-2 py-0.5 align-middle text-[10px] font-bold text-[#4328D9]">
                    Free
                  </span>
                )}
              </p>
              <span className="text-[11px] font-semibold text-muted-foreground">
                {hasRealContent ? "Your content" : "Sample content"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {previewTheme.tagline}
            </p>
            <div className="mx-auto mt-3 w-full max-w-[320px] overflow-hidden rounded-2xl border-[8px] border-[#17142B] shadow-sm">
              <div className="no-scrollbar max-h-[560px] overflow-y-auto">
                <PublicPageView
                  profile={themePreviewProfile}
                  blocks={themePreviewBlocks}
                  products={[]}
                  preview
                />
              </div>
            </div>
            {profile.theme === previewTheme.id ? (
              <Button disabled className="mt-4 h-11 w-full rounded-xl text-sm font-bold">
                <Check className="h-4 w-4" /> Current theme
              </Button>
            ) : previewTheme.pro && !paid ? (
              <Button
                onClick={() => applyTheme(previewTheme)}
                className="mt-4 h-11 w-full rounded-xl text-sm font-bold"
              >
                <Lock className="h-4 w-4" /> Apply with Pro
              </Button>
            ) : (
              <Button
                onClick={() => applyTheme(previewTheme)}
                disabled={applyingTheme === previewTheme.id}
                className="mt-4 h-11 w-full rounded-xl text-sm font-bold"
              >
                {applyingTheme === previewTheme.id
                  ? "Applying..."
                  : `Apply ${previewTheme.name} theme`}
              </Button>
            )}
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Applying a theme does not change your blocks.
            </p>
          </div>

          {/* Theme cards */}
          <div className="order-1 grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 2xl:grid-cols-3">
            {filteredThemes.map((theme) => {
              const isCurrent = profile.theme === theme.id;
              const isSelected = previewTheme.id === theme.id;
              const isGated = theme.pro && !paid;
              return (
                <div
                  key={theme.id}
                  className={`group flex flex-col rounded-2xl border p-3 transition-all duration-300 shadow-sm ${
                    isSelected
                      ? "border-primary shadow-sm ring-2 ring-primary/30"
                      : "border-border bg-card hover:border-primary/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectTheme(theme)}
                    aria-label={`Preview ${theme.name} theme`}
                    className="rounded-2xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
                  >
                    <ThemeMock theme={theme} profile={profile} linkTitles={mockLinkTitles} />
                  </button>
                  <div className="mt-3 flex items-start justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-foreground">
                        {theme.name}
                      </h3>
                      <span className="mt-1 flex items-center gap-1" aria-hidden>
                        {theme.swatches.map((c, i) => (
                          <span
                            key={i}
                            className="h-3 w-3 rounded-full border border-black/10"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                        <span className="ml-1 text-[10px] font-semibold capitalize text-muted-foreground">
                          {theme.mood}
                        </span>
                      </span>
                    </div>
                    {theme.pro ? (
                      <ProBadge />
                    ) : (
                      <span className="rounded-full bg-[#EEEAFE] px-2 py-0.5 text-[10px] font-bold text-[#4328D9]">
                        Free
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 min-h-8 px-1 text-xs leading-relaxed text-muted-foreground">
                    {theme.tagline}
                  </p>
                  <div className="mt-3 flex gap-2 px-1 pb-1">
                    <Button
                      variant="outline"
                      className="h-9 flex-1 rounded-xl text-xs font-semibold"
                      onClick={() => selectTheme(theme)}
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                    <Button
                      variant={isGated ? "outline" : "default"}
                      disabled={isCurrent || applyingTheme === theme.id}
                      className="h-9 flex-1 rounded-xl text-xs font-bold"
                      onClick={() => applyTheme(theme)}
                    >
                      {isCurrent ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Current
                        </>
                      ) : isGated ? (
                        <>
                          <Lock className="h-3.5 w-3.5" /> Pro
                        </>
                      ) : applyingTheme === theme.id ? (
                        "Applying..."
                      ) : (
                        "Apply"
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Starter layouts */}
      <Card>
        <div className="space-y-6 pt-1">
          <div>
            <h2 className="text-lg font-bold text-foreground">Starter layouts</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Applying a layout adds its blocks and sets its theme.
            </p>
          </div>
          {/* Search and filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search templates"
                placeholder="Search templates (e.g. music, video, upi, cafe)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 text-xs rounded-xl h-10 border-border/80"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Current theme */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground self-end sm:self-center">
              <span className="font-medium">
                Current Theme:{" "}
                <span className="font-bold text-foreground">
                  {themeById(profile.theme)?.name ?? "Violet"}
                </span>
              </span>
              <span>•</span>
              <span>
                {blocksState.isLoading
                  ? "Loading your blocks…"
                  : blocksState.isError
                    ? "Blocks unavailable — applying is paused"
                    : `${realBlocks.filter((b) => b.active).length} active blocks`}
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categoryFilters.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs scale-[1.02]"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      active ? "bg-white/20 text-white" : "bg-background/80 text-muted-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Templates Grid with Visual Mockups */}
          {filteredTemplates.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-border/80 space-y-3">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Search className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-foreground">No matching templates found</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No templates matched your search term "{searchQuery}". Try searching for another
                keyword or reset filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="text-xs font-bold rounded-xl"
              >
                Reset All Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
              {filteredTemplates.map((tmpl) => {
                const IconComp = tmpl.icon;
                const isGated = tmpl.isPro && !paid;

                return (
                  <div
                    key={tmpl.id}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-all duration-300 shadow-sm ${
                      isGated
                        ? "border-border/70 bg-card/70 hover:border-primary/40"
                        : "border-border bg-card hover:border-primary/60 shadow-xs"
                    }`}
                  >
                    <div>
                      {/* Interactive Visual Mini-Phone Mockup */}
                      <button
                        type="button"
                        className="w-full text-left cursor-pointer mb-4"
                        onClick={() => setPreviewTemplate(tmpl)}
                        aria-label={`Preview ${tmpl.name} template`}
                        title="Click for full interactive preview"
                      >
                        <TemplateVisualMockup tmpl={tmpl} />
                      </button>

                      {/* Header Info Strip */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-2xs ${tmpl.bgLight}`}
                          >
                            <IconComp className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-foreground text-base leading-tight group-hover:text-primary transition-colors">
                              {tmpl.name}
                            </h3>
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              {tmpl.role}
                            </span>
                          </div>
                        </div>

                        {tmpl.isPro ? (
                          <span className="flex-none">
                            <ProBadge />
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#DDD6FE] bg-[#EEEAFE] px-2.5 py-0.5 text-[10px] font-bold text-[#4328D9]">
                            Free
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                        {tmpl.desc}
                      </p>

                      {/* Feature Tags Chips */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {tmpl.tags.map((tag, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold bg-muted/60 text-muted-foreground px-2 py-0.5 rounded-md border border-border/50"
                          >
                            <Check className="h-2.5 w-2.5 text-primary" />
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Detailed Included Blocks Summary */}
                      <div className="mt-3.5 space-y-1.5 border-t border-border/60 pt-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                          Includes {tmpl.blocksCount} Blocks:
                        </span>
                        {tmpl.highlights.slice(0, 3).map((h, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 text-xs text-foreground truncate"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-none" />
                            <span className="truncate">{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="mt-5 pt-3 border-t border-border/50 flex gap-2">
                      <Button
                        variant="outline"
                        className="text-xs font-semibold gap-1.5 flex-1 rounded-xl h-10 hover:bg-pale/50"
                        onClick={() => setPreviewTemplate(tmpl)}
                      >
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Preview</span>
                      </Button>
                      <Button
                        className="text-xs font-bold gap-1.5 flex-1 rounded-xl h-10 shadow-xs hover:shadow-sm transition-all active:scale-[0.99]"
                        variant={isGated ? "outline" : "default"}
                        onClick={() => handleSelect(tmpl)}
                      >
                        <span>{isGated ? "Pro" : "Apply"}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Enhanced Live Preview Dialog with Realistic Device Mockup */}
      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-xl rounded-2xl border border-border bg-card shadow-sm">
          <DialogHeader className="pb-2 border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-bold text-foreground">
                  {previewTemplate?.name} Preview
                </DialogTitle>
                {previewTemplate?.isPro ? (
                  <ProBadge />
                ) : (
                  <span className="rounded-full bg-[#EEEAFE] px-2 py-0.5 text-xs font-bold text-[#4328D9]">
                    Free
                  </span>
                )}
              </div>

              {/* Viewport Switcher */}
              <div className="flex items-center gap-1 bg-muted p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all ${
                    previewDevice === "mobile"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("tablet")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all ${
                    previewDevice === "tablet"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Tablet className="h-3.5 w-3.5" />
                  <span>Tablet</span>
                </button>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              {previewTemplate?.desc} Shown with your name and sample layout blocks.
            </DialogDescription>
          </DialogHeader>

          {/* Phone frame */}
          <div className="py-4 flex justify-center bg-slate-100/70 dark:bg-zinc-950/50 rounded-2xl p-4 border border-border/60">
            <div
              className={`transition-all duration-300 rounded-2xl border-[8px] border-zinc-900 shadow-sm overflow-hidden bg-background relative ${
                previewDevice === "mobile"
                  ? "w-full max-w-[340px] sm:max-w-[360px]"
                  : "w-full max-w-[480px]"
              }`}
            >
              {/* Dynamic Island / Notch */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 h-4 w-20 bg-zinc-900 rounded-full z-20 flex items-center justify-end px-2">
                <span className="h-2 w-2 rounded-full bg-zinc-800" />
              </div>

              {/* Realistic Inner Screen Content */}
              <div className="pt-7 pb-4 px-1 min-h-[460px] max-h-[580px] overflow-y-auto">
                <PublicPageView
                  profile={previewProfile}
                  blocks={previewBlocks}
                  products={[]}
                  preview
                />
              </div>

              {/* Home Indicator Bar */}
              <div className="py-1.5 flex justify-center bg-transparent">
                <div className="h-1 w-24 rounded-full bg-zinc-400/40" />
              </div>
            </div>
          </div>

          {/* Included Features List in Preview */}
          <div className="p-3 bg-muted/40 rounded-2xl border border-border/60 text-xs space-y-1.5">
            <span className="font-bold text-foreground block text-[11px] uppercase tracking-wider">
              Template Summary:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-muted-foreground text-xs">
              {previewTemplate?.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-1.5 truncate">
                  <CheckCircle2 className="h-3 w-3 text-primary flex-none" />
                  <span className="truncate">{h}</span>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
            <Button
              variant="outline"
              onClick={() => setPreviewTemplate(null)}
              className="rounded-xl"
            >
              Close
            </Button>
            <Button
              onClick={() => {
                if (previewTemplate) {
                  const tmpl = previewTemplate;
                  setPreviewTemplate(null);
                  handleSelect(tmpl);
                }
              }}
              className="gap-1.5 font-bold rounded-xl"
            >
              <span>Apply {previewTemplate?.name}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog with Safe Visual Cards */}
      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent className="max-w-md rounded-2xl border border-border bg-card shadow-sm">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-xl font-bold text-foreground">
              Apply {selectedTemplate?.name}?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Choose how to configure these {selectedTemplate?.templateBlocks.length} pre-built
              blocks onto your QRslice page. Blocks with sample links are added inactive — edit them
              in Blocks, then switch them on.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3">
            {/* Mode 1: Replace */}
            <button
              type="button"
              disabled={applying}
              onClick={() => applyTemplate("replace")}
              className="w-full text-left rounded-2xl border border-border hover:border-primary p-4 transition-all hover:bg-pale/40 flex items-start gap-3.5 group cursor-pointer"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive flex-none mt-0.5 transition-transform">
                <Layers className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-foreground block">
                    Replace Existing Blocks
                  </span>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full">
                    Fresh Start
                  </span>
                </div>
                <span className="text-xs text-muted-foreground block mt-1 leading-relaxed">
                  Clears non-SEO blocks and applies this template as your new primary layout.
                  (1-Click Undo supported anytime).
                </span>
              </div>
            </button>

            {/* Mode 2: Append */}
            <button
              type="button"
              disabled={applying}
              onClick={() => applyTemplate("add")}
              className="w-full text-left rounded-2xl border border-border hover:border-primary p-4 transition-all hover:bg-pale/40 flex items-start gap-3.5 group cursor-pointer"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary flex-none mt-0.5 transition-transform">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-foreground block">
                    Add to Existing Blocks
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    Append
                  </span>
                </div>
                <span className="text-xs text-muted-foreground block mt-1 leading-relaxed">
                  Preserves all your current links and media, and safely appends the template blocks
                  at the bottom of your page.
                </span>
              </div>
            </button>
          </div>

          <DialogFooter className="pt-2 border-t border-border/60">
            <Button
              variant="ghost"
              disabled={applying}
              onClick={() => setConfirmDialog(false)}
              className="rounded-xl"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pro Checkout Modal if clicking gated template on free plan */}
      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan="pro"
        profileId={profile.id}
      />
    </div>
  );
}
