import { panelHead } from "@/lib/metadata";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Music,
  Dumbbell,
  Sparkles,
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
  ShieldCheck,
  QrCode,
  Play,
  ShoppingBag,
  Calendar,
  MessageCircle,
  ExternalLink,
  Flame,
  Check,
  Zap,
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
import type { Block, BlockData, Profile } from "@/lib/types";
import { PublicPageView } from "@/components/profile/PublicPageView";

export const Route = createFileRoute("/_authenticated/dashboard/templates")({
  head: () => panelHead("Templates", "Choose a pre-designed layout for your QRslice page."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Skeleton className="h-80 rounded-3xl" />
        <Skeleton className="h-80 rounded-3xl" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    </div>
  ),
  component: TemplatesGallery,
});

type TemplateCategory = "all" | "free" | "pro" | "media" | "coaching" | "commerce" | "business";

interface TemplateItem {
  id: string;
  name: string;
  role: string;
  category: TemplateCategory;
  theme: "mono" | "midnight" | "mint" | "sunset" | "lavender" | "violet" | "violet-ink";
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
    avatarGradient: string;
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
    desc: "For artists releasing new singles, tour dates, streaming links, and selling merch.",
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
      avatarGradient: "from-violet-600 to-indigo-600",
      avatarText: "🎵",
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
        data: { icon: "🎵" },
      },
      {
        type: "link",
        title: "Summer 2026 Tour Tickets",
        url: "https://example.com/tickets",
        data: { icon: "🎟️" },
      },
      {
        type: "link",
        title: "Stream Latest Album (Apple & Spotify)",
        url: "https://open.spotify.com",
        data: { icon: "🎧" },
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
      avatarGradient: "from-blue-600 to-cyan-500",
      avatarText: "💪",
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
        data: { icon: "💪" },
      },
      {
        type: "link",
        title: "Free Daily Routine on YouTube",
        url: "https://youtube.com",
        data: { icon: "▶️" },
      },
      {
        type: "link",
        title: "Book 1-on-1 Consultation Session",
        url: "https://example.com/coaching",
        data: { icon: "📅" },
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
        data: { icon: "💬" },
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
    icon: Sparkles,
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
      avatarGradient: "from-amber-500 to-pink-500",
      avatarText: "✨",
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
        title: "Creator Hub & Portfolio",
        data: {},
      },
      {
        type: "link",
        title: "Read My Weekly Newsletter Deep Dive",
        url: "https://example.com/newsletter",
        data: { icon: "💌" },
      },
      {
        type: "link",
        title: "Subscribe on YouTube for New Tech Videos",
        url: "https://youtube.com",
        data: { icon: "🎬" },
      },
      {
        type: "link",
        title: "Camera Gear & Studio Equipment I Recommend",
        url: "https://example.com/gear",
        data: { icon: "⚡" },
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
    id: "food_shop",
    name: "Cafe & Artisan Shop",
    role: "Retail & Dining",
    category: "commerce",
    theme: "sunset",
    badge: "Pro",
    isPro: true,
    desc: "Tailored for cafes, bakeries, cloud kitchens, and boutique retail storefronts.",
    icon: UtensilsCrossed,
    color: "#EA580C",
    bgLight: "bg-orange-50 text-orange-600",
    blocksCount: 5,
    tags: ["Digital Menu", "WhatsApp Order", "Zero Fee UPI", "Google Maps"],
    highlights: [
      "Today's bakery & cafe specials header",
      "Featured daily special digital product block",
      "Order on WhatsApp for instant pickup",
      "Find us on Google Maps navigation link",
      "Zero-fee direct UPI bill payment",
    ],
    mockup: {
      avatarGradient: "from-orange-500 to-amber-500",
      avatarText: "☕",
      creatorName: "The Roast Room",
      tagline: "Artisan Coffee & Bakes",
      bgClass: "bg-gradient-to-b from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] text-[#7C2D12]",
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
        type: "product",
        title: "Featured Daily Special",
        data: {},
      },
      {
        type: "link",
        title: "Order on WhatsApp for Pickup",
        url: "https://wa.me/919999999999",
        data: { icon: "💬" },
      },
      {
        type: "link",
        title: "Find Us on Google Maps",
        url: "https://maps.google.com",
        data: { icon: "📍" },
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
    desc: "Built for workshop instructors, cohort bootcamps, course sellers, and tutors.",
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
      avatarGradient: "from-purple-600 to-indigo-600",
      avatarText: "🎓",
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
        data: { icon: "🎓" },
      },
      {
        type: "link",
        title: "Download Free 24-Page Architecture Notes (PDF)",
        url: "https://example.com/notes.pdf",
        data: { icon: "📖" },
      },
      {
        type: "announcement",
        title: "Batch 4 Enrollment Closing Soon",
        url: "https://example.com/waitlist",
        data: {
          announcement_badge: "NEW",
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
      avatarGradient: "from-sky-500 to-indigo-600",
      avatarText: "📸",
      creatorName: "Lens & Light",
      tagline: "Commercial & Portrait Studio",
      bgClass: "bg-gradient-to-b from-[#0F172A] to-[#020617] text-[#F8FAFC]",
      textClass: "text-slate-100",
      cardClass: "bg-slate-800/80 border-sky-500/20 shadow-md text-white",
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
        data: { icon: "📸" },
      },
      {
        type: "link",
        title: "Book a Portrait or Brand Photoshoot",
        url: "https://example.com/book-shoot",
        data: { icon: "📅" },
      },
      {
        type: "link",
        title: "Download My Signature Lightroom Presets",
        url: "https://example.com/presets",
        data: { icon: "🎨" },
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
      avatarGradient: "from-zinc-700 to-zinc-900",
      avatarText: "✍️",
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
        data: { icon: "✍️" },
      },
      {
        type: "link",
        title: "Order My Latest Book on Amazon",
        url: "https://amazon.com",
        data: { icon: "📚" },
      },
      {
        type: "link",
        title: "Read: 'The Future of Independent Journalism'",
        url: "https://example.com/essays/future",
        data: { icon: "📰" },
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
      avatarGradient: "from-emerald-600 to-teal-500",
      avatarText: "💼",
      creatorName: "Vertex Media",
      tagline: "Growth & Brand Strategy",
      bgClass: "bg-gradient-to-b from-[#F0FDF4] to-[#DCFCE7] text-[#064E3B]",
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
        data: { icon: "💼" },
      },
      {
        type: "link",
        title: "Client Results & Growth Case Studies",
        url: "https://example.com/case-studies",
        data: { icon: "📈" },
      },
      {
        type: "link",
        title: "Chat with Us Directly on WhatsApp",
        url: "https://wa.me/919999999999",
        data: { icon: "💬" },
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
      avatarGradient: "from-purple-600 to-pink-600",
      avatarText: "🎮",
      creatorName: "Kryptic Plays",
      tagline: "FPS Pro & Daily Streams",
      bgClass: "bg-gradient-to-b from-[#0F172A] to-[#020617] text-[#F8FAFC]",
      textClass: "text-purple-200",
      cardClass: "bg-slate-800/90 border-purple-500/30 shadow-md text-white",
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
        data: { icon: "🎮" },
      },
      {
        type: "link",
        title: "Join Official Discord Server (15k+ Gamers)",
        url: "https://discord.gg",
        data: { icon: "👾" },
      },
      {
        type: "link",
        title: "My Full Streaming PC Specs & Peripherals",
        url: "https://example.com/specs",
        data: { icon: "🖥️" },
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
      "Exclusive listener discount & sponsor perks",
      "Propose guest or submit audio voice note",
      "Theme: Sunset (Warm cozy broadcast palette)",
    ],
    mockup: {
      avatarGradient: "from-amber-600 to-orange-600",
      avatarText: "🎙️",
      creatorName: "The Founder Lounge",
      tagline: "Weekly Tech & Startup Talks",
      bgClass: "bg-gradient-to-b from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA] text-[#7C2D12]",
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
        data: { icon: "🎙️" },
      },
      {
        type: "link",
        title: "Subscribe on Apple Podcasts & Spotify",
        url: "https://podcasts.apple.com",
        data: { icon: "🎧" },
      },
      {
        type: "link",
        title: "Exclusive Sponsor Discounts & Perks",
        url: "https://example.com/perks",
        data: { icon: "🎁" },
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
      className={`relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm flex flex-col justify-between p-3.5 select-none transition-all duration-500 group-hover:scale-[1.01] ${m.bgClass}`}
    >
      {/* Top Phone Chrome / Status Bar */}
      <div className="flex items-center justify-between opacity-70 text-[9px] font-mono tracking-wider mb-2">
        <span>9:41</span>
        <div className="h-1.5 w-12 rounded-full bg-current/25" />
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
        </div>
      </div>

      {/* Creator Profile Section */}
      <div className="flex flex-col items-center text-center space-y-1 mb-2">
        <div
          className={`h-11 w-11 rounded-full bg-gradient-to-tr ${m.avatarGradient} flex items-center justify-center text-base shadow-sm ring-2 ring-white/20`}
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

      {/* Micro Interactive Blocks Simulation */}
      <div className="space-y-1.5 flex-1 flex flex-col justify-center">
        {/* Block 1: Highlight Action Button with Simulated Animations */}
        <div
          className={`h-7 px-2.5 rounded-xl flex items-center justify-between text-[10px] font-bold shadow-xs transition-transform duration-300 group-hover:translate-x-0.5 ${m.btnClass}`}
        >
          <div className="flex items-center gap-1.5 truncate">
            {tmpl.id === "musician" && (
              <div className="flex items-center gap-0.5 h-3">
                <span className="w-0.5 h-2 bg-current rounded-full animate-[soundwave_0.8s_ease-in-out_infinite]" />
                <span className="w-0.5 h-3 bg-current rounded-full animate-[soundwave_1.1s_ease-in-out_infinite]" />
                <span className="w-0.5 h-1.5 bg-current rounded-full animate-[soundwave_0.7s_ease-in-out_infinite]" />
              </div>
            )}
            {tmpl.id === "fitness" && <span>💪</span>}
            {tmpl.id === "creator" && <span>💌</span>}
            {tmpl.id === "food_shop" && <span>🥐</span>}
            {tmpl.id === "educator" && <span>🎓</span>}
            {tmpl.id === "photographer" && <span>📸</span>}
            {tmpl.id === "writer" && <span>✍️</span>}
            {tmpl.id === "small_business" && <span>💼</span>}
            {tmpl.id === "streamer" && (
              <span className="flex items-center gap-1 text-[8px] uppercase tracking-wide bg-red-600 text-white px-1 py-0.2 rounded font-extrabold animate-pulse">
                Live
              </span>
            )}
            {tmpl.id === "podcaster" && <span>🎙️</span>}
            <span className="truncate">{tmpl.templateBlocks[1]?.title || "Primary Action"}</span>
          </div>
          <ArrowRight className="h-3 w-3 opacity-80 flex-none ml-1" />
        </div>

        {/* Block 2: Secondary Content Card */}
        <div
          className={`h-7 px-2.5 rounded-xl border flex items-center justify-between text-[10px] font-medium transition-transform duration-300 group-hover:-translate-x-0.5 ${m.cardClass}`}
        >
          <div className="flex items-center gap-1.5 truncate">
            {tmpl.id === "musician" && <span>🎟️</span>}
            {tmpl.id === "fitness" && <span>▶️</span>}
            {tmpl.id === "creator" && <span>🎬</span>}
            {tmpl.id === "food_shop" && <span>💬</span>}
            {tmpl.id === "educator" && (
              <span className="flex items-center gap-1 text-[9px] font-bold text-purple-700 bg-purple-100 px-1 py-0.2 rounded">
                NEW
              </span>
            )}
            {tmpl.id === "photographer" && <span>🎨</span>}
            {tmpl.id === "writer" && <span>📚</span>}
            {tmpl.id === "small_business" && (
              <span className="text-emerald-700 font-bold text-[9px]">+240% Growth</span>
            )}
            {tmpl.id === "streamer" && <span>👾</span>}
            {tmpl.id === "podcaster" && <span>🎧</span>}
            <span className="truncate">{tmpl.templateBlocks[2]?.title || "Featured Link"}</span>
          </div>
          <ExternalLink className="h-2.5 w-2.5 opacity-60 flex-none ml-1" />
        </div>

        {/* Block 3: Monetization / UPI / Social Micro-Strip */}
        <div
          className={`h-6 px-2 rounded-lg flex items-center justify-between text-[9px] font-semibold border ${m.cardClass}`}
        >
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[8px] font-bold text-emerald-600 dark:text-emerald-400">
              0% Fee UPI Active
            </span>
          </div>
          <div className="flex items-center gap-1 text-[8px] opacity-75">
            <span>Paytm</span>
            <span>•</span>
            <span>GPay</span>
          </div>
        </div>
      </div>

      {/* Floating QR Badge in Mockup Corner */}
      <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/5 text-[9px] opacity-75">
        <span className="font-mono text-[8px]">qrslice.com/{tmpl.id}</span>
        <div className="flex items-center gap-1 bg-black/10 dark:bg-white/10 px-1.5 py-0.5 rounded-md font-mono text-[8px]">
          <QrCode className="h-2.5 w-2.5" />
          <span>SCAN</span>
        </div>
      </div>

      {/* Hover Preview Overlay */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-4">
        <div className="bg-white text-zinc-900 rounded-full px-4 py-2 font-bold text-xs shadow-xl flex items-center gap-2 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
          <Eye className="h-3.5 w-3.5 text-primary" />
          <span>Interactive Preview</span>
        </div>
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
  const { data: existingBlocks = [] } = useQuery(blocksQuery(profile.id));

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
      const { data: currentBlocks } = await supabase
        .from("blocks")
        .select("id")
        .eq("profile_id", profile.id)
        .neq("type", "seo");
      if (currentBlocks && currentBlocks.length > 0) {
        await supabase
          .from("blocks")
          .delete()
          .in(
            "id",
            currentBlocks.map((b) => b.id),
          );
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
          }));
        if (restores.length > 0) {
          await supabase.from("blocks").insert(restores);
        }
      }
      if (savedTheme) {
        await supabase.from("profiles").update({ theme: savedTheme }).eq("id", profile.id);
        await qc.invalidateQueries({ queryKey: ["my-profile"] });
      }
      await qc.invalidateQueries({ queryKey: blocksQuery(profile.id).queryKey });
      flashSaved();
      setBackupBlocks(null);
      toast.success("Template application undone. Restored your previous layout!");
    } catch {
      toast.error("Could not undo template application.");
    }
  }

  async function applyTemplate(mode: "replace" | "add") {
    if (!selectedTemplate) return;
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
      const inserts = selectedTemplate.templateBlocks.map((b, i) => ({
        profile_id: profile.id,
        position: startPos + i,
        type: b.type,
        title: b.title,
        url: b.url ?? null,
        data: b.data as never,
        active: true,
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
        await supabase
          .from("profiles")
          .update({ theme: selectedTemplate.theme })
          .eq("id", profile.id);
        await qc.invalidateQueries({ queryKey: ["my-profile"] });
      }

      await qc.invalidateQueries({ queryKey: blocksQuery(profile.id).queryKey });
      flashSaved();
      toast.success(`Template "${selectedTemplate.name}" applied successfully!`, {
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
      display_name: previewTemplate.mockup.creatorName || profile.display_name,
      bio: previewTemplate.mockup.tagline || profile.bio,
      theme: previewTemplate.theme || profile.theme,
      plan: "business",
      upi_id: profile.upi_id || "creator@upi",
      verified_badge: "blue",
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
      id: "commerce",
      label: "Commerce & Retail",
      count: TEMPLATES.filter((t) => t.category === "commerce").length,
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
        <h1 className="text-2xl font-black text-foreground">Creator Page Templates</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Apply pre-built, high-converting block configurations designed for your niche. Every
          block, link, and color remains 100% customizable.
        </p>
      </div>

      {/* Undo Banner if template was recently applied */}
      {backupBlocks && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary animate-pulse flex-none" />
            <span className="font-semibold text-foreground">
              A template was recently applied. You can safely revert to your previous blocks and
              theme anytime.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => undoTemplate(backupBlocks.blocks, backupBlocks.theme)}
            className="h-8 text-xs font-bold gap-1.5 flex-none"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo & Restore
          </Button>
        </div>
      )}

      {/* Main Templates Hub Card */}
      <Card>
        <div className="space-y-6 pt-1">
          {/* Top Control Bar: Search Input & Category Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search templates"
                placeholder="Search templates (e.g. music, video, upi, shop)..."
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

            {/* Quick Status Pill */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground self-end sm:self-center">
              <span className="font-medium">
                Current Theme:{" "}
                <span className="font-bold text-foreground capitalize">
                  {profile.theme || "violet"}
                </span>
              </span>
              <span>•</span>
              <span>{existingBlocks.length} active blocks</span>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((tmpl) => {
                const IconComp = tmpl.icon;
                const isGated = tmpl.isPro && !paid;

                return (
                  <div
                    key={tmpl.id}
                    className={`group relative flex flex-col justify-between rounded-3xl border p-4 sm:p-5 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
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
                            <h3 className="font-extrabold text-foreground text-base leading-tight group-hover:text-primary transition-colors">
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
                          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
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
                        className="text-xs font-bold gap-1.5 flex-1 rounded-xl h-10 shadow-xs hover:shadow-md transition-all active:scale-[0.99]"
                        variant={isGated ? "outline" : "default"}
                        onClick={() => handleSelect(tmpl)}
                      >
                        <span>{isGated ? "Unlock Pro" : "Apply"}</span>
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

      {/* Enhanced Live Interactive Preview Dialog with Realistic Device Mockup */}
      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 rounded-3xl border border-border bg-card shadow-2xl">
          <DialogHeader className="pb-2 border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-bold text-foreground">
                  {previewTemplate?.name} Preview
                </DialogTitle>
                {previewTemplate?.isPro ? (
                  <ProBadge />
                ) : (
                  <span className="text-xs text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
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
              {previewTemplate?.desc}
            </DialogDescription>
          </DialogHeader>

          {/* Smartphone / Device Bezel Wrapper */}
          <div className="py-4 flex justify-center bg-slate-100/70 dark:bg-zinc-950/50 rounded-2xl p-4 border border-border/60">
            <div
              className={`transition-all duration-300 rounded-[38px] border-[8px] border-zinc-900 shadow-2xl overflow-hidden bg-background relative ${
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
        <DialogContent className="max-w-md rounded-3xl border border-border bg-card shadow-2xl p-6">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-xl font-extrabold text-foreground">
              Apply {selectedTemplate?.name}?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Choose how to configure these {selectedTemplate?.templateBlocks.length} pre-built
              blocks onto your QRslice page.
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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive flex-none mt-0.5 group-hover:scale-105 transition-transform">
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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary flex-none mt-0.5 group-hover:scale-105 transition-transform">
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
