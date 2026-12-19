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
  Sparkles,
  Link2,
  IndianRupee,
  Palette,
  Award,
  Layers,
  ArrowRight,
  History,
  Megaphone,
  AlertTriangle,
} from "lucide-react";
import { useProfile, blocksQuery, myProfilesQuery } from "@/lib/dashboard";
import { getCreatorAnalyticsCounts, getCreatorEvents } from "@/lib/public.functions";
import { getQrAnalytics } from "@/lib/qr.functions";
import { getStoreOrdersAndBalance } from "@/lib/store.functions";
import { getPlatformPublicStatus } from "@/lib/admin.functions";
import { publicUrl } from "@/lib/validation";
import { Card } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => panelHead("Dashboard Home", "Overview of your QRslice creator page."),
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

export function DashboardHome() {
  const profile = useProfile();
  const qc = useQueryClient();
  const { data: blocks = [] } = useQuery(blocksQuery(profile.id));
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

  // Recent events telemetry
  const eventsQuery = useQuery({
    queryKey: ["creator-events-home", profile.id],
    queryFn: () => getCreatorEvents({ data: { profileId: profile.id, days: 7 } }),
  });

  // Real store orders & revenue
  const ordersBalanceQuery = useQuery({
    queryKey: ["orders_balance", profile.id],
    queryFn: async () => {
      try {
        return await getStoreOrdersAndBalance({ data: { profileId: profile.id } });
      } catch {
        return null;
      }
    },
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

  const { revenue7d, totalStoreRevenue, totalPaidOrders } = useMemo(() => {
    const orders = ordersBalanceQuery.data?.orders ?? [];
    const sevenDaysAgo = Date.now() - 7 * 864e5;
    let rev7 = 0;
    let paidCount = 0;
    let totalRev = 0;
    for (const o of orders) {
      if (o.status === "paid" || o.status === "fulfilled") {
        const amt = Number(o.amount_inr || 0);
        paidCount++;
        totalRev += amt;
        if (o.created_at && new Date(o.created_at).getTime() >= sevenDaysAgo) {
          rev7 += amt;
        }
      }
    }
    return {
      revenue7d: rev7,
      totalStoreRevenue: ordersBalanceQuery.data?.totalRevenueInr ?? totalRev,
      totalPaidOrders: ordersBalanceQuery.data?.totalSalesCount ?? paidCount,
    };
  }, [ordersBalanceQuery.data]);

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

    // Telemetry events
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
      nextTip: "Upload a high-res profile photo (+20 pts)",
      link: "/dashboard/profile",
    });

    const hasDisplayName = Boolean(profile.display_name && profile.display_name.trim().length >= 2);
    if (hasDisplayName) score += 15;
    items.push({
      label: "Display name added",
      passed: hasDisplayName,
      pts: 15,
      nextTip: "Add a clear display name for search ranking (+15 pts)",
      link: "/dashboard/profile",
    });

    const hasBio = Boolean(profile.bio && profile.bio.trim().length >= 20);
    if (hasBio) score += 15;
    items.push({
      label: "Bio added (min 20 chars)",
      passed: hasBio,
      pts: 15,
      nextTip: "Write a bio describing your work (+15 pts)",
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
      {/* Platform Announcement Banner */}
      {activeAnnouncement && activeAnnouncement.message?.trim() && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border p-4 text-xs sm:text-sm ${
            activeAnnouncement.type === "warning"
              ? "border-amber-500/30 bg-amber-500/10 text-amber-900"
              : "border-primary/20 bg-lavender/60 text-violet-ink"
          }`}
        >
          {activeAnnouncement.type === "warning" ? (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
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

      {/* Welcome Banner & Overview Headline */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-violet-ink truncate">
            Welcome back, {profile.display_name || `@${profile.username}`}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Here is your live page performance and activity over the last 7 days.
          </p>
        </div>
        {/* Exactly one Copy page link and one View live page action here (R3) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={copyPublicLink}
            className="gap-2 border-border text-xs sm:text-sm"
          >
            <Copy className="h-4 w-4 text-primary" />
            Copy page link
          </Button>
          <a
            href={pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition"
          >
            <ExternalLink className="h-4 w-4" />
            View live page
          </a>
        </div>
      </div>

      {/* New-User Checklist (Visible until all 4 steps are completed) */}
      {!checklistDone && (
        <Card className="border border-violet-200 bg-lavender/30 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-bold text-violet-ink text-base">Getting Started Checklist</h2>
                <p className="text-xs text-muted-foreground">
                  Complete these steps to optimize your page and drive your first scans.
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
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-border shadow-2xs">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-violet-ink">1. Claim your handle</p>
                <p className="text-muted-foreground mt-0.5">@{profile.username} claimed</p>
              </div>
            </div>

            {/* Step 2: Add 3 links */}
            <Link
              to="/dashboard/blocks"
              className="flex items-start gap-3 p-3 rounded-xl bg-white border border-border hover:border-primary transition shadow-2xs group"
            >
              {hasThreeLinks ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-violet-ink group-hover:text-primary">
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
              className="flex items-start gap-3 p-3 rounded-xl bg-white border border-border hover:border-primary transition shadow-2xs group"
            >
              {hasUpiId ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-violet-ink group-hover:text-primary">
                  3. Set up direct UPI
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {hasUpiId ? profile.upi_id : "Enable 0% fee tip jar"}
                </p>
              </div>
            </Link>

            {/* Step 4: Share QR */}
            <Link
              to="/dashboard/qr"
              onClick={markQrShared}
              className="flex items-start gap-3 p-3 rounded-xl bg-white border border-border hover:border-primary transition shadow-2xs group"
            >
              {qrShared ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground flex-none mt-0.5 group-hover:text-primary" />
              )}
              <div className="text-xs">
                <p className="font-bold text-violet-ink group-hover:text-primary">
                  4. Share your QR
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {qrShared ? "Ready to print" : "Download QR code"}
                </p>
              </div>
            </Link>
          </div>
        </Card>
      )}

      {/* Primary 7-Day Performance Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Page Views */}
        <Card className="p-5 border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Page Views (7d)</span>
            <div className="p-2 rounded-lg bg-lavender/50 text-primary">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-violet-ink">
              {views7.toLocaleString("en-IN")}
            </span>
            {viewDelta !== 0 && (
              <span
                className={`inline-flex items-center text-xs font-semibold ${viewDelta > 0 ? "text-emerald-600" : "text-amber-600"}`}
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
          {views7 === 0 && (
            <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
              No views yet — share your page to get your first scan.
            </p>
          )}
        </Card>

        {/* Link Clicks */}
        <Card className="p-5 border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Link Clicks (7d)</span>
            <div className="p-2 rounded-lg bg-lavender/50 text-primary">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-violet-ink">
              {clicks7.toLocaleString("en-IN")}
            </span>
            {clickDelta !== 0 && (
              <span
                className={`inline-flex items-center text-xs font-semibold ${clickDelta > 0 ? "text-emerald-600" : "text-amber-600"}`}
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
          {clicks7 === 0 && (
            <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
              No clicks recorded yet this week.
            </p>
          )}
        </Card>

        {/* Click-Through Rate (CTR) */}
        <Card className="p-5 border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Click-Through Rate</span>
            <div className="p-2 rounded-lg bg-lavender/50 text-primary">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-violet-ink">{ctr7}%</span>
            <span className="text-xs text-muted-foreground">clicks / views</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {views7 > 0
              ? `${clicks7} clicks from ${views7} total page visits.`
              : "Calculated automatically once visitors view your page."}
          </p>
        </Card>

        {/* QR Code Scans */}
        <Card className="p-5 border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>QR Scans (7d)</span>
            <div className="p-2 rounded-lg bg-lavender/50 text-primary">
              <QrCode className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-violet-ink">
              {qrScans7.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-muted-foreground">scans</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {qrScans7 > 0
              ? "Tracked via your branded QR codes."
              : "Print or share your QR to begin recording scans."}
          </p>
        </Card>

        {/* Tips & Revenue */}
        <Card className="p-5 border border-border bg-card shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Tips & Revenue (7d)</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-violet-ink">
              ₹{revenue7d.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-muted-foreground">0% fee</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2 border-t border-border/60 pt-2">
            {totalStoreRevenue > 0
              ? `₹${totalStoreRevenue.toLocaleString("en-IN")} total store revenue across ${totalPaidOrders} ${totalPaidOrders === 1 ? "order" : "orders"}.`
              : profile.upi_id
                ? "0% platform fee direct to your UPI."
                : "Set up your UPI ID in Settings to start receiving direct support from fans."}
          </p>
        </Card>
      </div>

      {/* Quick Actions Row (Deduplicated - R3) */}
      <div className="rounded-2xl border border-border bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-violet-ink mb-3 uppercase tracking-wider">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/dashboard/blocks"
            className="flex items-center gap-2.5 p-3 rounded-xl border border-border hover:border-primary hover:bg-pale/40 transition text-xs font-semibold text-violet-ink"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lavender text-primary">
              <Plus className="h-4 w-4" />
            </div>
            <span>Add a link</span>
          </Link>

          <Link
            to="/dashboard/qr"
            className="flex items-center gap-2.5 p-3 rounded-xl border border-border hover:border-primary hover:bg-pale/40 transition text-xs font-semibold text-violet-ink"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lavender text-primary">
              <QrCode className="h-4 w-4" />
            </div>
            <span>Download QR code</span>
          </Link>

          <Link
            to="/dashboard/templates"
            className="flex items-center gap-2.5 p-3 rounded-xl border border-border hover:border-primary hover:bg-pale/40 transition text-xs font-semibold text-violet-ink"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lavender text-primary">
              <Palette className="h-4 w-4" />
            </div>
            <span>Explore themes</span>
          </Link>

          <Link
            to="/dashboard/settings"
            className="flex items-center gap-2.5 p-3 rounded-xl border border-border hover:border-primary hover:bg-pale/40 transition text-xs font-semibold text-violet-ink"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lavender text-primary">
              <CreditCard className="h-4 w-4" />
            </div>
            <span>Payments & UPI</span>
          </Link>
        </div>
      </div>

      {/* Feature F8: Profile SEO Score Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-violet-ink text-base">
                Profile SEO & Discoverability Score
              </h2>
              <p className="text-xs text-muted-foreground">
                Optimizing your profile boosts search rankings and increases click-through rates.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-2xl font-black text-violet-ink">{seoDetails.score}</span>
              <span className="text-xs text-muted-foreground font-bold">/100</span>
            </div>
            <div className="h-3 w-28 sm:w-36 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  seoDetails.score >= 80
                    ? "bg-emerald-600"
                    : seoDetails.score >= 50
                      ? "bg-amber-500"
                      : "bg-primary"
                }`}
                style={{ width: `${seoDetails.score}%` }}
              />
            </div>
          </div>
        </div>

        {/* Single actionable next step recommendation (F8) */}
        {seoDetails.nextAction ? (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-black uppercase text-primary tracking-wider">
                Recommended Action
              </span>
              <p className="text-xs font-bold text-violet-ink">{seoDetails.nextAction.nextTip}</p>
            </div>
            <Button size="sm" asChild className="text-xs font-bold shrink-0">
              <Link to={seoDetails.nextAction.link}>
                <span>Take Action</span>
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-500/10 p-3 rounded-xl">
            <CheckCircle2 className="h-4 w-4" />
            <span>Awesome work! Your profile is 100% optimized for SEO and conversion.</span>
          </div>
        )}
      </div>

      {/* Feature F7: Multi-Profile Overview Table (If user has multiple profiles) */}
      {profilesList.length > 1 && (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <h2 className="font-extrabold text-violet-ink text-base">Your Creator Profiles</h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {profilesList.length}/3 profiles active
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
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender text-xs font-black text-primary">
                      {(p.display_name || p.username).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-violet-ink">
                          {p.display_name || `@${p.username}`}
                        </p>
                        {isActive && (
                          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        @{p.username} · Plan: {p.plan}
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
                      className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-violet-ink transition"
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
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-violet-ink text-base">Top Links by Clicks</h2>
            <Link
              to="/dashboard/analytics"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Full analytics &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs divide-y divide-border">
            {topLinks.length === 0 ? (
              <div className="py-8 text-center">
                <Link2 className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                <p className="text-sm font-semibold text-violet-ink">No link clicks yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  Add links and share your page with your audience to start recording visitor
                  clicks.
                </p>
                <Link
                  to="/dashboard/blocks"
                  className="inline-flex items-center gap-1.5 mt-3 text-xs font-bold text-primary hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add your first link
                </Link>
              </div>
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
                      <p className="font-bold text-sm text-violet-ink truncate">{link.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5 pl-7">{link.url}</p>
                  </div>
                  <div className="text-right flex-none">
                    <span className="font-extrabold text-sm text-violet-ink">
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
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-violet-ink text-base">Recent Activity</h2>
            <span className="text-xs text-muted-foreground">Last 5 actions</span>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
            {recentActivity.length === 0 ? (
              <div className="py-8 text-center">
                <Clock className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                <p className="text-sm font-semibold text-violet-ink">No recent activity yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  As visitors scan your QR code and interact with links on your public page,
                  real-time activity will show up here.
                </p>
              </div>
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
                      <p className="text-xs sm:text-sm font-semibold text-violet-ink">{act.text}</p>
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
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-violet-ink text-base">Direct UPI Tips History</h2>
              <p className="text-xs text-muted-foreground">
                All fan payments and tips transferred directly to your bank account with 0% platform
                deductions.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600 self-start sm:self-auto">
            0% Platform Fee
          </span>
        </div>

        <div className="py-6 text-center rounded-xl bg-pale/30 border border-border/60 px-4">
          <IndianRupee className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm font-bold text-violet-ink">
            ₹{totalStoreRevenue.toLocaleString("en-IN")} Total Store Revenue
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
            {totalPaidOrders > 0
              ? `${totalPaidOrders} completed digital store ${totalPaidOrders === 1 ? "order" : "orders"} recorded. `
              : ""}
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
            {totalPaidOrders > 0 && (
              <Button variant="outline" size="sm" asChild className="text-xs font-bold">
                <Link to="/dashboard/store">
                  <span>View Store Orders</span>
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardHome;
