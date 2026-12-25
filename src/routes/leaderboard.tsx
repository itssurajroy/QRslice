import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy, Users, QrCode, Store, Sparkles, ArrowRight } from "lucide-react";
import { MarketingNav } from "@/components/landing/MarketingNav";
import { VerifiedBadge } from "@/components/profile/VerifiedBadge";

export interface LeaderboardEntry {
  username: string;
  displayName: string;
  category: "creator" | "cafe";
  followers: number;
  scans: number;
  verificationTier: "none" | "blue" | "gold";
}

// Empty by default until live Supabase follower/scan aggregates are populated.
// Never invent fake counts or placeholder users.
const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [];

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Leaderboard — Top Creators & Cafes | QRslice" },
      {
        name: "description",
        content:
          "Discover top Indian creators, cafes, and small businesses on QRslice ranked by real followers and QR scans. No fake counts.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Leaderboard — Top Creators & Cafes | QRslice" },
      {
        property: "og:description",
        content: "Real rankings of Indian creators and cafes on QRslice by followers and QR scans.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.qrslice.com/leaderboard" },
      { property: "og:site_name", content: "QRslice" },
      { property: "og:image", content: "https://www.qrslice.com/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Leaderboard — Top Creators & Cafes | QRslice" },
      {
        name: "twitter:description",
        content: "Real rankings of Indian creators and cafes on QRslice.",
      },
      { name: "twitter:image", content: "https://www.qrslice.com/og-image.png" },
    ],
    links: [{ rel: "canonical", href: "https://www.qrslice.com/leaderboard" }],
  }),
  component: LeaderboardPage,
});

function LeaderboardPage() {
  const [categoryTab, setCategoryTab] = useState<"creator" | "cafe">("creator");
  const [sortBy, setSortBy] = useState<"followers" | "scans">("followers");

  const filtered = LEADERBOARD_ENTRIES.filter((entry) => entry.category === categoryTab).sort(
    (a, b) => (sortBy === "followers" ? b.followers - a.followers : b.scans - a.scans),
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 pt-28 pb-20">
        <div className="text-center space-y-3 mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 text-violet-800 px-3 py-1 text-xs font-bold border border-violet-200">
            <Trophy className="h-3.5 w-3.5" /> QRslice Community
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Top Creators &amp; Cafes
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Ranked strictly by real followers and QR scans across QRslice pages. No inflated numbers
            or fake profiles.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-8">
          <div
            role="tablist"
            aria-label="Leaderboard category"
            className="grid grid-cols-2 p-1 rounded-2xl bg-muted border border-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={categoryTab === "creator"}
              onClick={() => setCategoryTab("creator")}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                categoryTab === "creator"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-4 w-4" /> Creators
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={categoryTab === "cafe"}
              onClick={() => setCategoryTab("cafe")}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                categoryTab === "cafe"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Store className="h-4 w-4" /> Cafes
            </button>
          </div>

          <div
            role="group"
            aria-label="Sort leaderboard"
            className="grid grid-cols-2 p-1 rounded-2xl bg-muted border border-border"
          >
            <button
              type="button"
              onClick={() => setSortBy("followers")}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                sortBy === "followers"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-4 w-4" /> Followers
            </button>
            <button
              type="button"
              onClick={() => setSortBy("scans")}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                sortBy === "scans"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <QrCode className="h-4 w-4" /> Scans
            </button>
          </div>
        </div>

        {/* List or Honest Empty State */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-10 sm:p-14 text-center space-y-4 shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-extrabold">No rankings yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Real {categoryTab === "creator" ? "creator" : "cafe & business"} rankings appear here
              once followers and QR scans accumulate. Create your free page to claim a spot.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/sign-up"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm hover:opacity-95 transition"
              >
                Create free page <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/templates"
                className="min-h-[44px] inline-flex items-center justify-center rounded-2xl border border-border bg-card px-6 text-sm font-bold hover:bg-muted transition"
              >
                Browse templates
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((entry, idx) => (
              <Link
                key={entry.username}
                to="/$username"
                params={{ username: entry.username }}
                className="min-h-[64px] flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 hover:border-primary/40 transition shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 text-center text-sm font-extrabold text-muted-foreground">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm truncate">{entry.displayName}</span>
                      <VerifiedBadge
                        badge={entry.verificationTier}
                        username={entry.username}
                        size="sm"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground truncate">@{entry.username}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-extrabold">
                    {sortBy === "followers"
                      ? entry.followers.toLocaleString("en-IN")
                      : entry.scans.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-muted-foreground capitalize">{sortBy}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
