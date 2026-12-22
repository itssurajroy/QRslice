import { panelHead } from "@/lib/metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Eye,
  MousePointerClick,
  TrendingUp,
  QrCode,
  Plus,
  Copy,
  ExternalLink,
  CreditCard,
  CheckCircle2,
  Circle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  ListChecks,
  Link2,
  IndianRupee,
  Palette,
  Layers,
  ArrowRight,
  History,
  Megaphone,
  AlertTriangle,
  User,
  BarChart3,
  Users,
  FileText,
} from "lucide-react";
import { useProfile, blocksQuery, myProfilesQuery } from "@/lib/dashboard";
import { getCreatorAnalyticsCounts, getCreatorEvents } from "@/lib/public.functions";
import { getQrAnalytics } from "@/lib/qr.functions";
import { getPlatformPublicStatus } from "@/lib/admin.functions";
import { publicUrl } from "@/lib/validation";
import { Card } from "@/components/dashboard/ProBadge";
import { planDisplayName } from "@/lib/plans";
import { pageLimit } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/StateViews";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => panelHead("Dashboard", "Your QRslice page at a glance."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: DashboardHome,
});

function formatRelativeTime(dateIso: string): string {
  const diffMs = Date.now() - new Date(dateIso).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateIso).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function DashboardHome() {
  const profile = useProfile();
  const qc = useQueryClient();
  const blocksState = useQuery(blocksQuery(profile.id));
  const blocks = blocksState.data ?? [];
  const allProfilesQuery = useQuery(myProfilesQuery);
  const profilesList = allProfilesQuery.data ?? [profile];

  // Shared QR tracker in localStorage
  const shareKey = `qrslice_qr_shared_${profile.id}`;
  const [qrShared, setQrShared] = useState(() => {
    try {
      return localStorage.getItem(shareKey) === "true";
    } catch {
      return false;
    }
  });

  // Real Database Counts: 7-day metrics
  const counts7 = useQuery({
    queryKey: ["creator-counts-7", profile.id],
    queryFn: () => getCreatorAnalyticsCounts({ data: { profileId: profile.id, days: 7 } }),
  });

  // Real Database Counts: 14-day metrics (to compute delta vs previous 7 days)
  const counts14 = useQuery({
    queryKey: ["creator-counts-14", profile.id],
    queryFn: () => getCreatorAnalyticsCounts({ data: { profileId: profile.id, days: 14 } }),
  });

  // Real QR scans
  const qrStats = useQuery({
    queryKey: ["qr-scans-home", profile.id],
    queryFn: () => getQrAnalytics({ data: { profileId: profile.id, days: 7 } }),
  });

  // Recent events
  const eventsQuery = useQuery({
    queryKey: ["creator-events-home", profile.id],
    queryFn: () => getCreatorEvents({ data: { profileId: profile.id, days: 7 } }),
  });

  // Active platform announcement banner
  const platformStatusQuery = useQuery({
    queryKey: ["platform-public-status"],
    queryFn: async () => {
      try {
        return await getPlatformPublicStatus();
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
  });

  const activeAnnouncement = platformStatusQuery.data?.announcementBanner?.active
    ? platformStatusQuery.data.announcementBanner
    : null;

  const views7 = counts7.data?.views ?? 0;
  const clicks7 = counts7.data?.clicks ?? 0;
  const ctr7 = views7 > 0 ? ((clicks7 / views7) * 100).toFixed(1) : "0.0";

  const totalViews14 = counts14.data?.views ?? 0;
  const prevViews = Math.max(0, totalViews14 - views7);
  const viewDelta = views7 - prevViews;

  const totalClicks14 = counts14.data?.clicks ?? 0;
  const prevClicks = Math.max(0, totalClicks14 - clicks7);
  const clickDelta = clicks7 - prevClicks;

  const qrScans7 = qrStats.data?.totalScans ?? 0;

  // Top 3 Links by real clicks
  const topLinks = useMemo(() => {
    const linkBlocks = blocks.filter((b) => b.type === "link" && b.active);
    const clickMap = new Map<string, number>();

    (eventsQuery.data ?? []).forEach((ev) => {
      if (ev.type === "click" && ev.block_id) {
        clickMap.set(ev.block_id, (clickMap.get(ev.block_id) ?? 0) + 1);
      }
    });

    return linkBlocks
      .map((b) => ({
        id: b.id,
        title: b.title || "Untitled Link",
        url: b.url || "",
        clicks: clickMap.get(b.id) ?? 0,
      }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 3);
  }, [blocks, eventsQuery.data]);

  // Recent activity stream (last 5 events)
  const recentActivity = useMemo(() => {
    const blockMap = new Map(blocks.map((b) => [b.id, b.title || "Link"]));
    const items: Array<{ id: string; text: string; date: string; icon: string }> = [];

    // Events
    (eventsQuery.data ?? []).forEach((ev, i) => {
      if (ev.type === "view") {
        items.push({
          id: `ev-view-${i}-${ev.created_at}`,
          text: "Page viewed by visitor",
          date: ev.created_at,
          icon: "eye",
        });
      } else if (ev.type === "click") {
        const title = ev.block_id ? blockMap.get(ev.block_id) || "Link" : "Link";
        items.push({
          id: `ev-click-${i}-${ev.created_at}`,
          text: `Link clicked: "${title}"`,
          date: ev.created_at,
          icon: "click",
        });
      }
    });

    // Recent blocks added
    blocks.forEach((b) => {
      if (b.created_at) {
        items.push({
          id: `block-${b.id}`,
          text: `Added block: "${b.title || b.type}"`,
          date: b.created_at,
          icon: "plus",
        });
      }
    });

    return items
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [eventsQuery.data, blocks]);

  // Checklist completion states
  const linkCount = blocks.filter((b) => b.type === "link").length;
  const hasClaimedUsername = Boolean(profile.username);
  const hasThreeLinks = linkCount >= 3;
  const hasUpiId = Boolean(profile.upi_id && profile.upi_id.trim());

  const checklistDone = hasClaimedUsername && hasThreeLinks && hasUpiId && qrShared;

  const pageUrl = publicUrl(profile.username);

  const copyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      toast.success("Page link copied to clipboard");
    } catch {
      toast.error("Couldn't copy. Please try again.");
    }
  };

  const markQrShared = () => {
    try {
      localStorage.setItem(shareKey, "true");
      setQrShared(true);
    } catch {
      // ignore
    }
  };

  // SEO Score calculation (0-100) strictly from real state (F8)
  const seoDetails = useMemo(() => {
    let score = 0;
    const items: { label: string; passed: boolean; pts: number; nextTip: string; link: string }[] =
      [];

    const hasAvatar = Boolean(profile.avatar_url);
    if (hasAvatar) score += 20;
    items.push({
      label: "Profile photo uploaded",
      passed: hasAvatar,
      pts: 20,
      nextTip: "Add a profile photo",
      link: "/dashboard/profile",
    });

    const hasDisplayName = Boolean(profile.display_name && profile.display_name.trim().length >= 2);
    if (hasDisplayName) score += 15;
    items.push({
      label: "Display name added",
      passed: hasDisplayName,
      pts: 15,
      nextTip: "Add a display name",
      link: "/dashboard/profile",
    });

    const hasBio = Boolean(profile.bio && profile.bio.trim().length >= 20);
    if (hasBio) score += 15;
    items.push({
      label: "Bio added (min 20 chars)",
      passed: hasBio,
      pts: 15,
      nextTip: "Add a bio",
      link: "/dashboard/profile",
    });

    const has3Links = blocks.filter((b) => b.type === "link" && b.active).length >= 3;
    if (has3Links) score += 20;
    items.push({
      label: "At least 3 active links",
      passed: has3Links,
      pts: 20,
      nextTip: "Add at least 3 active links to your best content (+20 pts)",
      link: "/dashboard/blocks",
    });

    const hasSocials = Boolean(
      profile.instagram || profile.youtube || profile.x_url || profile.linkedin,
    );
    if (hasSocials) score += 15;
    items.push({
      label: "Social handles connected",
      passed: hasSocials,
      pts: 15,
      nextTip: "Connect your Instagram, YouTube, or X profiles (+15 pts)",
      link: "/dashboard/profile",
    });

    const hasTheme = Boolean(profile.theme && profile.theme !== "clean");
    if (hasTheme) score += 15;
    items.push({
      label: "Custom page theme applied",
      passed: hasTheme,
      pts: 15,
      nextTip: "Choose an eye-catching page theme (+15 pts)",
      link: "/dashboard/templates",
    });

    const nextAction = items.find((i) => !i.passed) || null;

    return { score, items, nextAction };
  }, [profile, blocks]);

  const switchProfile = (id: string) => {
    window.sessionStorage.setItem("qrslice-profile", id);
    qc.invalidateQueries({ queryKey: ["my-profile"] });
    toast.success("Switched active profile");
  };

  return (
    <div className="space-y-8 pb-10">
      {(blocksState.isError || eventsQuery.isError) && (
        <p
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-xs font-bold text-destructive"
        >
          Some dashboard data couldn&apos;t load, so checklists and activity below may be
          incomplete.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              blocksState.refetch();
              eventsQuery.refetch();
            }}
          >
            Try again
          </button>
        </p>
      )}
      {/* Platform Announcement Banner */}
      {activeAnnouncement && activeAnnouncement.message?.trim() && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border p-4 text-xs sm:text-sm ${
            activeAnnouncement.type === "warning"
              ? "border-primary/30 bg-lavender text-[#17142B]"
              : "border-primary/20 bg-lavender/60 text-[#17142B]"
          }`}
        >
          {activeAnnouncement.type === "warning" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#4328D9]" />
          ) : (
            <Megaphone className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-bold">Platform Announcement</p>
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
              {activeAnnouncement.message}
            </p>
          </div>
        </div>
      )}

      {/* Page summary */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-[#17142B] bg-[#17142B] p-6 text-white shadow-[4px_4px_0_#5738F5] sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <span className="text-xs font-bold tracking-wide text-[#C9BFFB] uppercase">
              {planDisplayName(profile.plan)} plan · @{profile.username}
            </span>
            <h1 className="mt-3 break-words text-3xl font-black tracking-[-0.03em] text-white sm:text-4xl">
              Welcome back, {profile.display_name || `@${profile.username}`}
            </h1>
            <p className="mt-1.5 text-sm text-white/85">Page activity for the last 7 days.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyPublicLink}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs font-bold text-[#4328D9] transition hover:bg-[#EEEAFE] sm:text-sm"
            >
              <Copy className="h-4 w-4" />
              Copy page link
            </button>
            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-xs font-bold text-white ring-1 ring-white/40 transition hover:bg-white/10 sm:text-sm"
            >
              <ExternalLink className="h-4 w-4" />
              View live page
            </a>
          </div>
        </div>
      </section>

      {/* Setup checklist */}
      {!checklistDone && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
                <ListChecks className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-bold text-[#17142B] text-base">Setup checklist</h2>
                <p className="text-xs text-muted-foreground">
                  Complete these steps to finish setting up your page.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-primary bg-white px-2.5 py-1 rounded-full border border-violet-200">
              {[hasClaimedUsername, hasThreeLinks, hasUpiId, qrShared].filter(Boolean).length}/4
              Done
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {/* Step 1: Claim username */}
            <div className="flex items-start gap-3 rounded-2xl border border-primary/10 bg-white p-3.5">
              <CheckCircle2 className="h-5 w-5 text-primary flex-none mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-[#17142B]">1. Claim your handle</p>
                <p className="text-muted-foreground mt-0.5">@{profile.username} claimed</p>
              </div>
            </div>

            {/* Step 2: Add 3 links */}
            <Link
              to="/dashboard/blocks"
              className="flex items-start gap-3 rounded-2xl border border-primary/10 bg-white p-3.5 transition hover:border-primary/40 group"
            >
              {hasThreeLinks ? (
                <CheckCircle2 className="h-5 w-5 text-primary flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-[#17142B] group-hover:text-primary">
                  2. Add 3 links ({linkCount}/3)
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {hasThreeLinks ? "Complete" : "Add links to your work"}
                </p>
              </div>
            </Link>

            {/* Step 3: Add UPI ID */}
            <Link
              to="/dashboard/settings"
              className="flex items-start gap-3 rounded-2xl border border-primary/10 bg-white p-3.5 transition hover:border-primary/40 group"
            >
              {hasUpiId ? (
                <CheckCircle2 className="h-5 w-5 text-primary flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-[#17142B] group-hover:text-primary">
                  3. Set up direct UPI
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {hasUpiId ? profile.upi_id : "Add a UPI ID"}
                </p>
              </div>
            </Link>

            {/* Step 4: Share QR */}
            <Link
              to="/dashboard/qr"
              onClick={markQrShared}
              className="flex items-start gap-3 rounded-2xl border border-primary/10 bg-white p-3.5 transition hover:border-primary/40 group"
            >
              {qrShared ? (
                <CheckCircle2 className="h-5 w-5 text-primary flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-[#17142B] group-hover:text-primary">
                  4. Share your QR
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {qrShared ? "QR downloaded" : "Download QR code"}
                </p>
              </div>
            </Link>
          </div>
        </Card>
      )}

      {/* Last 7 days */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Page Views */}
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Page Views (7d)</span>
            <div className="rounded-2xl bg-lavender p-2.5 text-[#4328D9]">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#17142B] sm:text-3xl">
              {counts7.isLoading ? "…" : counts7.isError ? "—" : views7.toLocaleString("en-IN")}
            </span>
            {!counts7.isLoading &&
              !counts7.isError &&
              !counts14.isLoading &&
              !counts14.isError &&
              viewDelta !== 0 && (
                <span
                  className={`inline-flex items-center text-xs font-semibold ${viewDelta > 0 ? "text-success" : "text-muted-foreground"}`}
                >
                  {viewDelta > 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />
                  )}
                  {viewDelta > 0 ? `+${viewDelta}` : viewDelta} vs prev
                </span>
              )}
          </div>
          {counts7.isError ? (
            <p className="mt-2 border-t border-primary/10 pt-2 text-xs text-muted-foreground">
              Views are unavailable right now. Refresh to try again.
            </p>
          ) : (
            !counts7.isLoading &&
            views7 === 0 && (
              <p className="mt-2 border-t border-primary/10 pt-2 text-xs text-muted-foreground">
                No views recorded yet.
              </p>
            )
          )}
        </Card>

        {/* Link Clicks */}
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Link Clicks (7d)</span>
            <div className="rounded-2xl bg-lavender p-2.5 text-[#4328D9]">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#17142B] sm:text-3xl">
              {counts7.isLoading ? "…" : counts7.isError ? "—" : clicks7.toLocaleString("en-IN")}
            </span>
            {!counts7.isLoading &&
              !counts7.isError &&
              !counts14.isLoading &&
              !counts14.isError &&
              clickDelta !== 0 && (
                <span
                  className={`inline-flex items-center text-xs font-semibold ${clickDelta > 0 ? "text-success" : "text-muted-foreground"}`}
                >
                  {clickDelta > 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />
                  )}
                  {clickDelta > 0 ? `+${clickDelta}` : clickDelta} vs prev
                </span>
              )}
          </div>
          {!counts7.isLoading && !counts7.isError && clicks7 === 0 && (
            <p className="mt-2 border-t border-primary/10 pt-2 text-xs text-muted-foreground">
              No clicks recorded yet this week.
            </p>
          )}
        </Card>

        {/* Click-Through Rate (CTR) */}
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Click-Through Rate</span>
            <div className="rounded-2xl bg-lavender p-2.5 text-[#4328D9]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#17142B] sm:text-3xl">
              {counts7.isLoading ? "…" : counts7.isError ? "—" : `${ctr7}%`}
            </span>
            <span className="text-xs text-muted-foreground">clicks / views</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {counts7.isLoading
              ? "Loading click-through rate…"
              : counts7.isError
                ? "Click-through rate is unavailable right now."
                : views7 > 0
                  ? `${clicks7} clicks from ${views7} total page visits.`
                  : "Shown once views are recorded."}
          </p>
        </Card>

        {/* QR Code Scans */}
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>QR Scans (7d)</span>
            <div className="rounded-2xl bg-lavender p-2.5 text-[#4328D9]">
              <QrCode className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#17142B] sm:text-3xl">
              {qrStats.isLoading ? "…" : qrStats.isError ? "—" : qrScans7.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-muted-foreground">scans</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {qrStats.isLoading
              ? "Loading scan counts…"
              : qrStats.isError
                ? "Scan counts are unavailable right now."
                : qrScans7 > 0
                  ? "From your QR codes."
                  : "Share your QR code to record scans."}
          </p>
        </Card>

        {/* UPI Support Status */}
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>UPI Support</span>
            <div className="rounded-2xl bg-lavender p-2.5 text-[#4328D9]">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#17142B] sm:text-3xl">
              {profile.upi_id ? "Active" : "Not set"}
            </span>
            <span className="text-xs text-muted-foreground">0% fee</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {profile.upi_id
              ? "Payments go directly to your UPI ID."
              : "Add a UPI ID in Settings to accept payments."}
          </p>
        </Card>
      </div>

      {/* Shortcuts Row (Deduplicated - R3) */}
      <div className="rounded-2xl border border-primary/10 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#17142B] uppercase tracking-wider">Shortcuts</h2>
          <p className="text-xs text-muted-foreground">
            Every section of your dashboard, one tap away.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          <Link
            to="/dashboard/blocks"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <Plus className="h-4 w-4" />
            </div>
            <span>Add a link</span>
          </Link>

          <Link
            to="/dashboard/qr"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <QrCode className="h-4 w-4" />
            </div>
            <span>Download QR code</span>
          </Link>

          <Link
            to="/dashboard/templates"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <Palette className="h-4 w-4" />
            </div>
            <span>Themes</span>
          </Link>

          <Link
            to="/dashboard/settings"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <CreditCard className="h-4 w-4" />
            </div>
            <span>Payments & UPI</span>
          </Link>

          <Link
            to="/dashboard/profile"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <User className="h-4 w-4" />
            </div>
            <span>Profile</span>
          </Link>

          <Link
            to="/dashboard/analytics"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <BarChart3 className="h-4 w-4" />
            </div>
            <span>Analytics</span>
          </Link>

          <Link
            to="/dashboard/leads"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <Users className="h-4 w-4" />
            </div>
            <span>Leads</span>
          </Link>

          <Link
            to="/dashboard/media-kit"
            className="flex items-center gap-2.5 rounded-2xl border border-primary/10 bg-white p-3.5 text-xs font-bold text-[#17142B] transition hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#5738F5] text-white">
              <FileText className="h-4 w-4" />
            </div>
            <span>Media kit</span>
          </Link>
        </div>
      </div>

      {/* Profile completeness */}
      <div className="rounded-2xl border border-primary/10 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ListChecks className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-[#17142B] text-base">Profile completeness</h2>
              <p className="text-xs text-muted-foreground">
                Based on your photo, name, bio, links and UPI details.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-2xl font-bold text-[#17142B]">
                {blocksState.isLoading ? "…" : blocksState.isError ? "—" : seoDetails.score}
              </span>
              <span className="text-xs text-muted-foreground font-bold">/100</span>
            </div>
            <div className="h-3 w-28 sm:w-36 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5738F5] transition-all duration-500"
                style={{
                  width: `${blocksState.isLoading || blocksState.isError ? 0 : seoDetails.score}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Next step */}
        {seoDetails.nextAction ? (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary tracking-wider">
                Next step
              </span>
              <p className="text-xs font-bold text-[#17142B]">{seoDetails.nextAction.nextTip}</p>
            </div>
            <Button size="sm" asChild className="shrink-0 rounded-full px-4 text-xs font-bold">
              <Link to={seoDetails.nextAction.link}>
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-lavender p-3.5 text-xs font-bold text-[#4328D9]">
            <CheckCircle2 className="h-4 w-4" />
            <span>All profile checks are complete.</span>
          </div>
        )}
      </div>

      {/* Profiles */}
      {profilesList.length > 1 && (
        <div className="space-y-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <h2 className="font-bold text-[#17142B] text-base">Your profiles</h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {profilesList.length}/{pageLimit(profile.plan)} profiles active
            </span>
          </div>

          <div className="divide-y divide-border">
            {profilesList.map((p) => {
              const isActive = p.id === profile.id;
              return (
                <div
                  key={p.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender text-xs font-bold text-primary">
                      {(p.display_name || p.username).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#17142B]">
                          {p.display_name || `@${p.username}`}
                        </p>
                        {isActive && (
                          <span className="rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-[#4328D9]">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        @{p.username} · {planDisplayName(p.plan)} plan
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isActive ? "secondary" : "outline"}
                      disabled={isActive}
                      onClick={() => switchProfile(p.id)}
                      className="text-xs font-semibold"
                    >
                      {isActive ? "Active Now" : "Switch Profile"}
                    </Button>
                    <a
                      href={publicUrl(p.username)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-[#17142B] transition"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>View</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two Column Layout: Top 3 Links & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top 3 Links by Clicks */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#17142B] text-base">Top Links by Clicks</h2>
              <p className="text-xs text-muted-foreground">
                Your most-clicked links in the last 7 days.
              </p>
            </div>
            <Link
              to="/dashboard/analytics"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Full analytics &rarr;
            </Link>
          </div>

          <div className="divide-y divide-primary/10 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
            {blocksState.isLoading || eventsQuery.isLoading ? (
              <div className="space-y-3 py-2" role="status" aria-label="Loading top links">
                <Skeleton className="h-10 rounded-2xl" />
                <Skeleton className="h-10 rounded-2xl" />
                <Skeleton className="h-10 rounded-2xl" />
              </div>
            ) : blocksState.isError || eventsQuery.isError ? (
              <p role="alert" className="py-8 text-center text-sm font-semibold text-[#6B6584]">
                Couldn&rsquo;t load link clicks.{" "}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center px-2 font-bold text-[#4328D9] underline"
                  onClick={() => {
                    blocksState.refetch();
                    eventsQuery.refetch();
                  }}
                >
                  Try again
                </button>
              </p>
            ) : topLinks.length === 0 ? (
              <EmptyState
                icon={<Link2 className="h-6 w-6" aria-hidden="true" />}
                title="No link clicks yet"
                description="Add links and share your page with your audience to start recording visitor clicks."
                action={
                  <Link
                    to="/dashboard/blocks"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" /> Add your first link
                  </Link>
                }
              />
            ) : (
              topLinks.map((link, idx) => (
                <div
                  key={link.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lavender text-[11px] font-bold text-primary">
                        {idx + 1}
                      </span>
                      <p className="font-bold text-sm text-[#17142B] truncate" title={link.title}>
                        {link.title}
                      </p>
                    </div>
                    <p
                      className="text-xs text-muted-foreground truncate mt-0.5 pl-7"
                      title={link.url}
                    >
                      {link.url}
                    </p>
                  </div>
                  <div className="text-right flex-none">
                    <span className="font-bold text-sm text-[#17142B]">
                      {link.clicks.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] text-muted-foreground block">clicks</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#17142B] text-base">Recent Activity</h2>
              <p className="text-xs text-muted-foreground">Latest views and clicks on your page.</p>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">Last 5 actions</span>
          </div>

          <div className="rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
            {blocksState.isLoading || eventsQuery.isLoading ? (
              <div className="space-y-3 py-2" role="status" aria-label="Loading recent activity">
                <Skeleton className="h-10 rounded-2xl" />
                <Skeleton className="h-10 rounded-2xl" />
                <Skeleton className="h-10 rounded-2xl" />
              </div>
            ) : blocksState.isError || eventsQuery.isError ? (
              <p role="alert" className="py-8 text-center text-sm font-semibold text-[#6B6584]">
                Couldn&rsquo;t load recent activity.{" "}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center px-2 font-bold text-[#4328D9] underline"
                  onClick={() => {
                    blocksState.refetch();
                    eventsQuery.refetch();
                  }}
                >
                  Try again
                </button>
              </p>
            ) : recentActivity.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-6 w-6" aria-hidden="true" />}
                title="No recent activity yet"
                description="As visitors scan your QR code and interact with links on your public page, activity will show up here."
                action={
                  <Link
                    to="/dashboard/qr"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" /> Share your QR code
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {recentActivity.map((act) => (
                  <div
                    key={act.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-lavender/60 flex items-center justify-center text-primary flex-none">
                        {act.icon === "eye" ? (
                          <Eye className="h-4 w-4" />
                        ) : act.icon === "click" ? (
                          <MousePointerClick className="h-4 w-4" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-[#17142B]">{act.text}</p>
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap pl-2">
                      {formatRelativeTime(act.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feature F5: Direct UPI Tips History Card (₹0 honest empty state) */}
      <div className="space-y-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lavender text-primary">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-[#17142B] text-base">Direct UPI Tips</h2>
              <p className="text-xs text-muted-foreground">
                Tips go straight to your bank account with 0% platform deductions. Because QRslice
                never touches that money, individual tips are not tracked or listed here — check
                your UPI app or bank statement for tip history.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-lavender px-2.5 py-1 text-xs font-bold text-primary self-start sm:self-auto">
            0% Platform Fee
          </span>
        </div>

        <div className="rounded-2xl border border-primary/10 bg-lavender/40 px-4 py-6 text-center">
          <IndianRupee className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm font-bold text-[#17142B]">
            {profile.upi_id ? "UPI tip jar is live" : "UPI tip jar is not set up yet"}
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
            {profile.upi_id
              ? `Your UPI tip jar is active for ${profile.upi_id}. Direct fan contributions go straight to your bank account without any intermediary escrow.`
              : "Set up your direct UPI handle in Settings to enable the 0% platform fee tip jar on your public page."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" asChild className="text-xs font-bold">
              <Link to="/dashboard/settings">
                <CreditCard className="h-3.5 w-3.5 mr-1" />
                <span>Configure Payments & UPI</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
