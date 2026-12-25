import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo, lazy, Suspense } from "react";
import { VerificationTierButton } from "@/components/admin/VerificationTierButton";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ExternalLink,
  Download,
  Search,
  Filter,
  ShieldCheck,
  TrendingUp,
  Activity,
  Eye,
  MousePointerClick,
  Users as UsersIcon,
  Layers,
  Server,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  CreditCard,
  UserCheck,
  Ban,
  Globe,
  Plus,
  Trash2,
  Tag,
  ShieldAlert,
  Check,
  UserPlus,
  UserMinus,
  Key,
  AlertCircle,
  Percent,
  Shield,
  Database,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export { ModerationView } from "./ModerationView";
export { SupportView } from "./SupportView";
export { AnnouncementsView } from "./AnnouncementsView";
export { StoreAdminView } from "./StoreAdminView";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { adminQuery, planCounts, userPlan } from "@/lib/admin";
import { adminAction } from "@/lib/admin.functions";
import { downloadCsv } from "@/lib/csv";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const number = (n: number) => n.toLocaleString("en-IN");
const currency = (n: number) => `₹${n.toLocaleString("en-IN")}`;
// A stat the payload did not include is unknown, not zero: show a dash.
const statNumber = (stats: Record<string, number>, key: string) =>
  typeof stats[key] === "number" ? number(stats[key]) : "—";
const statCurrency = (stats: Record<string, number>, key: string) =>
  typeof stats[key] === "number" ? currency(stats[key]) : "—";

// Client-side pagination shared by the Users and Profiles tables.
const ADMIN_PAGE_SIZE = 20;

function PaginationControls({
  page,
  total,
  label,
  onPageChange,
}: {
  page: number;
  total: number;
  label: string;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * ADMIN_PAGE_SIZE + 1;
  const end = Math.min(total, safePage * ADMIN_PAGE_SIZE);
  return (
    <nav
      aria-label={`${label} pages`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200/70 bg-[#EEEAFE]/60 px-4 py-3 text-xs shadow-sm"
    >
      <span className="font-medium tabular-nums text-[#17142B]">
        Showing {number(start)}–{number(end)} of {number(total)} {label}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="min-h-11 gap-1 rounded-xl border-violet-200 bg-white px-3 text-xs font-semibold text-[#4328D9] shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Previous
        </Button>
        <span
          aria-live="polite"
          className="min-w-20 text-center font-semibold tabular-nums text-[#17142B]"
        >
          Page {number(safePage)} of {number(totalPages)}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="min-h-11 gap-1 rounded-xl border-violet-200 bg-white px-3 text-xs font-semibold text-[#4328D9] shadow-sm transition hover:border-violet-300 hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}

const LazyAdminEngagementChart = lazy(async () => {
  const {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip: RechartsTooltip,
    CartesianGrid,
  } = await import("recharts");
  return {
    default: function AdminEngagementChart({
      data,
    }: {
      data: Array<{ date: string; views: number; clicks: number }>;
    }) {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E2FA" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "#57536E" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "#57536E" }}
              allowDecimals={false}
            />
            <RechartsTooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #E7E2FA",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
              }}
            />
            <Area
              type="monotone"
              dataKey="views"
              stroke="#5738F5"
              strokeWidth={2}
              fill="#EEEAFE"
              fillOpacity={0.6}
            />
            <Area
              type="monotone"
              dataKey="clicks"
              stroke="#A21CAF"
              strokeWidth={2}
              fill="#FAE8FF"
              fillOpacity={0.6}
            />
          </AreaChart>
        </ResponsiveContainer>
      );
    },
  };
});

const LazyAdminSignupsChart = lazy(async () => {
  const {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip: RechartsTooltip,
    CartesianGrid,
  } = await import("recharts");
  return {
    default: function AdminSignupsChart({
      data,
    }: {
      data: Array<{ date: string; count: number }>;
    }) {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E2FA" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "#57536E" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "#57536E" }}
              allowDecimals={false}
            />
            <RechartsTooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                borderRadius: "8px",
                border: "1px solid #E7E2FA",
              }}
            />
            <Bar dataKey="count" fill="#5738F5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    },
  };
});

function Breakdown() {
  const { data } = useSuspenseQuery(adminQuery);
  const counts = planCounts(data);
  const totalUsers = counts.reduce((acc, c) => acc + c.count, 0);
  const total = totalUsers || 1;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {counts.map(({ plan, count }) => {
        const percentage = Math.round((count / total) * 100);
        return (
          <div
            key={plan}
            className="rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold capitalize text-muted-foreground">{plan}</span>
              <Badge
                variant={plan === "business" ? "default" : plan === "pro" ? "secondary" : "outline"}
              >
                {totalUsers === 0 ? "— of users" : `${percentage}% of users`}
              </Badge>
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">{number(count)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {plan === "free"
                ? "Standard limits (1 link page)"
                : plan === "pro"
                  ? "Pro tools, custom styles & analytics"
                  : "3 profile slots & custom domain access"}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function useAction() {
  const action = useServerFn(adminAction);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async (data: Parameters<typeof action>[0]["data"]) => {
    setBusy(true);
    try {
      await action({ data });
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      await qc.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Done.");
    } catch (e) {
      toast.error(
        e instanceof Error && e.message.includes("owner")
          ? "The owner account cannot be suspended."
          : "Could not save. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

export function Overview() {
  const { data } = useSuspenseQuery(adminQuery);
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [signupsRange, setSignupsRange] = useState<"7d" | "30d">("7d");

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await qc.invalidateQueries({ queryKey: ["admin-data"] });
      toast.success("Metrics updated");
    } catch {
      toast.error("Could not refresh metrics. Please try again.");
    } finally {
      setRefreshing(false);
    }
  };

  const stats = data.stats as Record<string, number>;
  const totalViews = typeof stats["views"] === "number" ? stats["views"] : null;
  const totalClicks = typeof stats["clicks"] === "number" ? stats["clicks"] : null;
  const ctr =
    totalViews !== null && totalClicks !== null && totalViews > 0
      ? ((totalClicks / totalViews) * 100).toFixed(1)
      : null;
  // Single source of truth: every count below is derived from the same
  // adminQuery payload the tables render, so cards cannot drift apart.
  // planCounts/userPlan in src/lib/admin.ts own plan membership.
  const overviewPlanCounts = planCounts(data);
  const totalUsers = data.users.length;
  const totalProfiles = data.profiles.length;
  const paidCount = overviewPlanCounts
    .filter((c) => c.plan !== "free")
    .reduce((acc, c) => acc + c.count, 0);
  const activeSubscribers = (data.subscriptions ?? []).filter(
    (sub) => sub.status === "active",
  ).length;
  const paidRatio = totalUsers > 0 ? ((paidCount / totalUsers) * 100).toFixed(1) : null;

  // Build daily timeline from real telemetry (A2: zero-fill, no fabricated 1.0 fallbacks)
  const chartData = useMemo(() => {
    const dayMap = new Map<string, { date: string; views: number; clicks: number }>();
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      dayMap.set(key, { date: key, views: 0, clicks: 0 });
    }

    data.recentEvents.forEach((ev) => {
      if (ev.type === "view" || ev.type === "click") {
        const d = new Date(ev.created_at);
        const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        if (dayMap.has(key)) {
          const item = dayMap.get(key)!;
          if (ev.type === "click") item.clicks++;
          else item.views++;
        }
      }
    });

    return Array.from(dayMap.values());
  }, [data.recentEvents]);

  const signupsData = useMemo(() => {
    if (signupsRange === "30d" && data.growthMetrics?.signups30dSeries?.length) {
      return data.growthMetrics.signups30dSeries;
    }
    return data.growthMetrics?.signups7d ?? [];
  }, [signupsRange, data.growthMetrics]);

  return (
    <div className="space-y-8">
      {/* Top Banner & Quick Controls (A6b: remove 'Real-time' claim) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
          <p className="text-sm text-muted-foreground">
            Platform telemetry, creator engagement, and platform health.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-[#5738F5] text-white hover:bg-[#4328D9]"
            onClick={() => {
              const rows: (string | number)[][] = [
                ["Metric", "Value"],
                ["Total Users", totalUsers],
                ["Paid Users", paidCount],
                ["Total Profiles", totalProfiles],
                ["Total Views", totalViews ?? "—"],
                ["Total Clicks", totalClicks ?? "—"],
                ["Platform CTR (%)", ctr ?? "—"],
                ["Daily Active Users (DAU)", stats["dau"] ?? "—"],
                ["Signups (30d)", stats["signups30d"] ?? "—"],
                ["Monthly Recurring Revenue (MRR)", stats["mrr"] ?? "—"],
                ["Annual Run Rate (ARR)", stats["arr"] ?? "—"],
              ];
              downloadCsv(
                `qrslice-platform-metrics-${new Date().toISOString().slice(0, 10)}.csv`,
                rows,
              );
              toast.success("Metrics exported to CSV.");
            }}
          >
            <Download className="h-4 w-4" />
            Export Audit CSV
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 min-[1800px]:grid-cols-6">
        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Monthly Recurring Revenue</span>
            <CreditCard className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-emerald-700">
            {statCurrency(stats, "mrr")}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{number(activeSubscribers)}</span>{" "}
            active paid subscriptions
          </div>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Annualized Run-Rate (ARR)</span>
            <TrendingUp className="h-4 w-4 text-[#5738F5]" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-violet-ink">
            {statCurrency(stats, "arr")}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            Projected ARR based on active recurring plans
          </div>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Creator Pages</span>
            <Globe className="h-4 w-4 text-[#5738F5]" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-foreground">
            {number(totalProfiles)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            Public link-in-bio pages across all creators
          </div>
        </div>

        {/* Total Users (A6e: clarify paid conversion) */}
        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Total Registered Users</span>
            <UsersIcon className="h-4 w-4 text-[#5738F5]" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-foreground">
            {number(totalUsers)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-semibold text-emerald-700">
              {paidRatio === null ? "—" : `${paidRatio}%`}
            </span>{" "}
            paid conversion (paid users ÷ total users)
          </div>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Platform Traffic</span>
            <Eye className="h-4 w-4 text-sky-700" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-foreground">
            {totalViews === null ? "—" : number(totalViews)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-semibold text-sky-700">
              {totalClicks === null ? "—" : number(totalClicks)}
            </span>{" "}
            total link clicks
          </div>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Click-Through Rate</span>
            <MousePointerClick className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums sm:text-3xl text-foreground">
            {ctr === null ? "—" : `${ctr}%`}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            Platform-wide visitor engagement
          </div>
        </div>
      </div>

      {/* Traffic chart */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold">Activity</h3>
            <p className="text-xs text-muted-foreground">
              Daily profile views and link clicks over past 7 days
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-foreground">
              <span className="h-3 w-3 shrink-0 rounded bg-[#5738F5]" />
              Views ({number(chartData.reduce((acc, d) => acc + d.views, 0))})
            </span>
            <span className="flex items-center gap-1.5 text-foreground">
              <span className="h-3 w-3 rounded bg-sky-600" />
              Clicks ({number(chartData.reduce((acc, d) => acc + d.clicks, 0))})
            </span>
          </div>
        </div>
        <div className="h-64 w-full">
          <Suspense fallback={<Skeleton className="h-full w-full rounded-xl" />}>
            <LazyAdminEngagementChart data={chartData} />
          </Suspense>
        </div>
      </div>

      {/* Platform Growth & Active Users Section (P1) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-foreground">Active users</h3>
              <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                From admin data
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Unique creators generating views, link clicks, or dashboard updates
            </p>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="rounded-xl border border-border bg-pale/50 p-3">
                <span className="text-xs font-semibold text-muted-foreground">
                  Daily Active (DAU)
                </span>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {statNumber(stats, "dau")}
                </p>
                <span className="text-[11px] text-muted-foreground">Past 24 hours</span>
              </div>
              <div className="rounded-xl border border-border bg-pale/50 p-3">
                <span className="text-xs font-semibold text-muted-foreground">
                  Monthly Active (MAU)
                </span>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {statNumber(stats, "mau")}
                </p>
                <span className="text-[11px] text-muted-foreground">Past 30 days</span>
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground flex justify-between">
            <span>New accounts (last 30d):</span>
            <strong className="text-foreground">{statNumber(stats, "signups30d")}</strong>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
            <div>
              <h3 className="text-base font-bold text-foreground mb-0.5">
                New Registrations ({signupsRange === "7d" ? "Past 7 Days" : "Past 30 Days"})
              </h3>
              <p className="text-xs text-muted-foreground">
                Daily signup rate across creator tiers (zero-filled)
              </p>
            </div>
            <div
              className="flex items-center gap-1 self-start rounded-xl border border-violet-200/70 bg-[#EEEAFE]/70 p-1 sm:self-auto"
              role="group"
              aria-label="Signup range"
            >
              <Button
                variant={signupsRange === "7d" ? "default" : "ghost"}
                size="sm"
                aria-pressed={signupsRange === "7d"}
                className={`min-h-11 min-w-20 px-3 text-xs font-semibold ${signupsRange === "7d" ? "bg-[#5738F5] text-white hover:bg-[#4328D9]" : "text-[#17142B]/70 hover:text-[#4328D9]"}`}
                onClick={() => setSignupsRange("7d")}
              >
                7 Days
              </Button>
              <Button
                variant={signupsRange === "30d" ? "default" : "ghost"}
                size="sm"
                aria-pressed={signupsRange === "30d"}
                className={`min-h-11 min-w-20 px-3 text-xs font-semibold ${signupsRange === "30d" ? "bg-[#5738F5] text-white hover:bg-[#4328D9]" : "text-[#17142B]/70 hover:text-[#4328D9]"}`}
                onClick={() => setSignupsRange("30d")}
              >
                30 Days
              </Button>
            </div>
          </div>
          <div className="h-36 w-full">
            <Suspense fallback={<Skeleton className="h-full w-full rounded-xl" />}>
              <LazyAdminSignupsChart data={signupsData} />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Traffic Sources Breakdown (P1) */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-foreground">Traffic sources</h3>
            <p className="text-xs text-muted-foreground">
              Visitor origin distribution across all creator bio pages
            </p>
          </div>
          <Badge variant="outline" className="border-violet-300 text-violet-700">
            Attribution
          </Badge>
        </div>
        {!data.growthMetrics?.trafficSources?.length ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No traffic attribution has been recorded yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.growthMetrics.trafficSources.map((ts) => (
              <div key={ts.source} className="rounded-xl border border-border p-4 bg-pale/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-foreground">{ts.source}</span>
                  <span className="text-xs font-bold text-violet-700">{ts.percent}%</span>
                </div>
                <div className="w-full bg-border rounded-full h-2 overflow-hidden mb-2">
                  <div
                    className="h-2 rounded-full bg-[#5738F5] transition-all"
                    style={{ width: `${ts.percent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{number(ts.count)} recorded visits</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top 10 Creators by Views & Clicks (P1) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Top Creators by Views</h3>
              <p className="text-xs text-muted-foreground">Most visited creator bio pages</p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              Top 10
            </Badge>
          </div>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {(data.growthMetrics?.topCreatorsByViews ?? []).slice(0, 10).map((c, i) => (
              <div
                key={c.id}
                className="qs-card flex items-center justify-between gap-3 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#4B4763]">#{i + 1}</p>
                  <a
                    href={`/${c.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center text-sm font-extrabold text-[#17142B] hover:text-[#4328D9]"
                  >
                    @{c.username}
                  </a>
                </div>
                <div className="flex flex-col items-end gap-1 text-right text-xs">
                  <Badge variant="outline" className="text-[11px] font-bold uppercase">
                    {c.plan}
                  </Badge>
                  <span className="font-bold tabular-nums text-[#17142B]">
                    {number(c.views)} views
                  </span>
                  <span className="tabular-nums text-[#4B4763]">{number(c.clicks)} clicks</span>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-border bg-pale/50 text-muted-foreground">
                <tr>
                  <th scope="col" className="p-2 font-semibold">
                    #
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    Creator
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    Tier
                  </th>
                  <th scope="col" className="p-2 font-semibold text-right">
                    Views
                  </th>
                  <th scope="col" className="p-2 font-semibold text-right">
                    Clicks
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(data.growthMetrics?.topCreatorsByViews ?? []).slice(0, 10).map((c, i) => (
                  <tr key={c.id} className="hover:bg-pale/30">
                    <td className="p-2 font-bold text-muted-foreground">#{i + 1}</td>
                    <td className="p-2 font-semibold text-foreground">
                      <a
                        href={`/${c.username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm hover:text-[#4328D9] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                      >
                        @{c.username}
                      </a>
                    </td>
                    <td className="p-2">
                      <Badge variant="secondary" className="text-xs uppercase font-bold">
                        {c.plan}
                      </Badge>
                    </td>
                    <td className="p-2 text-right font-bold text-foreground">{number(c.views)}</td>
                    <td className="p-2 text-right text-muted-foreground">{number(c.clicks)}</td>
                  </tr>
                ))}
                {(!data.growthMetrics?.topCreatorsByViews ||
                  data.growthMetrics.topCreatorsByViews.length === 0) && (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-muted-foreground">
                      No creator activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Top Creators by Clicks</h3>
              <p className="text-xs text-muted-foreground">Highest link engagement rates</p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              Top 10
            </Badge>
          </div>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {(data.growthMetrics?.topCreatorsByClicks ?? []).slice(0, 10).map((c, i) => {
              const creatorCtr = c.views > 0 ? ((c.clicks / c.views) * 100).toFixed(1) : "0.0";
              return (
                <div
                  key={c.id}
                  className="qs-card flex items-center justify-between gap-3 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#4B4763]">#{i + 1}</p>
                    <a
                      href={`/${c.username}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-sm font-extrabold text-[#17142B] hover:text-[#4328D9]"
                    >
                      @{c.username}
                    </a>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right text-xs">
                    <Badge variant="outline" className="text-[11px] font-bold uppercase">
                      {c.plan}
                    </Badge>
                    <span className="font-bold tabular-nums text-[#17142B]">
                      {number(c.clicks)} clicks
                    </span>
                    <span className="tabular-nums text-[#4B4763]">{creatorCtr}% CTR</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-border bg-pale/50 text-muted-foreground">
                <tr>
                  <th scope="col" className="p-2 font-semibold">
                    #
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    Creator
                  </th>
                  <th scope="col" className="p-2 font-semibold">
                    Tier
                  </th>
                  <th scope="col" className="p-2 font-semibold text-right">
                    Clicks
                  </th>
                  <th scope="col" className="p-2 font-semibold text-right">
                    CTR
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(data.growthMetrics?.topCreatorsByClicks ?? []).slice(0, 10).map((c, i) => {
                  const creatorCtr = c.views > 0 ? ((c.clicks / c.views) * 100).toFixed(1) : "0.0";
                  return (
                    <tr key={c.id} className="hover:bg-pale/30">
                      <td className="p-2 font-bold text-muted-foreground">#{i + 1}</td>
                      <td className="p-2 font-semibold text-foreground">
                        <a
                          href={`/${c.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-sm hover:text-[#4328D9] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                        >
                          @{c.username}
                        </a>
                      </td>
                      <td className="p-2">
                        <Badge variant="secondary" className="text-xs uppercase font-bold">
                          {c.plan}
                        </Badge>
                      </td>
                      <td className="p-2 text-right font-bold tabular-nums text-[#4328D9]">
                        {number(c.clicks)}
                      </td>
                      <td className="p-2 text-right text-muted-foreground">{creatorCtr}%</td>
                    </tr>
                  );
                })}
                {(!data.growthMetrics?.topCreatorsByClicks ||
                  data.growthMetrics.topCreatorsByClicks.length === 0) && (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-muted-foreground">
                      No creator activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Platform Top Clicked Links (M1) */}
      {(data.growthMetrics?.topLinks?.length ?? 0) > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Top Performing Links Platform-Wide
              </h3>
              <p className="text-xs text-muted-foreground">
                Most engaged creator links by recorded click volume
              </p>
            </div>
            <Badge variant="outline">{data.growthMetrics.topLinks.length} Tracked</Badge>
          </div>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {data.growthMetrics.topLinks.map((link, idx) => (
              <div
                key={link.id}
                className="qs-card space-y-1.5 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#4B4763]">
                    #{idx + 1} · @{link.username}
                  </span>
                  <span className="font-extrabold tabular-nums text-[#4328D9]">
                    {number(link.clicks)} clicks
                  </span>
                </div>
                <p className="text-sm font-bold text-[#17142B]">{link.title}</p>
                <p className="truncate font-mono text-[11px] text-[#4B4763]">{link.url}</p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-border bg-pale/50 text-muted-foreground">
                <tr>
                  <th scope="col" className="p-2.5 font-semibold">
                    Rank
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Creator Page
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Link Title
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Destination URL
                  </th>
                  <th scope="col" className="p-2.5 font-semibold text-right">
                    Recorded Clicks
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.growthMetrics.topLinks.map((link, idx) => (
                  <tr key={link.id} className="hover:bg-pale/30">
                    <td className="p-2.5 font-bold text-muted-foreground">#{idx + 1}</td>
                    <td className="p-2.5 font-semibold text-foreground">@{link.username}</td>
                    <td className="p-2.5 text-foreground">{link.title}</td>
                    <td
                      className="p-2.5 font-mono text-xs text-muted-foreground max-w-xs truncate"
                      title={link.url}
                    >
                      {link.url}
                    </td>
                    <td className="p-2.5 text-right font-bold tabular-nums text-[#4328D9]">
                      {number(link.clicks)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plan Distribution */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Plans</h3>
          <Link
            to="/admin/plans"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-[#4328D9] hover:bg-[#EEEAFE] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Manage Plans →
          </Link>
        </div>
        <Breakdown />
      </div>

      {/* Quick Sections Tabs: Activity Feed & Creator Top Highlights */}
      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="h-auto max-w-full justify-start overflow-x-auto bg-[#EEEAFE]/80 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="feed" className="min-h-11 shrink-0 gap-2 whitespace-nowrap">
            <Activity className="h-4 w-4" />
            Recent activity
          </TabsTrigger>
          <TabsTrigger value="top-profiles" className="min-h-11 shrink-0 gap-2 whitespace-nowrap">
            <TrendingUp className="h-4 w-4" />
            Top creators
          </TabsTrigger>
          <TabsTrigger value="subscriptions" className="min-h-11 shrink-0 gap-2 whitespace-nowrap">
            <CreditCard className="h-4 w-4" />
            Active Paying Subscribers
          </TabsTrigger>
        </TabsList>

        {/* Recent activity (A4: Synthesized rich feed with real events & creators) */}
        <TabsContent value="feed" className="mt-4">
          <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
            <div className="divide-y divide-border">
              {data.recentEvents.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        ev.type === "click"
                          ? "bg-[#EEEAFE] text-[#4328D9]"
                          : ev.type === "signup"
                            ? "bg-emerald-50 text-emerald-800"
                            : ev.type === "profile_created"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-[#EEEAFE] text-[#4328D9]"
                      }`}
                    >
                      {ev.type === "click" ? (
                        <MousePointerClick className="h-4 w-4" />
                      ) : ev.type === "signup" ? (
                        <UsersIcon className="h-4 w-4" />
                      ) : ev.type === "profile_created" ? (
                        <Globe className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground break-words">{ev.title}</p>
                      <p className="text-xs text-muted-foreground break-words">{ev.description}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(ev.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    •{" "}
                    {new Date(ev.created_at).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </span>
                </div>
              ))}
              {data.recentEvents.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No recent events recorded.
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="top-profiles" className="mt-4">
          <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
            <div className="divide-y divide-border">
              {data.profiles
                .slice()
                .sort((a, b) => b.views - a.views)
                .slice(0, 5)
                .map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pale text-xs font-bold text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="font-semibold text-foreground truncate"
                          title={`@${p.username}`}
                        >
                          @{p.username}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {p.display_name || "Creator"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
                      <span className="text-muted-foreground">
                        <strong className="text-foreground">{number(p.views)}</strong> views
                      </span>
                      <span className="text-muted-foreground">
                        <strong className="text-foreground">{number(p.clicks)}</strong> clicks
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {p.plan}
                      </Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        asChild
                        className="h-11 w-11"
                        aria-label={`Open @${p.username} live page`}
                      >
                        <a
                          href={`/${p.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open @${p.username} live page`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="subscriptions" className="mt-4">
          <SubscriptionsManager hideKpiCards />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function UsersView({ paidOnly = false }: { paidOnly?: boolean }) {
  const { data } = useSuspenseQuery(adminQuery);
  const { run, busy } = useAction();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [planFilter, setPlanFilter] = useState<"all" | "free" | "pro" | "business">("all");
  const [flagFilter, setFlagFilter] = useState<
    "all" | "standard" | "vip" | "suspicious" | "partner"
  >("all");
  const [usersPage, setUsersPage] = useState(1);
  // Single-user plan changes ask first instead of applying on select.
  const [planChangeDialog, setPlanChangeDialog] = useState<{
    user: any | null;
    plan: "free" | "pro" | "business";
  }>({ user: null, plan: "free" });

  // P2: Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [bulkPlanDialog, setBulkPlanDialog] = useState<{
    open: boolean;
    plan: "free" | "pro" | "business";
  }>({ open: false, plan: "pro" });

  // P2: User Notes & Flag Dialog state
  const [noteDialog, setNoteDialog] = useState<{
    open: boolean;
    user: any | null;
    noteText: string;
    flag: "standard" | "vip" | "suspicious" | "partner";
  }>({ open: false, user: null, noteText: "", flag: "standard" });

  // P2: Role Change Dialog state
  const [roleDialog, setRoleDialog] = useState<{
    open: boolean;
    user: any | null;
    targetRole: "admin" | "moderator" | "user";
  }>({ open: false, user: null, targetRole: "moderator" });

  // P2: Read-only Creator Preview state
  const [previewUser, setPreviewUser] = useState<any | null>(null);

  // User Dossier state (M2)
  const [dossierUser, setDossierUser] = useState<any | null>(null);

  // Suspend Dialog state (A5)
  const [suspendDialog, setSuspendDialog] = useState<{
    open: boolean;
    user: any | null;
    action: "suspend" | "restore";
    reason: string;
  }>({
    open: false,
    user: null,
    action: "suspend",
    reason: "",
  });

  const rows = useMemo(() => {
    return data.users.filter((u: any) => {
      const plan = userPlan(data, u.id);
      if (paidOnly && plan === "free") return false;
      if (statusFilter === "active" && u.suspended) return false;
      if (statusFilter === "suspended" && !u.suspended) return false;
      if (planFilter !== "all" && plan !== planFilter) return false;
      if (flagFilter !== "all" && (u.flag || "standard") !== flagFilter) return false;

      const profileUsernames = data.profiles
        .filter((p) => p.user_id === u.id)
        .map((p) => p.username)
        .join(" ");

      const term = `${u.name} ${u.email} ${profileUsernames}`.toLowerCase();
      return term.includes(search.toLowerCase());
    });
  }, [data, paidOnly, statusFilter, planFilter, flagFilter, search]);

  const usersTotalPages = Math.max(1, Math.ceil(rows.length / ADMIN_PAGE_SIZE));
  const safeUsersPage = Math.min(usersPage, usersTotalPages);
  const pagedRows = rows.slice(
    (safeUsersPage - 1) * ADMIN_PAGE_SIZE,
    safeUsersPage * ADMIN_PAGE_SIZE,
  );

  const toggleSelectAll = () => {
    if (selectedUserIds.size === rows.length) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(rows.map((u) => u.id)));
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportUsers = (usersToExport = rows) => {
    const csvRows: (string | number)[][] = [
      [
        "ID",
        "Name",
        "Email",
        "Role",
        "Plan",
        "Flag",
        "Last Active",
        "Signup Source",
        "Profiles",
        "Total Views",
        "Status",
        "Joined At",
      ],
      ...usersToExport.map((u: any) => {
        const userProfiles = data.profiles.filter((p) => p.user_id === u.id);
        const totalViews = userProfiles.reduce((n, p) => n + p.views, 0);
        return [
          u.id,
          u.name || "—",
          u.email,
          u.role,
          userPlan(data, u.id),
          u.flag || "standard",
          u.lastActive || "—",
          u.signupSource || "—",
          userProfiles.map((p) => p.username).join(", ") || "none",
          totalViews,
          u.suspended ? "Suspended" : "Active",
          u.joined,
        ];
      }),
    ];
    downloadCsv(`qrslice-users-${new Date().toISOString().slice(0, 10)}.csv`, csvRows);
    toast.success(`${usersToExport.length} users exported to CSV`);
  };

  const confirmSuspendAction = async () => {
    if (!suspendDialog.user) return;
    const isSuspending = suspendDialog.action === "suspend";
    await run({
      action: "suspend",
      userId: suspendDialog.user.id,
      suspended: isSuspending,
      reason: suspendDialog.reason.trim() || undefined,
    });
    setSuspendDialog({ open: false, user: null, action: "suspend", reason: "" });
  };

  const confirmBulkPlanAction = async () => {
    if (selectedUserIds.size === 0) return;
    await run({
      action: "bulk_plan",
      userIds: Array.from(selectedUserIds),
      plan: bulkPlanDialog.plan,
    });
    setSelectedUserIds(new Set());
    setBulkPlanDialog({ open: false, plan: "pro" });
  };

  const confirmRoleChange = async () => {
    if (!roleDialog.user) return;
    await run({
      action: "role_change",
      userId: roleDialog.user.id,
      role: roleDialog.targetRole,
    });
    setRoleDialog({ open: false, user: null, targetRole: "moderator" });
  };

  const handleSaveNoteAndFlag = async () => {
    if (!noteDialog.user) return;
    await run({
      action: "user_note",
      userId: noteDialog.user.id,
      note: noteDialog.noteText.trim() || "",
      flag: noteDialog.flag,
    });
    setNoteDialog({ open: false, user: null, noteText: "", flag: "standard" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {paidOnly ? "Pro / Business Creators" : "User Management"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Inspect accounts, manage subscription plans, review creator dossiers, and audit
            statuses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExportUsers(rows)}
            className="min-h-11 gap-2 self-start sm:self-auto"
          >
            <Download className="h-4 w-4" />
            Export Users CSV ({rows.length})
          </Button>
        </div>
      </div>

      {/* P2: Sticky / Highlighted Bulk Actions Bar */}
      {selectedUserIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/80 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Badge className="bg-[#5738F5] px-2.5 py-1 font-bold tabular-nums text-white">
              {selectedUserIds.size} Selected
            </Badge>
            <span className="text-xs font-medium text-violet-900">
              Bulk actions apply to all checked accounts.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="min-h-11 text-xs bg-white text-foreground hover:bg-violet-100"
              onClick={() => {
                const selectedList = rows.filter((u) => selectedUserIds.has(u.id));
                handleExportUsers(selectedList);
              }}
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Export Selected ({selectedUserIds.size})
            </Button>
            <Button
              size="sm"
              className="min-h-11 text-xs bg-[#5738F5] text-white hover:bg-[#4328D9]"
              onClick={() => setBulkPlanDialog({ open: true, plan: "pro" })}
            >
              <CreditCard className="h-3.5 w-3.5 mr-1" />
              Change Plan for Selected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-11 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSelectedUserIds(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div className="relative md:col-span-2 xl:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search users"
            placeholder="Search name, email, or handle..."
            className="h-11 pl-9 text-sm"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setUsersPage(1);
            }}
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(val: "all" | "active" | "suspended") => {
            setStatusFilter(val);
            setUsersPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter users by status" className="h-11 w-full text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active Only</SelectItem>
            <SelectItem value="suspended">Suspended Only</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={planFilter}
          onValueChange={(val: "all" | "free" | "pro" | "business") => {
            setPlanFilter(val);
            setUsersPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter users by plan" className="h-11 w-full text-sm">
            <SelectValue placeholder="Plan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Plans</SelectItem>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="business">Business</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={flagFilter}
          onValueChange={(val: any) => {
            setFlagFilter(val);
            setUsersPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter users by flag" className="h-11 w-full text-sm">
            <SelectValue placeholder="Flags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Flags</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="vip">VIP</SelectItem>
            <SelectItem value="partner">Partner</SelectItem>
            <SelectItem value="suspicious">Suspicious</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users Table */}
      {!rows.length ? (
        <div className="rounded-2xl border border-dashed border-border py-12 text-center">
          <p className="font-medium text-muted-foreground">
            {data.users.length === 0
              ? "No registered users in system yet."
              : paidOnly
                ? "No Pro or Business users yet."
                : "No matching accounts found for your query."}
          </p>
          {data.users.length > 0 &&
            (search || statusFilter !== "all" || planFilter !== "all" || flagFilter !== "all") && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-4 min-h-11 rounded-xl border-violet-200 text-[#4328D9] hover:bg-[#EEEAFE]"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPlanFilter("all");
                  setFlagFilter("all");
                  setUsersPage(1);
                }}
              >
                Clear search and filters
              </Button>
            )}
        </div>
      ) : (
        <>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-3 md:hidden">
            {pagedRows.map((u: any) => {
              const profiles = data.profiles.filter((p) => p.user_id === u.id);
              const primary = profiles[0];
              const totalViews = profiles.reduce((n, p) => n + p.views, 0);
              const plan = userPlan(data, u.id);
              const isSelected = selectedUserIds.has(u.id);
              return (
                <article
                  key={u.id}
                  className={`qs-card space-y-2.5 rounded-2xl border-2 p-4 shadow-[3px_3px_0_#E4DEFF] ${
                    isSelected ? "border-[#5738F5] bg-[#F4F1FF]" : "border-[#DDD3FF] bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        className="mt-1 h-5 w-5 shrink-0 accent-[#5738F5]"
                        checked={isSelected}
                        onChange={() => toggleSelectUser(u.id)}
                        aria-label={`Select ${u.email}`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#17142B]">
                          {primary ? `@${primary.username}` : u.name || "Creator"}
                        </p>
                        <p className="truncate text-xs text-[#4B4763]">{u.email}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[11px] font-bold uppercase">
                      {plan}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4763]">
                    <span>{profiles.length} page(s)</span>
                    <span className="font-bold tabular-nums">{number(totalViews)} views</span>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-pale text-muted-foreground">
                <tr>
                  <th scope="col" className="p-4 w-10">
                    <input
                      type="checkbox"
                      className="h-5 w-5 cursor-pointer rounded border-border accent-[#5738F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
                      checked={rows.length > 0 && selectedUserIds.size === rows.length}
                      onChange={toggleSelectAll}
                      aria-label="Select all creators"
                    />
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Creator / Account
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Pages
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Plan
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Activity & Source
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Traffic
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="p-4 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedRows.map((u: any) => {
                  const profiles = data.profiles.filter((p) => p.user_id === u.id);
                  const primary = profiles[0];
                  const totalViews = profiles.reduce((n, p) => n + p.views, 0);
                  const plan = userPlan(data, u.id);
                  const isSelected = selectedUserIds.has(u.id);

                  return (
                    <tr
                      key={u.id}
                      className={`transition-colors hover:bg-pale/50 ${isSelected ? "bg-violet-50/50" : ""}`}
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          className="h-5 w-5 cursor-pointer rounded border-border accent-[#5738F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5] focus-visible:ring-offset-2"
                          checked={isSelected}
                          onChange={() => toggleSelectUser(u.id)}
                          aria-label={`Select ${u.email}`}
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDossierUser(u)}
                              className="rounded-sm text-left font-semibold text-foreground hover:text-[#4328D9] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
                              title="Click to view full dossier"
                            >
                              {u.name || primary?.display_name || "Creator"}
                            </button>
                            {u.flag === "vip" && (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-xs">
                                VIP
                              </Badge>
                            )}
                            {u.flag === "partner" && (
                              <Badge className="bg-sky-100 text-sky-800 border-sky-300 text-xs">
                                Partner
                              </Badge>
                            )}
                            {u.flag === "suspicious" && (
                              <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-xs">
                                Suspicious
                              </Badge>
                            )}
                            {u.role === "admin" && (
                              <Badge
                                variant="outline"
                                className="border-violet-300 bg-violet-50 text-xs text-violet-700 font-bold"
                              >
                                Staff Admin
                              </Badge>
                            )}
                            {u.role === "moderator" && (
                              <Badge
                                variant="outline"
                                className="border-amber-300 bg-amber-50 text-xs text-amber-800 font-bold"
                              >
                                Moderator
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        {profiles.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {profiles.map((p) => (
                              <Badge key={p.id} variant="secondary" className="text-xs">
                                @{p.username}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="p-4">
                        <Select
                          value={plan}
                          disabled={busy || !primary}
                          onValueChange={(val) => {
                            if (
                              (val === "free" || val === "pro" || val === "business") &&
                              val !== plan
                            ) {
                              setPlanChangeDialog({ user: u, plan: val });
                            }
                          }}
                        >
                          <SelectTrigger
                            aria-label={`Change plan for ${u.email}`}
                            className="h-11 w-28 text-xs font-semibold"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="free">Free</SelectItem>
                            <SelectItem value="pro">Pro</SelectItem>
                            <SelectItem value="business">Business</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-4 text-xs">
                        <div className="space-y-0.5">
                          <div className="text-muted-foreground">
                            Active:{" "}
                            <span className="font-medium text-foreground">
                              {u.lastActive
                                ? new Date(u.lastActive).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "—"}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            Source:{" "}
                            <span className="capitalize font-semibold text-foreground">
                              {u.signupSource || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1 font-semibold text-foreground text-xs">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          {number(totalViews)}
                        </div>
                      </td>
                      <td className="p-4">
                        {u.suspended ? (
                          <Badge variant="destructive" className="gap-1 text-xs">
                            <XCircle className="h-3 w-3" /> Suspended
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="gap-1 border-emerald-300 text-xs text-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </Badge>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-11 px-2 text-xs font-semibold"
                            onClick={() => setDossierUser(u)}
                            title="View user dossier"
                          >
                            Dossier
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-11 px-2 text-xs"
                            onClick={() =>
                              setNoteDialog({
                                open: true,
                                user: u,
                                noteText: "",
                                flag: u.flag || "standard",
                              })
                            }
                            title="Internal notes and flagging"
                          >
                            <Tag className="h-3.5 w-3.5 mr-1" />
                            Notes
                          </Button>
                          {primary && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="min-h-11 px-2 text-xs"
                              onClick={() => setPreviewUser(u)}
                              title="Read-only creator preview"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              Preview
                            </Button>
                          )}
                          {/* Role Change */}
                          {u.role !== "admin" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="min-h-11 px-2 text-xs text-violet-700 hover:text-violet-800"
                              onClick={() =>
                                setRoleDialog({
                                  open: true,
                                  user: u,
                                  targetRole: u.role === "moderator" ? "admin" : "moderator",
                                })
                              }
                              title="Change account role"
                            >
                              <UserPlus className="h-3.5 w-3.5 mr-1" />
                              Role
                            </Button>
                          ) : u.id !== data.account.id ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="min-h-11 px-2 text-xs text-rose-700 hover:text-rose-800"
                              onClick={() =>
                                setRoleDialog({
                                  open: true,
                                  user: u,
                                  targetRole: "user",
                                })
                              }
                              title="Demote Staff Administrator"
                            >
                              <UserMinus className="h-3.5 w-3.5 mr-1" />
                              Demote
                            </Button>
                          ) : null}

                          {/* Suspension control with Dialog confirmation (A5) */}
                          {u.role !== "admin" ? (
                            <Button
                              size="sm"
                              variant={u.suspended ? "default" : "outline"}
                              className="min-h-11 px-2 text-xs font-semibold"
                              disabled={busy}
                              onClick={() =>
                                setSuspendDialog({
                                  open: true,
                                  user: u,
                                  action: u.suspended ? "restore" : "suspend",
                                  reason: "",
                                })
                              }
                            >
                              {u.suspended ? "Restore" : "Suspend"}
                            </Button>
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              Protected
                            </Badge>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {rows.length > 0 && (
        <PaginationControls
          page={safeUsersPage}
          total={rows.length}
          label="users"
          onPageChange={setUsersPage}
        />
      )}

      {/* Single-user plan change confirmation */}
      <Dialog
        open={!!planChangeDialog.user}
        onOpenChange={(open) => !open && setPlanChangeDialog({ user: null, plan: "free" })}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 pr-8 text-lg font-bold">
              <CreditCard className="h-5 w-5 shrink-0 text-[#5738F5]" />
              Change plan for this creator?
            </DialogTitle>
            <DialogDescription className="text-sm">
              Set <strong className="text-foreground">{planChangeDialog.user?.email}</strong> to the{" "}
              <strong className="capitalize text-foreground">{planChangeDialog.plan}</strong> plan (
              {planChangeDialog.plan === "business"
                ? "₹299/mo or ₹2,870/yr"
                : planChangeDialog.plan === "pro"
                  ? "₹149/mo or ₹1,430/yr"
                  : "₹0"}
              ). Their profile limits update immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={busy}
              onClick={() => setPlanChangeDialog({ user: null, plan: "free" })}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="min-h-11 bg-[#5738F5] text-white hover:bg-[#4328D9]"
              disabled={busy || !planChangeDialog.user}
              onClick={async () => {
                if (!planChangeDialog.user) return;
                await run({
                  action: "plan",
                  userId: planChangeDialog.user.id,
                  plan: planChangeDialog.plan,
                });
                setPlanChangeDialog({ user: null, plan: "free" });
              }}
            >
              Confirm Plan Change
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* P2: Bulk Plan Change Confirmation Dialog */}
      <Dialog
        open={bulkPlanDialog.open}
        onOpenChange={(open) => !open && setBulkPlanDialog((b) => ({ ...b, open: false }))}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#5738F5]" />
              Bulk Change Plan ({selectedUserIds.size} Users)
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Modify the subscription entitlement tier for all selected accounts simultaneously.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <div>
              <label htmlFor="bulk-plan-select" className="font-semibold block mb-1">
                Target Plan Tier:
              </label>
              <Select
                value={bulkPlanDialog.plan}
                onValueChange={(val: any) => setBulkPlanDialog((b) => ({ ...b, plan: val }))}
              >
                <SelectTrigger id="bulk-plan-select" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free (₹0/mo, 1 page)</SelectItem>
                  <SelectItem value="pro">
                    Pro (₹149/mo, 1 page + custom themes & analytics)
                  </SelectItem>
                  <SelectItem value="business">
                    Business (₹299/mo, 3 pages + custom domain)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs">
              This will update all public profile limits for {selectedUserIds.size} creators and log
              individual audit entries.
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBulkPlanDialog((b) => ({ ...b, open: false }))}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-[#5738F5] text-white hover:bg-[#4328D9]"
                onClick={confirmBulkPlanAction}
                disabled={busy}
              >
                Confirm Bulk Plan Change
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* P2: Internal Notes & Flag Dialog */}
      <Dialog
        open={noteDialog.open}
        onOpenChange={(open) => !open && setNoteDialog((n) => ({ ...n, open: false }))}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-lg rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Tag className="h-5 w-5 text-[#5738F5]" />
              Creator Notes & Account Flagging
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Internal staff tags and operational notes for {noteDialog.user?.email}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <div>
              <label htmlFor="user-flag-select" className="font-semibold block mb-1">
                Account Classification Flag:
              </label>
              <Select
                value={noteDialog.flag}
                onValueChange={(val: any) => setNoteDialog((n) => ({ ...n, flag: val }))}
              >
                <SelectTrigger id="user-flag-select" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard Creator</SelectItem>
                  <SelectItem value="vip">VIP / High Profile</SelectItem>
                  <SelectItem value="partner">Official Partner</SelectItem>
                  <SelectItem value="suspicious">Suspicious / High Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Note History */}
            <div>
              <span className="font-semibold block mb-1">Internal Note History:</span>
              <div className="max-h-36 overflow-y-auto space-y-2 rounded-xl border border-border bg-pale/30 p-3">
                {(noteDialog.user?.internalNotes ?? []).length > 0 ? (
                  (noteDialog.user.internalNotes as any[]).map((nt, idx) => (
                    <div
                      key={idx}
                      className="border-b border-border/50 pb-1.5 last:border-0 last:pb-0"
                    >
                      <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {nt.author || "Staff Admin"}
                        </span>
                        <span>{new Date(nt.createdAt).toLocaleString("en-IN")}</span>
                      </div>
                      <p className="text-xs text-foreground mt-0.5">{nt.note}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-2">
                    No internal staff notes recorded yet.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="user-internal-note-input" className="font-semibold block mb-1">
                Add New Internal Staff Note:
              </label>
              <Input
                id="user-internal-note-input"
                placeholder="e.g., Verified creator identity via Instagram DM..."
                value={noteDialog.noteText}
                onChange={(e) => setNoteDialog((prev) => ({ ...prev, noteText: e.target.value }))}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNoteDialog((n) => ({ ...n, open: false }))}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-[#5738F5] text-white hover:bg-[#4328D9]"
                onClick={handleSaveNoteAndFlag}
                disabled={busy}
              >
                Save Notes & Flag
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* P2: Role Change Confirmation Dialog */}
      <Dialog
        open={roleDialog.open}
        onOpenChange={(open) => !open && setRoleDialog((r) => ({ ...r, open: false }))}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-700" />
              Confirm Role Adjustment
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Adjusting administrative privileges for {roleDialog.user?.email}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <p className="text-muted-foreground">
              Assign access role for{" "}
              <strong className="text-foreground">{roleDialog.user?.email}</strong>:
            </p>
            <div>
              <label htmlFor="role-change-select" className="font-semibold block mb-1">
                Target Role:
              </label>
              <Select
                value={roleDialog.targetRole}
                onValueChange={(val: "admin" | "moderator" | "user") =>
                  setRoleDialog((r) => ({ ...r, targetRole: val }))
                }
              >
                <SelectTrigger id="role-change-select" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Regular Creator (User)</SelectItem>
                  <SelectItem value="moderator">Trust &amp; Safety Moderator</SelectItem>
                  <SelectItem value="admin">Staff Administrator</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-xl border border-border bg-pale/40 p-3 text-xs text-muted-foreground">
              {roleDialog.targetRole === "admin"
                ? "Staff Administrators have full read and write access to all platform telemetry, user dossiers, moderation takedowns, and system diagnostics."
                : roleDialog.targetRole === "moderator"
                  ? "Trust & Safety Moderators can review reports, deactivate abusive pages, and add moderation notes, without billing or role permissions."
                  : "Standard Creators have access only to their own dashboard and creator pages."}
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRoleDialog((r) => ({ ...r, open: false }))}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className={
                  roleDialog.targetRole === "admin"
                    ? "bg-[#5738F5] text-white"
                    : "bg-rose-700 text-white"
                }
                onClick={confirmRoleChange}
                disabled={busy}
              >
                Confirm Role Change
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* P2: Read-Only "Preview as Creator" Modal */}
      <Dialog open={!!previewUser} onOpenChange={(open) => !open && setPreviewUser(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-xl rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#5738F5]" />
              Creator Live Page Preview (Read-Only)
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Internal snapshot of creator content without executing visitor tracking or analytics
              counters.
            </DialogDescription>
          </DialogHeader>
          {previewUser &&
            (() => {
              const profiles = data.profiles.filter((p) => p.user_id === previewUser.id);
              const primary = profiles[0];
              return (
                <div className="mt-2 space-y-4 text-sm">
                  {primary ? (
                    <div className="rounded-2xl border border-border bg-pale/30 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-12 w-12 shrink-0 rounded-full bg-violet-100 flex items-center justify-center font-bold text-violet-700 text-lg">
                            {(primary.display_name || primary.username).charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h4
                              className="font-bold text-base text-foreground truncate"
                              title={primary.display_name || `@${primary.username}`}
                            >
                              {primary.display_name || `@${primary.username}`}
                            </h4>
                            <p className="text-xs text-muted-foreground font-mono truncate">
                              @{primary.username}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="uppercase font-bold text-xs">
                          {primary.plan}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl border border-border p-2 bg-card">
                          <span className="text-[11px] text-muted-foreground">
                            Configured Links
                          </span>
                          <p className="font-bold text-sm text-foreground">{primary.links || 0}</p>
                        </div>
                        <div className="rounded-xl border border-border p-2 bg-card">
                          <span className="text-[11px] text-muted-foreground">Total Views</span>
                          <p className="font-bold text-sm text-foreground">
                            {number(primary.views)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border p-2 bg-card">
                          <span className="text-[11px] text-muted-foreground">Total Clicks</span>
                          <p className="font-bold text-sm text-sky-700">{number(primary.clicks)}</p>
                        </div>
                      </div>

                      <div className="pt-2">
                        <p className="font-semibold text-foreground mb-1.5">Public Page URL:</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-2.5">
                          <span className="font-mono text-xs text-violet-700 min-w-0 break-all">
                            qrslice.com/{primary.username}
                          </span>
                          <Button size="sm" variant="ghost" className="h-11 text-sm" asChild>
                            <a
                              href={`/${primary.username}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-3.5 w-3.5 mr-1" />
                              Visit Live Page
                            </a>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-6">
                      This creator has not created any public profile pages yet.
                    </p>
                  )}
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={() => setPreviewUser(null)}>
                      Close Preview
                    </Button>
                  </div>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      {/* User Dossier Modal (M2: detailed telemetry without incrementing visitor page views) */}
      <Dialog open={!!dossierUser} onOpenChange={(open) => !open && setDossierUser(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-2xl rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#5738F5]" />
              Creator Account Dossier
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Internal account diagnostic record and profile footprint.
            </DialogDescription>
          </DialogHeader>

          {dossierUser &&
            (() => {
              const userProfiles = data.profiles.filter((p) => p.user_id === dossierUser.id);
              const userTotalViews = userProfiles.reduce((acc, p) => acc + p.views, 0);
              const userTotalClicks = userProfiles.reduce((acc, p) => acc + p.clicks, 0);
              const userLeads = data.leads.filter((ld) =>
                userProfiles.some((p) => p.id === ld.profile_id),
              );

              return (
                <div className="mt-2 space-y-4 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-pale/60 p-4 border border-border">
                    <div className="min-w-0">
                      <span className="text-muted-foreground">Full Name:</span>
                      <p className="font-bold text-foreground text-sm break-words">
                        {dossierUser.name || "—"}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <span className="text-muted-foreground">Account Email:</span>
                      <p className="font-semibold text-foreground text-sm break-all">
                        {dossierUser.email}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">User ID:</span>
                      <p
                        className="font-mono text-xs text-muted-foreground truncate"
                        title={dossierUser.id}
                      >
                        {dossierUser.id}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Account Created:</span>
                      <p className="font-semibold text-foreground">
                        {new Date(dossierUser.joined).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Account Role:</span>
                      <p className="font-bold capitalize text-violet-700">{dossierUser.role}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Account State:</span>
                      <p className="font-bold">
                        {dossierUser.suspended ? (
                          <span className="text-rose-700">Suspended</span>
                        ) : (
                          <span className="text-emerald-700">Active</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-foreground mb-2">
                      Connected Bio Pages ({userProfiles.length})
                    </h4>
                    <div className="space-y-2">
                      {userProfiles.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 bg-card"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-foreground">@{p.username}</span>
                              <Badge variant="outline" className="text-xs uppercase font-bold">
                                {p.plan}
                              </Badge>
                              <Badge
                                variant={p.active ? "secondary" : "destructive"}
                                className="text-xs"
                              >
                                {p.active ? "Public" : "Deactivated"}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Title: "{p.display_name || "Untitled"}" • {p.links || 0} links
                              configured
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">
                              <strong className="text-foreground">{number(p.views)}</strong> views
                            </span>
                            <span className="text-muted-foreground">
                              <strong className="text-foreground">{number(p.clicks)}</strong> clicks
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-11 w-11"
                              aria-label={`Open @${p.username} live page`}
                              asChild
                            >
                              <a
                                href={`/${p.username}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open @${p.username} live page`}
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          </div>
                        </div>
                      ))}
                      {userProfiles.length === 0 && (
                        <p className="text-muted-foreground py-2">No profiles created yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[480px]:grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                    <div className="rounded-xl border border-border p-2">
                      <span className="text-muted-foreground">Lifetime Views</span>
                      <p className="font-bold text-foreground text-base mt-1">
                        {number(userTotalViews)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border p-2">
                      <span className="text-muted-foreground">Lifetime Clicks</span>
                      <p className="font-bold text-sky-700 text-base mt-1">
                        {number(userTotalClicks)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border p-2">
                      <span className="text-muted-foreground">Leads Collected</span>
                      <p className="font-bold text-foreground text-base mt-1">{userLeads.length}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground text-center italic pt-1">
                    Note: Dossier inspection references cached administrative data and does not
                    record visitor page events.
                  </p>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      {/* Suspend User Confirmation Dialog (A5) */}
      <Dialog
        open={suspendDialog.open}
        onOpenChange={(open) => !open && setSuspendDialog((s) => ({ ...s, open: false }))}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              {suspendDialog.action === "suspend" ? (
                <>
                  <Ban className="h-5 w-5 text-rose-700" />
                  Confirm Account Suspension
                </>
              ) : (
                <>
                  <UserCheck className="h-5 w-5 text-emerald-700" />
                  Confirm Account Reinstatement
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {suspendDialog.action === "suspend"
                ? `Suspending ${suspendDialog.user?.email} will revoke their active sessions and unpublish all connected profile links.`
                : `Reinstating ${suspendDialog.user?.email} will restore login access and profile visibility.`}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-4 text-sm">
            <div>
              <label htmlFor="suspend-reason" className="font-semibold text-foreground block mb-1">
                Reason for action (logged in audit history):
              </label>
              <Input
                id="suspend-reason"
                placeholder={
                  suspendDialog.action === "suspend"
                    ? "e.g., Abuse of terms, spam, illegal content..."
                    : "e.g., Grievance resolved, verified creator identity..."
                }
                value={suspendDialog.reason}
                onChange={(e) => setSuspendDialog((prev) => ({ ...prev, reason: e.target.value }))}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSuspendDialog((s) => ({ ...s, open: false }))}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant={suspendDialog.action === "suspend" ? "destructive" : "default"}
                onClick={confirmSuspendAction}
                disabled={busy}
              >
                {suspendDialog.action === "suspend"
                  ? "Confirm Suspension"
                  : "Confirm Reinstatement"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ProfilesView() {
  const { data } = useSuspenseQuery(adminQuery);
  const { run, busy } = useAction();
  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState<string>("all");
  const [profilesPage, setProfilesPage] = useState(1);

  // Deactivate Profile Dialog (A5)
  const [deactivateDialog, setDeactivateDialog] = useState<{
    open: boolean;
    profile: any | null;
    action: "deactivate" | "reactivate";
    reason: string;
  }>({
    open: false,
    profile: null,
    action: "deactivate",
    reason: "",
  });

  const filteredProfiles = useMemo(() => {
    return data.profiles.filter((p) => {
      if (filterPlan !== "all" && p.plan !== filterPlan) return false;
      const owner = data.users.find((u) => u.id === p.user_id);
      const str = `${p.username} ${p.display_name} ${owner?.name} ${owner?.email}`.toLowerCase();
      return str.includes(search.toLowerCase());
    });
  }, [data, filterPlan, search]);

  const profilesTotalPages = Math.max(1, Math.ceil(filteredProfiles.length / ADMIN_PAGE_SIZE));
  const safeProfilesPage = Math.min(profilesPage, profilesTotalPages);
  const pagedProfiles = filteredProfiles.slice(
    (safeProfilesPage - 1) * ADMIN_PAGE_SIZE,
    safeProfilesPage * ADMIN_PAGE_SIZE,
  );

  const handleExportProfiles = () => {
    const csvRows: (string | number)[][] = [
      [
        "Profile ID",
        "Username",
        "Display Name",
        "Owner Email",
        "Plan",
        "Active",
        "Views",
        "Clicks",
        "Links",
      ],
      ...filteredProfiles.map((p) => {
        const owner = data.users.find((u) => u.id === p.user_id);
        return [
          p.id,
          p.username,
          p.display_name,
          owner?.email || "—",
          p.plan,
          p.active ? "Yes" : "No",
          p.views,
          p.clicks,
          p.links,
        ];
      }),
    ];
    downloadCsv(`qrslice-profiles-${new Date().toISOString().slice(0, 10)}.csv`, csvRows);
    toast.success("Profiles exported to CSV");
  };

  const confirmProfileStatus = async () => {
    if (!deactivateDialog.profile) return;
    const makeActive = deactivateDialog.action === "reactivate";
    await run({
      action: "profile",
      profileId: deactivateDialog.profile.id,
      active: makeActive,
      reason: deactivateDialog.reason.trim() || undefined,
    });
    setDeactivateDialog({ open: false, profile: null, action: "deactivate", reason: "" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Profiles</h2>
          <p className="text-sm text-muted-foreground">
            Manage creator landing pages, toggle public visibility, and analyze individual page
            performance.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportProfiles}
          className="min-h-11 gap-2 self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export Profiles CSV ({filteredProfiles.length})
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search profiles"
            placeholder="Search handle, display title, or owner email..."
            className="h-11 pl-9 text-sm"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setProfilesPage(1);
            }}
          />
        </div>
        <Select
          value={filterPlan}
          onValueChange={(val) => {
            setFilterPlan(val);
            setProfilesPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter profiles by plan" className="h-11 w-full text-sm">
            <SelectValue placeholder="Filter by Plan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Plans</SelectItem>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="business">Business</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!filteredProfiles.length ? (
        <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center sm:py-12">
          <p className="text-muted-foreground">
            {data.profiles.length === 0
              ? "No creator profiles yet."
              : "No creator profiles match your query."}
          </p>
          {data.profiles.length > 0 && (search || filterPlan !== "all") && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-4 min-h-11 rounded-xl border-violet-200 text-[#4328D9] hover:bg-[#EEEAFE]"
              onClick={() => {
                setSearch("");
                setFilterPlan("all");
                setProfilesPage(1);
              }}
            >
              Clear search and filters
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-3 md:hidden">
            {pagedProfiles.map((p) => {
              const owner = data.users.find((u) => u.id === p.user_id);
              return (
                <article
                  key={p.id}
                  className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#17142B]">
                        @{p.username}
                      </p>
                      <p className="truncate text-xs text-[#4B4763]">
                        {p.display_name || "Untitled Page"}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[11px] font-bold capitalize">
                      {p.plan}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4763]">
                    <span className="truncate">{owner?.email || "—"}</span>
                    <span className="shrink-0 font-bold tabular-nums">
                      {number(p.views)} views · {number(p.clicks)} clicks
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-pale text-muted-foreground">
                <tr>
                  {[
                    "Handle & Display Name",
                    "Account Owner",
                    "Plan",
                    "Engagement Stats",
                    "Status",
                    "Actions",
                  ].map((t) => (
                    <th scope="col" key={t} className="p-4 font-semibold">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedProfiles.map((p) => {
                  const owner = data.users.find((u) => u.id === p.user_id);
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-pale/50">
                      <td className="p-4">
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-foreground">
                            <span>@{p.username}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {p.display_name || "Untitled Page"}
                          </p>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-medium text-foreground">{owner?.name || "Creator"}</p>
                        <p className="text-xs text-muted-foreground">{owner?.email || "—"}</p>
                      </td>
                      <td className="p-4">
                        <Badge variant="outline" className="capitalize font-semibold">
                          {p.plan}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3 text-xs">
                          <span className="flex items-center gap-1" title="Total Views">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <strong className="tabular-nums">{number(p.views)}</strong>
                          </span>
                          <span className="flex items-center gap-1" title="Link Clicks">
                            <MousePointerClick className="h-3.5 w-3.5 text-muted-foreground" />
                            <strong className="tabular-nums">{number(p.clicks)}</strong>
                          </span>
                          <span
                            className="flex items-center gap-1 text-muted-foreground"
                            title="Total Blocks"
                          >
                            <Layers className="h-3.5 w-3.5" />
                            {number(p.links)}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={p.active ? "outline" : "secondary"}
                          className={
                            p.active
                              ? "border-emerald-300 text-emerald-700"
                              : "text-muted-foreground"
                          }
                        >
                          {p.active ? "Public" : "Deactivated"}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-11 w-11"
                            aria-label={`Open live @${p.username}`}
                            asChild
                          >
                            <a
                              href={`/${p.username}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open live @${p.username}`}
                              title={`Open live @${p.username}`}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                          <VerificationTierButton
                            profileId={p.id}
                            username={p.username}
                            currentTier={
                              (p as { verification_tier?: string; verified_badge?: string })
                                .verification_tier ??
                              (p as { verified_badge?: string }).verified_badge ??
                              "none"
                            }
                          />
                          {/* Deactivate confirmation dialog (A5) */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-11 text-xs font-semibold"
                            disabled={busy}
                            onClick={() =>
                              setDeactivateDialog({
                                open: true,
                                profile: p,
                                action: p.active ? "deactivate" : "reactivate",
                                reason: "",
                              })
                            }
                          >
                            {p.active ? "Deactivate" : "Reactivate"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {filteredProfiles.length > 0 && (
        <PaginationControls
          page={safeProfilesPage}
          total={filteredProfiles.length}
          label="profiles"
          onPageChange={setProfilesPage}
        />
      )}

      {/* Deactivate / Reactivate Profile Dialog (A5) */}
      <Dialog
        open={deactivateDialog.open}
        onOpenChange={(open) => !open && setDeactivateDialog((s) => ({ ...s, open: false }))}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">
              {deactivateDialog.action === "deactivate"
                ? `Deactivate profile @${deactivateDialog.profile?.username}?`
                : `Reactivate profile @${deactivateDialog.profile?.username}?`}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {deactivateDialog.action === "deactivate"
                ? `Deactivating this profile will unpublish qrslice.com/${deactivateDialog.profile?.username} immediately. Visitors will see a 404 page until reactivated.`
                : `Reactivating this profile will restore public access to qrslice.com/${deactivateDialog.profile?.username}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-4 text-sm">
            <div>
              <label htmlFor="profile-reason" className="font-semibold text-foreground block mb-1">
                Reason for state change (recorded in audit log):
              </label>
              <Input
                id="profile-reason"
                placeholder="e.g., Creator requested temporary offline status, policy check..."
                value={deactivateDialog.reason}
                onChange={(e) =>
                  setDeactivateDialog((prev) => ({ ...prev, reason: e.target.value }))
                }
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeactivateDialog((s) => ({ ...s, open: false }))}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant={deactivateDialog.action === "deactivate" ? "destructive" : "default"}
                onClick={confirmProfileStatus}
                disabled={busy}
              >
                {deactivateDialog.action === "deactivate"
                  ? "Deactivate Profile"
                  : "Reactivate Profile"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SubscriptionsManager({ hideKpiCards }: { hideKpiCards?: boolean } = {}) {
  const { data } = useSuspenseQuery(adminQuery);
  const { run, busy } = useAction();
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedSub, setSelectedSub] = useState<any | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [subsPage, setSubsPage] = useState(1);
  // Status changes (including cancellation) ask first.
  const [subStatusDialog, setSubStatusDialog] = useState<{
    sub: any | null;
    status: string;
  }>({ sub: null, status: "active" });

  // Real subscriptions from DB (no fake enterprise_direct synthesis)
  const allSubscriptions = useMemo(() => {
    return data.subscriptions ?? [];
  }, [data.subscriptions]);

  // Unknown movement is a dash, never a fabricated zero with a story.
  const mrrMovement = data.mrrMovement ?? null;
  const movementCurrency = (value: number | undefined) =>
    typeof value === "number" ? currency(value) : "—";

  // Filter subscriptions
  const filtered = useMemo(() => {
    return allSubscriptions.filter((sub) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        sub.user_email?.toLowerCase().includes(q) ||
        sub.username?.toLowerCase().includes(q) ||
        sub.gateway_subscription_id?.toLowerCase().includes(q) ||
        sub.id?.toLowerCase().includes(q);

      const matchPlan = planFilter === "all" || sub.plan === planFilter;
      const matchStatus = statusFilter === "all" || sub.status === statusFilter;

      return matchSearch && matchPlan && matchStatus;
    });
  }, [allSubscriptions, search, planFilter, statusFilter]);

  const activeSubscribersCount = allSubscriptions.filter((s) => s.status === "active").length;
  const safeSubsPage = Math.min(
    subsPage,
    Math.max(1, Math.ceil(filtered.length / ADMIN_PAGE_SIZE)),
  );
  const pagedSubs = filtered.slice(
    (safeSubsPage - 1) * ADMIN_PAGE_SIZE,
    safeSubsPage * ADMIN_PAGE_SIZE,
  );

  const exportSubscriptionsCsv = () => {
    const rows = [
      [
        "Subscription ID",
        "User Email",
        "Profile Username",
        "Plan",
        "Billing Cycle",
        "Amount INR",
        "Gateway",
        "Gateway Subscription ID",
        "Gateway Customer ID",
        "Status",
        "Period Start",
        "Period End",
        "Created At",
      ],
      ...filtered.map((s) => [
        s.id,
        s.user_email || "",
        s.username || "",
        s.plan,
        s.billing_cycle,
        s.amount_inr,
        s.gateway,
        s.gateway_subscription_id || "",
        s.gateway_customer_id || "",
        s.status,
        s.current_period_start || "",
        s.current_period_end || "",
        s.created_at || "",
      ]),
    ];
    downloadCsv(`qrslice-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast.success("Subscriptions exported to CSV");
  };

  return (
    <div className="space-y-6">
      {/* Revenue & Subscriber Analytics Cards */}
      {!hideKpiCards && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-semibold uppercase tracking-wider">Active MRR</span>
                <CreditCard className="h-4 w-4 text-emerald-700" />
              </div>
              <p className="mt-3 text-3xl font-bold text-emerald-700">
                {statCurrency(data.stats, "mrr")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Monthly Recurring Revenue</p>
            </div>

            <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Annualized ARR
                </span>
                <TrendingUp className="h-4 w-4 text-[#5738F5]" />
              </div>
              <p className="mt-3 text-3xl font-bold text-violet-ink">
                {statCurrency(data.stats, "arr")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Annual Recurring Revenue run-rate
              </p>
            </div>

            <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Paying Subscribers
                </span>
                <UsersIcon className="h-4 w-4 text-[#5738F5]" />
              </div>
              <p className="mt-3 text-3xl font-bold text-foreground">
                {number(activeSubscribersCount)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Active recurring subscriptions</p>
            </div>
          </div>

          {/* P4: MRR Movement Analysis Card */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 rounded-2xl border border-border bg-card p-5">
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                New MRR
              </span>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {movementCurrency(mrrMovement?.newMrr)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {!mrrMovement
                  ? "Movement data unavailable"
                  : mrrMovement.newMrr > 0
                    ? "New active subscriptions (30d)"
                    : "No new paid upgrades this cycle"}
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Churned MRR
              </span>
              <p className="mt-1 text-2xl font-bold text-rose-700">
                {movementCurrency(mrrMovement?.churnedMrr)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {!mrrMovement
                  ? "Movement data unavailable"
                  : mrrMovement.churnedMrr > 0
                    ? "Cancelled or expired (30d)"
                    : "No cancellations recorded"}
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Expansion MRR
              </span>
              <p className="mt-1 text-2xl font-bold text-[#5738F5]">
                {movementCurrency(mrrMovement?.expansionMrr)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {!mrrMovement
                  ? "Movement data unavailable"
                  : mrrMovement.expansionMrr > 0
                    ? "Plan tier upgrades (30d)"
                    : "No tier upgrades recorded"}
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Net MRR Growth
              </span>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {!mrrMovement
                  ? "—"
                  : mrrMovement.netMrr < 0
                    ? `-${currency(Math.abs(mrrMovement.netMrr))}`
                    : currency(mrrMovement.netMrr)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {!mrrMovement
                  ? "Movement data unavailable"
                  : allSubscriptions.length === 0
                    ? "No active subscriptions yet"
                    : "Last 30 days net change"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Management Header & Controls (A6b: remove Razorpay claim) */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold">Paying subscribers</h3>
            <p className="text-xs text-muted-foreground">
              Subscription statuses, renewal periods, and customer details.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={exportSubscriptionsCsv}
            disabled={filtered.length === 0}
            className="gap-2 shrink-0"
          >
            <Download className="h-4 w-4" />
            Export Subscriptions CSV
          </Button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Search subscriptions"
              placeholder="Search by customer email, username or gateway ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSubsPage(1);
              }}
              className="h-11 rounded-xl pl-9 text-sm"
            />
          </div>

          <div className="grid w-full grid-cols-2 items-center gap-2 sm:w-auto">
            <Select
              value={planFilter}
              onValueChange={(v) => {
                setPlanFilter(v);
                setSubsPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter subscriptions by plan"
                className="h-11 w-full rounded-xl text-sm sm:w-40"
              >
                <SelectValue placeholder="All Plans" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plans</SelectItem>
                <SelectItem value="pro">Pro Plan</SelectItem>
                <SelectItem value="business">Business Plan</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setSubsPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter subscriptions by status"
                className="h-11 w-full rounded-xl text-sm sm:w-40"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="past_due">Past Due</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Mobile stacked cards (< md) */}
        <div className="mt-4 space-y-3 md:hidden">
          {pagedSubs.map((sub) => (
            <article
              key={sub.id}
              className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#17142B]">{sub.user_email}</p>
                  <p className="font-mono text-xs text-[#4B4763]">
                    {sub.username ? `@${sub.username}` : `UID: ${sub.user_id.slice(0, 8)}...`}
                  </p>
                </div>
                <span className="shrink-0 font-extrabold tabular-nums text-[#4328D9]">
                  {currency(sub.amount_inr)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <Badge variant="outline" className="capitalize font-bold">
                  {sub.plan} · {sub.billing_cycle}
                </Badge>
                <span className="rounded-full bg-[#F4F1FF] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#4328D9]">
                  {sub.status}
                </span>
              </div>
            </article>
          ))}
        </div>
        {/* Subscribers Table */}
        <div className="mt-4 hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-border bg-pale/50 text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Plan & Cycle
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Amount
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Gateway
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Renewal / End
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Failure Details
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedSubs.map((sub) => (
                <tr key={sub.id} className="hover:bg-pale/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">{sub.user_email}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {sub.username ? `@${sub.username}` : `UID: ${sub.user_id.slice(0, 8)}...`}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={sub.plan === "business" ? "default" : "secondary"}
                        className="text-xs capitalize"
                      >
                        {sub.plan}
                      </Badge>
                      <span className="text-xs text-muted-foreground capitalize">
                        {sub.billing_cycle}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-foreground">
                    {currency(sub.amount_inr)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                        sub.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : sub.status === "past_due"
                            ? "bg-amber-100 text-amber-800"
                            : sub.status === "cancelled"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          sub.status === "active"
                            ? "bg-emerald-700"
                            : sub.status === "past_due"
                              ? "bg-amber-600"
                              : sub.status === "cancelled"
                                ? "bg-rose-700"
                                : "bg-slate-600"
                        }`}
                      />
                      {String(sub.status).replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {sub.gateway || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {sub.current_period_end
                      ? new Date(sub.current_period_end).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {sub.status === "past_due" ? (
                      <span className="font-medium text-amber-800">Payment past due</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-h-11 text-xs rounded-lg"
                        onClick={() => {
                          setSelectedSub(sub);
                          setDetailsOpen(true);
                        }}
                      >
                        Details
                      </Button>

                      {sub.id && !sub.id.startsWith("sub-derived-") && (
                        <Select
                          value={sub.status}
                          disabled={busy}
                          onValueChange={(newStatus) => {
                            if (newStatus !== sub.status) {
                              setSubStatusDialog({ sub, status: newStatus });
                            }
                          }}
                        >
                          <SelectTrigger
                            aria-label={`Subscription status for ${sub.user_email}`}
                            className="w-24 h-11 text-xs rounded-lg"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="past_due">Past Due</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {/* Honest empty state (A6c) */}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground text-xs">
                    No subscriptions yet. Active Pro & Business subscriptions will appear here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length > 0 && (
        <div className="mt-4">
          <PaginationControls
            page={safeSubsPage}
            total={filtered.length}
            label="subscriptions"
            onPageChange={setSubsPage}
          />
        </div>
      )}

      {/* Subscription status change confirmation */}
      <Dialog
        open={!!subStatusDialog.sub}
        onOpenChange={(open) => !open && setSubStatusDialog({ sub: null, status: "active" })}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 pr-8 text-lg font-bold">
              <CreditCard className="h-5 w-5 shrink-0 text-[#5738F5]" />
              Change subscription status?
            </DialogTitle>
            <DialogDescription className="text-sm">
              Set the subscription for{" "}
              <strong className="text-foreground">{subStatusDialog.sub?.user_email}</strong> from{" "}
              <strong className="capitalize text-foreground">
                {String(subStatusDialog.sub?.status ?? "").replace(/_/g, " ")}
              </strong>{" "}
              to{" "}
              <strong className="capitalize text-foreground">
                {subStatusDialog.status.replace(/_/g, " ")}
              </strong>
              . This updates the stored subscription record immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={busy}
              onClick={() => setSubStatusDialog({ sub: null, status: "active" })}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant={subStatusDialog.status === "cancelled" ? "destructive" : "default"}
              className="min-h-11"
              disabled={busy || !subStatusDialog.sub}
              onClick={async () => {
                if (!subStatusDialog.sub) return;
                await run({
                  action: "subscription",
                  subscriptionId: subStatusDialog.sub.id,
                  status: subStatusDialog.status as any,
                });
                setSubStatusDialog({ sub: null, status: "active" });
              }}
            >
              Confirm Status Change
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Customer Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Subscriber Customer Details</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Billing telemetry and subscription record.
            </DialogDescription>
          </DialogHeader>

          {selectedSub && (
            <div className="space-y-3 mt-4 text-xs divide-y divide-border">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Email:</span>
                <span className="font-semibold text-foreground min-w-0 break-all">
                  {selectedSub.user_email}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">User ID:</span>
                <span className="font-mono text-xs text-muted-foreground min-w-0 break-all">
                  {selectedSub.user_id}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Plan:</span>
                <span className="font-bold text-violet-700 capitalize">
                  {selectedSub.plan} ({selectedSub.billing_cycle})
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Recurring Amount:</span>
                <span className="font-bold tabular-nums text-foreground">
                  {currency(selectedSub.amount_inr)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Status:</span>
                <Badge variant="outline" className="capitalize">
                  {selectedSub.status}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Subscription ID:</span>
                <span className="font-mono text-xs text-foreground min-w-0 break-all">
                  {selectedSub.gateway_subscription_id || selectedSub.id}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Period Start:</span>
                <span>
                  {selectedSub.current_period_start
                    ? new Date(selectedSub.current_period_start).toLocaleString("en-IN")
                    : "N/A"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-muted-foreground">Period End / Renewal:</span>
                <span>
                  {selectedSub.current_period_end
                    ? new Date(selectedSub.current_period_end).toLocaleString("en-IN")
                    : "N/A"}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function PlansView() {
  const { data } = useSuspenseQuery(adminQuery);
  const { run, busy } = useAction();

  // Selected plan tab for feature editor (M3)
  const [editingTier, setEditingTier] = useState<"free" | "pro" | "business">("pro");
  const planConfig = ((data.planSettings as any)?.[editingTier] as {
    name: "free" | "pro" | "business";
    priceMonthly: number;
    perks: string[];
    limitPages: number;
    note?: string;
    updatedAt?: string;
  }) || {
    name: editingTier,
    priceMonthly: editingTier === "business" ? 299 : editingTier === "pro" ? 149 : 0,
    perks: [],
    limitPages: editingTier === "business" ? 3 : 1,
    note: "",
    updatedAt: undefined,
  };

  const [perksList, setPerksList] = useState<string[]>(planConfig.perks);
  const [newPerkInput, setNewPerkInput] = useState("");
  const [pageLimit, setPageLimit] = useState(planConfig.limitPages);
  const [pricingNote, setPricingNote] = useState(planConfig.note || "");
  const [priceMonthly, setPriceMonthly] = useState<number>(planConfig.priceMonthly);
  const [priceConfirmOpen, setPriceConfirmOpen] = useState(false);

  // P4: Coupon Manager state
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState<number>(20);
  const [newCouponExpiry, setNewCouponExpiry] = useState("");
  const [couponDeleteTarget, setCouponDeleteTarget] = useState<string | null>(null);
  const [draftDeactivateTarget, setDraftDeactivateTarget] = useState<string | null>(null);

  // P4: Trial Config state
  const [proTrialDays, setProTrialDays] = useState<number>(data.trialConfig?.proTrialDays ?? 14);
  const [businessTrialDays, setBusinessTrialDays] = useState<number>(
    data.trialConfig?.businessTrialDays ?? 14,
  );

  // P5: Draft Plan state
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftPrice, setDraftPrice] = useState<number>(149);
  const [draftPages, setDraftPages] = useState<number>(5);
  const [draftPerks, setDraftPerks] = useState<string>(
    "VIP Onboarding\nDedicated Manager\nCustom Analytics SLA",
  );

  // Update local state when editingTier switches
  const handleTierSwitch = (tier: "free" | "pro" | "business") => {
    setEditingTier(tier);
    const cfg = ((data.planSettings as any)?.[tier] as {
      name: "free" | "pro" | "business";
      priceMonthly: number;
      perks: string[];
      limitPages: number;
      note?: string;
      updatedAt?: string;
    }) || {
      name: tier,
      priceMonthly: tier === "business" ? 299 : tier === "pro" ? 149 : 0,
      perks: [],
      limitPages: tier === "business" ? 3 : 1,
      note: "",
      updatedAt: undefined,
    };
    setPerksList(cfg.perks);
    setPageLimit(cfg.limitPages);
    setPricingNote(cfg.note || "");
    setPriceMonthly(cfg.priceMonthly);
  };

  const handleAddPerk = () => {
    if (!newPerkInput.trim()) return;
    setPerksList([...perksList, newPerkInput.trim()]);
    setNewPerkInput("");
  };

  const handleRemovePerk = (index: number) => {
    setPerksList(perksList.filter((_, i) => i !== index));
  };

  const handleSavePlanSettings = async () => {
    if (editingTier !== "free" && priceMonthly !== planConfig.priceMonthly) {
      setPriceConfirmOpen(true);
      return;
    }
    await executeSavePlanSettings();
  };

  const executeSavePlanSettings = async () => {
    await run({
      action: "plan_features",
      plan: editingTier,
      perks: perksList,
      limitPages: pageLimit,
      priceMonthly: Number(priceMonthly),
      note: pricingNote.trim() || undefined,
    });
    setPriceConfirmOpen(false);
  };

  const handleCreateCoupon = async () => {
    if (!newCouponCode.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }
    const days = newCouponExpiry
      ? Math.max(1, Math.round((new Date(newCouponExpiry).getTime() - Date.now()) / 86400000))
      : 30;
    await run({
      action: "coupon_create",
      code: newCouponCode.trim().toUpperCase(),
      discountPercent: Number(newCouponDiscount),
      expiresDays: days,
    });
    setCouponModalOpen(false);
    setNewCouponCode("");
  };

  const handleSaveTrialConfig = async () => {
    await run({
      action: "trial_config",
      freeDays: 0,
      proDays: Number(proTrialDays),
      businessDays: Number(businessTrialDays),
    });
  };

  const handleCreateDraftPlan = async () => {
    if (!draftName.trim()) {
      toast.error("Please enter a plan name");
      return;
    }
    const perks = draftPerks
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    await run({
      action: "draft_plan_create",
      name: draftName.trim(),
      priceMonthly: Number(draftPrice),
      limitPages: Number(draftPages),
      perks,
    });
    setDraftModalOpen(false);
    setDraftName("");
  };

  // Canonical live plans only: Free, Pro, Business. Counts come from
  // planCounts (src/lib/admin.ts), the same source as the Overview.
  const countsByPlan = Object.fromEntries(planCounts(data).map((c) => [c.plan, c.count]));
  const tiers = [
    {
      key: "free" as const,
      name: "Free",
      price: "₹0 / month",
      annualPrice: "₹0 / year",
      users: countsByPlan["free"] ?? 0,
      cfg: data.planSettings?.free,
    },
    {
      key: "pro" as const,
      name: "Pro",
      price: "₹149 / month",
      annualPrice: "₹1,430 / year",
      users: countsByPlan["pro"] ?? 0,
      cfg: data.planSettings?.pro,
    },
    {
      key: "business" as const,
      name: "Business",
      price: "₹299 / month",
      annualPrice: "₹2,870 / year",
      users: countsByPlan["business"] ?? 0,
      cfg: data.planSettings?.business,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Plans</h2>
          <p className="text-sm text-muted-foreground">
            Canonical pricing: Free ₹0, Pro ₹149/mo or ₹1,430/yr, Business ₹299/mo or ₹2,870/yr.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => setDraftModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Create Draft Plan
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-[#5738F5] text-white hover:bg-[#4328D9]"
            onClick={() => setCouponModalOpen(true)}
          >
            <Percent className="h-4 w-4" />
            New Coupon Code
          </Button>
        </div>
      </div>

      {/* Plan Cards Display */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`flex flex-col justify-between rounded-2xl border bg-card p-4 sm:p-6 ${
              tier.name === "Pro"
                ? "border-violet-500 shadow-sm ring-1 ring-violet-500"
                : "border-border"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">{tier.name}</span>
                <Badge
                  variant={
                    tier.name === "Business"
                      ? "default"
                      : tier.name === "Pro"
                        ? "secondary"
                        : "outline"
                  }
                >
                  {number(tier.users)}{" "}
                  {tier.key === "free"
                    ? tier.users === 1
                      ? "user"
                      : "users"
                    : tier.users === 1
                      ? "subscriber"
                      : "subscribers"}
                </Badge>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">{tier.price}</p>
              <p className="mt-0.5 text-xs font-semibold text-violet-700">or {tier.annualPrice}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Allowed Pages:{" "}
                <strong className="text-foreground">
                  {tier.cfg?.limitPages || (tier.name === "Business" ? 3 : 1)}
                </strong>
              </p>
              <ul className="mt-6 space-y-2 text-xs text-muted-foreground">
                {(tier.cfg?.perks ?? []).map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#5738F5] shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground flex items-center justify-between">
              <span>profiles_guard check</span>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 text-xs text-[#5738F5] hover:text-violet-700"
                onClick={() => handleTierSwitch(tier.key)}
              >
                Edit Perks →
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Plan Feature & Limits Editor (M3) */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h3 className="text-lg font-bold text-foreground">Plan rules</h3>
            <p className="text-xs text-muted-foreground">
              Configure displayed perks, page limits, and notes. Changes update canonical pricing
              displays and log an audit trail.
            </p>
          </div>
          <div
            className="flex flex-wrap items-center gap-1 self-start rounded-xl bg-[#EEEAFE]/80 p-1 sm:self-auto"
            role="group"
            aria-label="Plan tier to edit"
          >
            {(["free", "pro", "business"] as const).map((tier) => (
              <Button
                key={tier}
                size="sm"
                variant={editingTier === tier ? "default" : "ghost"}
                aria-pressed={editingTier === tier}
                className={`min-h-11 min-w-24 capitalize text-sm font-semibold ${editingTier === tier ? "bg-[#5738F5] text-white hover:bg-[#4328D9]" : "text-[#17142B]/70 hover:text-[#4328D9]"}`}
                onClick={() => handleTierSwitch(tier)}
              >
                {tier} Plan
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="plan-price-input"
                className="text-xs font-semibold text-foreground block mb-1"
              >
                Monthly Price (₹):
              </label>
              <Input
                id="plan-price-input"
                type="number"
                min={0}
                value={priceMonthly}
                disabled={editingTier === "free"}
                onChange={(e) => setPriceMonthly(parseInt(e.target.value) || 0)}
                className="h-11 w-full max-w-xs text-sm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Canonical: Free ₹0, Pro ₹149/mo or ₹1,430/yr, Business ₹299/mo or ₹2,870/yr.
              </p>
            </div>

            <div>
              <label
                htmlFor="limit-pages-input"
                className="text-xs font-semibold text-foreground block mb-1"
              >
                Max Allowed Link Pages (Profiles):
              </label>
              <Input
                id="limit-pages-input"
                type="number"
                min={1}
                max={10}
                value={pageLimit}
                onChange={(e) => setPageLimit(parseInt(e.target.value) || 1)}
                className="h-11 w-full max-w-xs text-sm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Default limit: 1 page for Free and Pro; 3 pages for Business.
              </p>
            </div>

            <div>
              <label
                htmlFor="plan-note-input"
                className="text-xs font-semibold text-foreground block mb-1"
              >
                Plan Guarantee / Pricing Note:
              </label>
              <Input
                id="plan-note-input"
                placeholder="e.g. 0% platform fees on every plan. Monthly billing."
                value={pricingNote}
                onChange={(e) => setPricingNote(e.target.value)}
                className="h-11 text-sm"
              />
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-foreground block mb-2">
              Feature Perks ({perksList.length}):
            </span>
            <div className="space-y-2 mb-3">
              {perksList.map((perk, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Feature perk ${idx + 1}`}
                    value={perk}
                    onChange={(e) => {
                      const updated = [...perksList];
                      updated[idx] = e.target.value;
                      setPerksList(updated);
                    }}
                    className="h-11 min-w-0 max-w-lg flex-1 text-sm"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-11 w-11 text-rose-700 hover:bg-rose-50"
                    onClick={() => handleRemovePerk(idx)}
                    aria-label={`Remove perk ${idx + 1}`}
                    title="Remove perk"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 max-w-lg">
              <Input
                aria-label="New perk bullet point"
                placeholder="Add new perk bullet point..."
                value={newPerkInput}
                onChange={(e) => setNewPerkInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddPerk()}
                className="h-11 text-sm"
              />
              <Button
                size="sm"
                variant="outline"
                className="min-h-11 gap-1 text-xs shrink-0"
                onClick={handleAddPerk}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Perk
              </Button>
            </div>
          </div>

          <div className="border-t border-border pt-4 flex flex-wrap justify-between items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Last saved:{" "}
              {planConfig.updatedAt
                ? new Date(planConfig.updatedAt).toLocaleString("en-IN")
                : "System default"}
            </span>
            <Button
              size="sm"
              className="bg-[#5738F5] text-white hover:bg-[#4328D9] text-xs"
              onClick={handleSavePlanSettings}
              disabled={busy}
            >
              Save {editingTier.toUpperCase()} Plan Configuration
            </Button>
          </div>
        </div>
      </div>

      {/* P4: Coupon & Promotional Code Manager */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-foreground">Coupons</h3>
            <p className="text-xs text-muted-foreground">
              Manage discount vouchers for subscription checkout and promotional campaigns.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => setCouponModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Coupon
          </Button>
        </div>

        {/* Mobile stacked cards (< md) */}
        <div className="space-y-3 md:hidden">
          {(data.coupons ?? []).map((c: any) => (
            <article
              key={c.id}
              className="qs-card space-y-2.5 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-extrabold text-[#4328D9]">{c.code}</p>
                  <p className="text-xs font-bold text-[#17142B]">{c.discountPercent}% OFF</p>
                </div>
                <Badge
                  variant={c.active ? "outline" : "secondary"}
                  className={c.active ? "border-emerald-300 text-emerald-700" : ""}
                >
                  {c.active ? "Active" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs text-[#4B4763]">
                Expires: {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "Never"}
              </p>
              <div className="border-t border-[#EEEAFE] pt-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-11 w-full rounded-xl border-2 border-[#DDD3FF] text-xs font-bold"
                  onClick={() =>
                    run({
                      action: "coupon_toggle",
                      code: c.code,
                      status: c.active ? "disabled" : "active",
                    })
                  }
                >
                  {c.active ? "Disable coupon" : "Enable coupon"}
                </Button>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-border bg-pale/50 text-muted-foreground">
              <tr>
                <th scope="col" className="p-3 font-semibold">
                  Code
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Discount
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Expires
                </th>
                <th scope="col" className="p-3 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data.coupons ?? []).map((c: any) => (
                <tr key={c.id} className="hover:bg-pale/30">
                  <td className="p-3 font-mono font-bold text-violet-700">{c.code}</td>
                  <td className="p-3 font-semibold text-foreground">{c.discountPercent}% OFF</td>
                  <td className="p-3">
                    <Badge
                      variant={c.active ? "outline" : "secondary"}
                      className={c.active ? "border-emerald-300 text-emerald-700" : ""}
                    >
                      {c.active ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "Never"}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-11 text-sm"
                        onClick={() =>
                          run({
                            action: "coupon_toggle",
                            code: c.code,
                            status: c.active ? "disabled" : "active",
                          })
                        }
                      >
                        {c.active ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-11 w-11 shrink-0 text-rose-700 hover:bg-rose-50"
                        aria-label={`Delete coupon ${c.code}`}
                        disabled={busy}
                        onClick={() => setCouponDeleteTarget(c.code)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {(!data.coupons || data.coupons.length === 0) && (
                <tr>
                  <td colSpan={5} className="p-4 sm:p-6 text-center text-muted-foreground">
                    No promotional coupons configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* P4: Trial Configuration */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Free Trial Duration Configuration
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Set introductory trial durations granted to users upgrading to paid tiers.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="trial-free-days"
              className="text-xs font-semibold text-foreground block mb-1"
            >
              Free Tier Trial:
            </label>
            <Input
              id="trial-free-days"
              value="0 Days (Standard Free)"
              disabled
              className="h-11 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="trial-pro-days"
              className="text-xs font-semibold text-foreground block mb-1"
            >
              Pro Tier Trial (Days):
            </label>
            <Input
              id="trial-pro-days"
              type="number"
              min={0}
              max={60}
              value={proTrialDays}
              onChange={(e) => setProTrialDays(parseInt(e.target.value) || 0)}
              className="h-11 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="trial-business-days"
              className="text-xs font-semibold text-foreground block mb-1"
            >
              Business Tier Trial (Days):
            </label>
            <Input
              id="trial-business-days"
              type="number"
              min={0}
              max={60}
              value={businessTrialDays}
              onChange={(e) => setBusinessTrialDays(parseInt(e.target.value) || 0)}
              className="h-11 text-sm"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            className="bg-[#5738F5] text-white hover:bg-[#4328D9] text-xs"
            onClick={handleSaveTrialConfig}
            disabled={busy}
          >
            Save Trial Settings
          </Button>
        </div>
      </div>

      {/* P5: Draft & Custom Plans List */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-lg font-bold text-foreground">Draft plans</h3>
            <p className="text-xs text-muted-foreground">
              Unpublished drafts only. Live plans are Free, Pro, and Business.
            </p>
          </div>
          <Badge variant="outline">{(data.draftPlans ?? []).length} Plans</Badge>
        </div>
        {/* Mobile stacked cards (< md) */}
        <div className="space-y-3 md:hidden">
          {(data.draftPlans ?? []).map((dp: any) => (
            <article
              key={dp.id}
              className="qs-card space-y-2.5 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-[#17142B]">{dp.name}</p>
                  <p className="text-xs font-bold tabular-nums text-[#4328D9]">
                    {currency(dp.priceMonthly)} / mo · {dp.limitPages} pages
                  </p>
                </div>
                <Badge variant={dp.active ? "secondary" : "outline"} className="shrink-0">
                  {dp.active ? "Draft" : "Deactivated"}
                </Badge>
              </div>
              <p className="text-xs text-[#4B4763]">{(dp.perks ?? []).join(", ")}</p>
              <div className="border-t border-rose-100 pt-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-11 w-full rounded-xl border-2 border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  onClick={() => setDraftDeactivateTarget(dp.name)}
                >
                  Deactivate draft plan
                </Button>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-border bg-pale/50 text-muted-foreground">
              <tr>
                <th scope="col" className="p-3 font-semibold">
                  Plan Name
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Monthly Price
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Max Pages
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Perks
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="p-3 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data.draftPlans ?? []).map((dp: any) => (
                <tr key={dp.id} className="hover:bg-pale/30">
                  <td className="p-3 font-bold text-foreground">{dp.name}</td>
                  <td className="p-3 font-semibold tabular-nums">
                    {currency(dp.priceMonthly)} / mo
                  </td>
                  <td className="p-3">{dp.limitPages} pages</td>
                  <td
                    className="p-3 text-muted-foreground max-w-xs truncate"
                    title={(dp.perks ?? []).join(", ")}
                  >
                    {(dp.perks ?? []).join(", ")}
                  </td>
                  <td className="p-3">
                    <Badge variant={dp.active ? "secondary" : "outline"}>
                      {dp.active ? "Draft / Unpublished" : "Deactivated"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="min-h-11 text-xs text-rose-700 hover:text-rose-700"
                      onClick={() => setDraftDeactivateTarget(dp.name)}
                    >
                      {dp.active ? "Deactivate" : "Reactivate"}
                    </Button>
                  </td>
                </tr>
              ))}
              {(!data.draftPlans || data.draftPlans.length === 0) && (
                <tr>
                  <td colSpan={6} className="p-4 sm:p-6 text-center text-muted-foreground">
                    No draft plans registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Draft plan deactivate confirmation */}
      <Dialog
        open={!!draftDeactivateTarget}
        onOpenChange={(open) => !open && !busy && setDraftDeactivateTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 pr-8 text-lg font-bold text-rose-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              Deactivate draft plan?
            </DialogTitle>
            <DialogDescription className="text-sm">
              Deactivate the unpublished draft{" "}
              <strong className="text-foreground">{draftDeactivateTarget}</strong>? Live Free, Pro,
              and Business plans are not affected.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={busy}
              onClick={() => setDraftDeactivateTarget(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="min-h-11"
              disabled={busy || !draftDeactivateTarget}
              onClick={async () => {
                if (!draftDeactivateTarget) return;
                await run({ action: "plan_deactivate", planSlug: draftDeactivateTarget });
                setDraftDeactivateTarget(null);
              }}
            >
              Confirm Deactivate
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Price Modification Confirmation Dialog */}
      <Dialog open={priceConfirmOpen} onOpenChange={setPriceConfirmOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-700" />
              Confirm Price Adjustment
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Adjusting base subscription rate for {editingTier.toUpperCase()} plan.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3 text-sm">
            <p className="text-muted-foreground">
              You are updating the monthly rate of the{" "}
              <strong className="text-foreground">{editingTier}</strong> plan to{" "}
              <strong className="text-violet-700 font-bold">₹{priceMonthly} / month</strong>.
            </p>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Note: Pricing adjustments will apply to new creator subscriptions upon billing launch.
              Existing subscribers maintain their contracted rate.
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setPriceConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-[#5738F5] text-white hover:bg-[#4328D9]"
                onClick={executeSavePlanSettings}
                disabled={busy}
              >
                Confirm & Save Price
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Coupon Confirmation Dialog */}
      <Dialog
        open={couponDeleteTarget !== null}
        onOpenChange={(open) => !open && !busy && setCouponDeleteTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              Delete Coupon?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Delete coupon <strong className="text-foreground">{couponDeleteTarget}</strong>? It
              will stop working immediately and this cannot be undone. Use Disable instead to pause
              it reversibly.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setCouponDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={busy || !couponDeleteTarget}
              onClick={async () => {
                if (!couponDeleteTarget) return;
                await run({ action: "coupon_delete", code: couponDeleteTarget });
                setCouponDeleteTarget(null);
              }}
            >
              Confirm Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Coupon Modal */}
      <Dialog open={couponModalOpen} onOpenChange={setCouponModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Percent className="h-5 w-5 text-[#5738F5]" />
              Create Promotional Coupon
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Generate a promotional discount code for creator upgrades.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <div>
              <label htmlFor="coupon-code-input" className="font-semibold block mb-1">
                Coupon Code (Uppercase):
              </label>
              <Input
                id="coupon-code-input"
                placeholder="e.g. LAUNCH50"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                className="h-11 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label htmlFor="coupon-discount-input" className="font-semibold block mb-1">
                Discount Percentage (%):
              </label>
              <Input
                id="coupon-discount-input"
                type="number"
                min={1}
                max={100}
                value={newCouponDiscount}
                onChange={(e) => setNewCouponDiscount(parseInt(e.target.value) || 0)}
                className="min-h-11"
              />
            </div>
            <div>
              <label htmlFor="coupon-expiry-input" className="font-semibold block mb-1">
                Expiration Date (Optional):
              </label>
              <Input
                id="coupon-expiry-input"
                type="date"
                value={newCouponExpiry}
                onChange={(e) => setNewCouponExpiry(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setCouponModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-[#5738F5] text-white hover:bg-[#4328D9]"
                onClick={handleCreateCoupon}
                disabled={busy}
              >
                Create Coupon
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Draft Plan Modal */}
      <Dialog open={draftModalOpen} onOpenChange={setDraftModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#5738F5]" />
              Create Draft / Custom Plan
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Define a new entitlement package for enterprise or special partners.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <div>
              <label htmlFor="draft-plan-name" className="font-semibold block mb-1">
                Plan Name:
              </label>
              <Input
                id="draft-plan-name"
                placeholder="e.g. VIP Creator Club"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="draft-plan-price" className="font-semibold block mb-1">
                  Monthly Price (₹):
                </label>
                <Input
                  id="draft-plan-price"
                  type="number"
                  min={0}
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(parseInt(e.target.value) || 0)}
                  className="min-h-11"
                />
              </div>
              <div>
                <label htmlFor="draft-plan-pages" className="font-semibold block mb-1">
                  Allowed Pages:
                </label>
                <Input
                  id="draft-plan-pages"
                  type="number"
                  min={1}
                  max={50}
                  value={draftPages}
                  onChange={(e) => setDraftPages(parseInt(e.target.value) || 1)}
                  className="min-h-11"
                />
              </div>
            </div>
            <div>
              <label htmlFor="draft-plan-perks" className="font-semibold block mb-1">
                Perks (One per line):
              </label>
              <textarea
                id="draft-plan-perks"
                rows={3}
                value={draftPerks}
                onChange={(e) => setDraftPerks(e.target.value)}
                className="w-full rounded-xl border border-border p-2 text-xs bg-transparent"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setDraftModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-[#5738F5] text-white hover:bg-[#4328D9]"
                onClick={handleCreateDraftPlan}
                disabled={busy}
              >
                Save Draft Plan
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminSettings() {
  const { data } = useSuspenseQuery(adminQuery);
  const { run, busy } = useAction();

  // Platform Controls state (M5)
  const [maintenanceMode, setMaintenanceMode] = useState(
    data.platformSettings?.maintenanceMode ?? false,
  );
  const [signupsAllowed, setSignupsAllowed] = useState(
    data.platformSettings?.signupsAllowed ?? true,
  );
  const [bannerActive, setBannerActive] = useState(
    data.platformSettings?.announcementBanner?.active ?? false,
  );
  const [bannerMessage, setBannerMessage] = useState(
    data.platformSettings?.announcementBanner?.message ?? "",
  );
  const [bannerType, setBannerType] = useState<"info" | "warning">(
    data.platformSettings?.announcementBanner?.type ?? "info",
  );

  // P9: Reset Analytics Dialog state
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetInput, setResetInput] = useState("");
  const [sessionRevokeTarget, setSessionRevokeTarget] = useState<string | null>(null);
  const [platformConfirmOpen, setPlatformConfirmOpen] = useState(false);
  const platformDirty =
    maintenanceMode !== (data.platformSettings?.maintenanceMode ?? false) ||
    signupsAllowed !== (data.platformSettings?.signupsAllowed ?? true) ||
    bannerActive !== (data.platformSettings?.announcementBanner?.active ?? false) ||
    bannerMessage !== (data.platformSettings?.announcementBanner?.message ?? "") ||
    bannerType !== (data.platformSettings?.announcementBanner?.type ?? "info");

  // P10: Audit Trail Filter states
  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("all");
  const [auditActorFilter, setAuditActorFilter] = useState("all");
  const [auditPage, setAuditPage] = useState(1);

  const handleSavePlatformSettings = async () => {
    setPlatformConfirmOpen(false);
    await run({
      action: "platform_settings",
      maintenanceMode,
      signupsAllowed,
      announcementBanner: {
        active: bannerActive,
        message: bannerMessage.trim(),
        type: bannerType,
      },
    });
  };

  const handleFullPlatformExport = () => {
    // 1. Export Users
    const userRows = [
      ["ID", "Name", "Email", "Role", "Flag", "Last Active", "Joined At"],
      ...data.users.map((u: any) => [
        u.id,
        u.name || "",
        u.email,
        u.role,
        u.flag || "standard",
        u.lastActive || "",
        u.joined,
      ]),
    ];
    downloadCsv(`qrslice-all-users-${new Date().toISOString().slice(0, 10)}.csv`, userRows);

    // 2. Export Profiles
    const profileRows = [
      ["ID", "User ID", "Username", "Title", "Plan", "Views", "Clicks", "Links", "Active"],
      ...data.profiles.map((p) => [
        p.id,
        p.user_id,
        p.username,
        p.display_name || "",
        p.plan,
        p.views,
        p.clicks,
        p.links,
        p.active ? "Yes" : "No",
      ]),
    ];
    downloadCsv(`qrslice-all-profiles-${new Date().toISOString().slice(0, 10)}.csv`, profileRows);

    // 3. Export Events
    const eventRows = [
      ["ID", "Type", "Title", "Description", "Profile ID", "Created At"],
      ...data.recentEvents.map((e) => [
        e.id,
        e.type,
        e.title,
        e.description,
        e.profile_id || "",
        e.created_at,
      ]),
    ];
    downloadCsv(`qrslice-all-events-${new Date().toISOString().slice(0, 10)}.csv`, eventRows);

    toast.success("Exported 3 CSV files.");
  };

  const handleExportAuditLogs = () => {
    const rows = [
      ["Log ID", "Action", "Actor", "Target", "Details", "Timestamp"],
      ...(data.auditLogs ?? []).map((log) => [
        log.id,
        log.action,
        log.actor,
        log.target,
        log.details,
        log.created_at,
      ]),
    ];
    downloadCsv(`qrslice-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast.success("Audit logs exported to CSV");
  };

  const handleConfirmResetAnalytics = async () => {
    if (resetInput !== "RESET") {
      toast.error("Please type RESET in capital letters to confirm");
      return;
    }
    await run({
      action: "reset_analytics",
      confirmation: "RESET",
    });
    setResetDialogOpen(false);
    setResetInput("");
  };

  const auditActors = useMemo(() => {
    const set = new Set<string>();
    (data.auditLogs ?? []).forEach((log) => {
      if (log.actor) set.add(log.actor);
    });
    return Array.from(set);
  }, [data.auditLogs]);

  const filteredAuditLogs = useMemo(() => {
    return (data.auditLogs ?? []).filter((log) => {
      if (auditActionFilter !== "all" && log.action !== auditActionFilter) return false;
      if (auditActorFilter !== "all" && log.actor !== auditActorFilter) return false;
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase();
        const matches =
          log.action.toLowerCase().includes(q) ||
          log.actor.toLowerCase().includes(q) ||
          log.target.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [data.auditLogs, auditActionFilter, auditActorFilter, auditSearch]);
  const safeAuditPage = Math.min(
    auditPage,
    Math.max(1, Math.ceil(filteredAuditLogs.length / ADMIN_PAGE_SIZE)),
  );
  const pagedAuditLogs = filteredAuditLogs.slice(
    (safeAuditPage - 1) * ADMIN_PAGE_SIZE,
    safeAuditPage * ADMIN_PAGE_SIZE,
  );

  return (
    <div className="space-y-8">
      {/* Header (A6d: System Diagnostics) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            System Diagnostics & Security Operations
          </h2>
          <p className="text-sm text-muted-foreground">
            Platform configurations, operational controls, administrative audit trail, and security
            posture.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportAuditLogs} className="gap-2">
            <Download className="h-4 w-4" />
            Audit CSV ({data.auditLogs?.length ?? "—"})
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-[#5738F5] text-white hover:bg-[#4328D9]"
            onClick={handleFullPlatformExport}
          >
            <Download className="h-4 w-4" />
            Full Platform Export (Bundle)
          </Button>
        </div>
      </div>

      {/* Operational Platform Controls (M5) */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Server className="h-5 w-5 text-[#5738F5]" />
          <h3 className="text-lg font-bold">Platform controls</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-6">
          Toggle emergency maintenance state, registration intake, and broadcast announcements
          across QRslice.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="space-y-4 md:pr-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-border bg-pale/40">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-xs text-foreground">Maintenance Mode</p>
                <p className="text-xs text-muted-foreground">
                  Locks public pages and shows a maintenance banner to non-staff visitors.
                </p>
              </div>
              <Button
                size="sm"
                variant={maintenanceMode ? "destructive" : "outline"}
                aria-pressed={maintenanceMode}
                className="h-11 min-w-24 shrink-0 text-xs font-semibold"
                onClick={() => setMaintenanceMode(!maintenanceMode)}
              >
                {maintenanceMode ? "Active" : "Disabled"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-border bg-pale/40">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-xs text-foreground">Allow New Registrations</p>
                <p className="text-xs text-muted-foreground">
                  Permit new creators to sign up on /sign-up. Disable during invite-only testing.
                </p>
              </div>
              <Button
                size="sm"
                variant={signupsAllowed ? "outline" : "secondary"}
                aria-pressed={signupsAllowed}
                className={`min-h-11 min-w-24 shrink-0 text-xs font-semibold ${signupsAllowed ? "border-emerald-300 text-emerald-800" : ""}`}
                onClick={() => setSignupsAllowed(!signupsAllowed)}
              >
                {signupsAllowed ? "Open" : "Closed"}
              </Button>
            </div>
          </div>

          <div className="space-y-3 pt-4 md:pt-0 md:pl-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-xs text-foreground">
                Global Announcement Banner
              </span>
              <Button
                size="sm"
                variant={bannerActive ? "default" : "outline"}
                aria-pressed={bannerActive}
                className="h-11 min-w-28 text-xs font-semibold"
                onClick={() => setBannerActive(!bannerActive)}
              >
                {bannerActive ? "Banner Active" : "Banner Off"}
              </Button>
            </div>

            <Input
              aria-label="Global announcement banner message"
              placeholder="e.g. Scheduled database upgrade on Sunday 2:00 AM IST."
              value={bannerMessage}
              onChange={(e) => setBannerMessage(e.target.value)}
              disabled={!bannerActive}
              className="h-11 text-sm"
            />

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Severity:</span>
              <Select
                value={bannerType}
                disabled={!bannerActive}
                onValueChange={(val: "info" | "warning") => setBannerType(val)}
              >
                <SelectTrigger
                  aria-label="Announcement banner severity"
                  className="h-11 w-36 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info (Violet)</SelectItem>
                  <SelectItem value="warning">Warning (Amber)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground" aria-live="polite">
            {platformDirty
              ? "Unsaved changes — nothing applies until you confirm below."
              : "No unsaved changes."}
          </p>
          <Button
            size="sm"
            className="min-h-11 gap-2 bg-[#5738F5] text-sm text-white hover:bg-[#4328D9]"
            onClick={() =>
              maintenanceMode || !signupsAllowed
                ? setPlatformConfirmOpen(true)
                : void handleSavePlatformSettings()
            }
            disabled={busy || !platformDirty}
          >
            <CheckCircle2 className="h-4 w-4" />
            Apply Platform Controls
          </Button>
        </div>
      </section>

      {/* Anti-abuse */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="h-5 w-5 text-[#5738F5]" />
          <h3 className="text-lg font-bold">Anti-abuse rules</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Rule-based checks over recorded data. Flagged counts are the totals returned with the
          admin data; review flagged accounts manually before taking action.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Rules */}
          <div className="min-w-0 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Configured Checks
            </h4>
            {/* Mobile stacked cards (< md) */}
            <div className="space-y-2.5 md:hidden">
              <div className="qs-card flex items-center justify-between gap-3 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17142B]">
                    Check 1: Zero-Link + Spam Keywords
                  </p>
                  <p className="text-xs text-[#4B4763]">
                    Flags empty pages with suspicious keywords
                  </p>
                </div>
                <span className="shrink-0 font-extrabold text-[#4328D9]">
                  {data.heuristics?.[0]?.flaggedCount ?? "—"}
                </span>
              </div>
              <div className="qs-card flex items-center justify-between gap-3 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17142B]">Check 2: Rapid Block Creation</p>
                  <p className="text-xs text-[#4B4763]">Flags &gt;5 blocks configured within 60s</p>
                </div>
                <span className="shrink-0 font-extrabold text-[#4328D9]">
                  {data.heuristics?.[1]?.flaggedCount ?? "—"}
                </span>
              </div>
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-pale/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th scope="col" className="p-3 font-semibold">
                      Rule Criteria
                    </th>
                    <th scope="col" className="p-3 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="p-3 font-semibold text-right">
                      Flagged
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="p-3">
                      <p className="font-semibold text-foreground">
                        Check 1: Zero-Link + Spam Keywords
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Flags empty pages with suspicious keywords
                      </p>
                    </td>
                    <td className="p-3">
                      <Badge
                        variant="outline"
                        className="border-violet-300 text-violet-700 text-xs"
                      >
                        Rule
                      </Badge>
                    </td>
                    <td className="p-3 text-right font-bold text-foreground">
                      {data.heuristics?.[0]?.flaggedCount ?? "—"}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3">
                      <p className="font-semibold text-foreground">Check 2: Rapid Block Creation</p>
                      <p className="text-xs text-muted-foreground">
                        Flags &gt;5 blocks configured within 60s
                      </p>
                    </td>
                    <td className="p-3">
                      <Badge
                        variant="outline"
                        className="border-violet-300 text-violet-700 text-xs"
                      >
                        Rule
                      </Badge>
                    </td>
                    <td className="p-3 text-right font-bold text-foreground">
                      {data.heuristics?.[1]?.flaggedCount ?? "—"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Rate Limits & Failed Logins */}
          <div className="min-w-0 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Rate Limits & Traffic Boundaries
            </h4>
            <p className="text-xs text-muted-foreground">
              Limits below are configuration labels. This panel does not verify enforcement; check
              the server configuration for the live values.
            </p>
            <div className="rounded-xl border border-border bg-pale/30 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-border pb-2">
                <div>
                  <span className="font-semibold text-foreground">Public Page Views</span>
                  <p className="text-xs text-muted-foreground">
                    60 requests / minute per hashed IP
                  </p>
                </div>
                <Badge variant="outline" className="border-violet-300 text-violet-700">
                  Configured limit
                </Badge>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-border pb-2">
                <div>
                  <span className="font-semibold text-foreground">Click Tracking Writes</span>
                  <p className="text-xs text-muted-foreground">30 events / minute per hashed IP</p>
                </div>
                <Badge variant="outline" className="border-violet-300 text-violet-700">
                  Configured limit
                </Badge>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span className="font-semibold text-foreground">Admin RPC Operations</span>
                  <p className="text-xs text-muted-foreground">
                    120 requests / minute per staff session
                  </p>
                </div>
                <Badge variant="outline" className="border-violet-300 text-violet-700">
                  Configured limit
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Failed Sign-in Monitor */}
        <div className="mt-6 pt-4 border-t border-border">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            Failed Sign-in Monitor (Hashed IP Anonymized)
          </h4>
          {/* Mobile stacked cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {(data.failedSignins ?? []).length === 0 ? (
              <div className="rounded-xl border-2 border-[#DDD3FF] bg-white p-4 text-center text-xs text-[#4B4763]">
                No recent failed authentication attempts.
              </div>
            ) : (
              (data.failedSignins ?? []).map((fs: any, i: number) => (
                <article
                  key={i}
                  className="qs-card space-y-1.5 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#17142B]">{fs.identifier}</span>
                    <Badge variant="outline" className="border-amber-300 text-amber-700 text-xs">
                      {fs.reason}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#4B4763]">
                    <span className="font-mono truncate">{fs.hashedIp}</span>
                    <span className="shrink-0">
                      {new Date(fs.timestamp).toLocaleTimeString("en-IN")}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-pale/50 text-muted-foreground border-b border-border">
                <tr>
                  <th scope="col" className="p-2.5 font-semibold">
                    Timestamp
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Attempted Identifier
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Hashed IP Address
                  </th>
                  <th scope="col" className="p-2.5 font-semibold">
                    Reason
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(data.failedSignins ?? []).map((fs: any, i: number) => (
                  <tr key={i} className="hover:bg-pale/30">
                    <td className="p-2.5 text-muted-foreground">
                      {new Date(fs.timestamp).toLocaleTimeString("en-IN")}
                    </td>
                    <td className="p-2.5 font-mono text-xs text-foreground">{fs.identifier}</td>
                    <td className="p-2.5 font-mono text-xs text-muted-foreground">{fs.hashedIp}</td>
                    <td className="p-2.5">
                      <Badge variant="outline" className="text-amber-700 border-amber-300 text-xs">
                        {fs.reason}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {(!data.failedSignins || data.failedSignins.length === 0) && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-muted-foreground">
                      No recent failed authentication attempts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* P9: Data Tools (benign, read-only exports) */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Database className="h-5 w-5 text-[#5738F5]" />
          <h3 className="text-lg font-bold">Data Tools</h3>
        </div>
        <div className="rounded-xl border border-border p-4 bg-pale/30 space-y-2 text-xs">
          <h4 className="font-bold text-foreground">Data Retention & Privacy Notice</h4>
          <p className="text-muted-foreground text-xs leading-relaxed">
            Retention note: raw visitor interaction events (individual views and link click records)
            are described as retained for 90 days, with daily and monthly aggregate metrics kept for
            reporting. Check the current retention job before relying on this period.
          </p>
          <div className="pt-2">
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={handleFullPlatformExport}
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Download Current Snapshot
            </Button>
          </div>
        </div>
      </section>

      {/* Danger zone: destructive actions, kept apart from benign controls */}
      <section className="rounded-2xl border-2 border-rose-300 bg-rose-50/60 p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="h-5 w-5 text-rose-700" />
          <h3 className="text-lg font-bold text-rose-900">Danger zone</h3>
        </div>
        <p className="text-xs text-rose-800 mb-4">
          Destructive actions live here, separated from everyday controls. Each one asks for a typed
          confirmation before it runs.
        </p>
        <div className="rounded-xl border border-rose-200 bg-white/70 p-4 space-y-2 text-xs">
          <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-rose-700" />
            Reset Platform Analytics
          </h4>
          <p className="text-rose-800 text-xs leading-relaxed">
            Permanently purges raw telemetry event tables (views and link clicks) while keeping
            creator profiles, user accounts, and links intact. This action cannot be undone.
          </p>
          <div className="pt-2">
            <Button
              size="sm"
              variant="destructive"
              className="text-xs"
              onClick={() => setResetDialogOpen(true)}
            >
              Reset Analytics Data
            </Button>
          </div>
        </div>
      </section>

      {/* P10: Admin Security (Active Sessions & 2FA) */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#5738F5]" />
            <h3 className="text-lg font-bold">Sessions</h3>
          </div>
          <Badge variant="outline" className="border-violet-300 text-violet-700">
            Sessions from admin data
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Admin Sessions Table */}
          <div className="min-w-0 lg:col-span-2 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Active Staff Sessions
            </h4>
            {/* Mobile stacked cards (< md) */}
            <div className="space-y-3 md:hidden">
              {(data.adminSessions ?? []).map((s: any) => (
                <article
                  key={s.id}
                  className="qs-card space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-[#17142B]">{s.userAgent}</p>
                    {s.isCurrent && (
                      <Badge className="shrink-0 bg-emerald-100 text-emerald-800 border-emerald-300 text-xs">
                        Current
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4763]">
                    <span className="font-mono">{s.ip}</span>
                    <span>{new Date(s.lastActive).toLocaleTimeString("en-IN")}</span>
                  </div>
                  {!s.isCurrent && (
                    <div className="border-t border-rose-100 pt-2.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-11 w-full rounded-xl border-2 border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                        disabled={busy}
                        onClick={() => setSessionRevokeTarget(s.id)}
                      >
                        Revoke session
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead className="bg-pale/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th scope="col" className="p-2.5 font-semibold">
                      Device / Browser
                    </th>
                    <th scope="col" className="p-2.5 font-semibold">
                      IP Address
                    </th>
                    <th scope="col" className="p-2.5 font-semibold">
                      Last Active
                    </th>
                    <th scope="col" className="p-2.5 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(data.adminSessions ?? []).map((s: any) => (
                    <tr key={s.id} className="hover:bg-pale/30">
                      <td className="p-2.5 font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          {s.userAgent}
                          {s.isCurrent && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs">
                              Current
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 font-mono text-xs text-muted-foreground">{s.ip}</td>
                      <td className="p-2.5 text-muted-foreground">
                        {new Date(s.lastActive).toLocaleTimeString("en-IN")}
                      </td>
                      <td className="p-2.5 text-right">
                        {!s.isCurrent ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-11 text-xs text-rose-700"
                            disabled={busy}
                            onClick={() => setSessionRevokeTarget(s.id)}
                          >
                            Revoke
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">This Device</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!data.adminSessions || data.adminSessions.length === 0) && (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-muted-foreground">
                        No active staff sessions were returned with the admin data.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2FA Enrolment Card */}
          <div className="rounded-xl border border-border bg-pale/30 p-4 space-y-3 text-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 font-bold text-foreground mb-1">
                <Key className="h-4 w-4 text-[#5738F5]" />
                Staff Two-Factor Authentication (2FA)
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                This panel does not verify 2FA enrolment or enforcement for staff accounts. Check
                each staff account in Supabase Auth before relying on 2FA.
              </p>
            </div>
            <div className="pt-2">
              <Badge variant="outline" className="border-amber-300 text-amber-700 text-xs">
                Not verified here
              </Badge>
            </div>
          </div>
        </div>
      </section>

      {/* Audit log (M4 + P10 Search & Filters) */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-foreground">Audit log</h3>
            <p className="text-xs text-muted-foreground">
              Log of plan modifications, account suspensions, and platform adjustments.
            </p>
          </div>
          <Badge variant="outline">{filteredAuditLogs.length} Events Matching</Badge>
        </div>

        {/* Audit Trail Filters */}
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Search audit logs"
              placeholder="Search audit actions, actors, targets..."
              className="h-11 pl-9 text-sm"
              value={auditSearch}
              onChange={(e) => {
                setAuditSearch(e.target.value);
                setAuditPage(1);
              }}
            />
          </div>
          <Select
            value={auditActionFilter}
            onValueChange={(v) => {
              setAuditActionFilter(v);
              setAuditPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter audit logs by action" className="h-11 text-sm">
              <SelectValue placeholder="Filter by Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="plan_change">Plan Changes</SelectItem>
              <SelectItem value="bulk_plan_change">Bulk Plan Changes</SelectItem>
              <SelectItem value="user_suspended">User Suspended</SelectItem>
              <SelectItem value="user_restored">User Restored</SelectItem>
              <SelectItem value="role_change">Role Modifications</SelectItem>
              <SelectItem value="user_note_update">User Notes & Flags</SelectItem>
              <SelectItem value="coupon_create">Coupon Created</SelectItem>
              <SelectItem value="coupon_toggle">Coupon Toggled</SelectItem>
              <SelectItem value="coupon_delete">Coupon Deleted</SelectItem>
              <SelectItem value="announcement_create">Announcement Created</SelectItem>
              <SelectItem value="announcement_delete">Announcement Deleted</SelectItem>
              <SelectItem value="analytics_reset">Analytics Resets</SelectItem>
              <SelectItem value="platform_settings_update">Platform Settings</SelectItem>
              <SelectItem value="plan_features_update">Plan Features</SelectItem>
              <SelectItem value="subscription_update">Subscription Updates</SelectItem>
              <SelectItem value="profile_visibility">Profile Visibility</SelectItem>
              <SelectItem value="profile_takedown">Profile Takedown</SelectItem>
              <SelectItem value="support_reply">Support Replies</SelectItem>
              <SelectItem value="support_status_update">Support Status</SelectItem>
              <SelectItem value="admin_session_revoked">Session Revoked</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={auditActorFilter}
            onValueChange={(v) => {
              setAuditActorFilter(v);
              setAuditPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter audit logs by actor" className="h-11 text-sm">
              <SelectValue placeholder="Filter by Actor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actors</SelectItem>
              {auditActors.map((actor) => (
                <SelectItem key={actor} value={actor}>
                  {actor}
                </SelectItem>
              ))}
              <SelectItem value="system">System / Database Trigger</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Mobile stacked cards (< md) */}
        <div className="space-y-2.5 md:hidden">
          {pagedAuditLogs.map((log) => (
            <article
              key={log.id}
              className="qs-card space-y-1.5 rounded-xl border-2 border-[#DDD3FF] bg-white p-3.5 shadow-[2px_2px_0_#E4DEFF]"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {log.action}
                </Badge>
                <span className="text-[11px] text-[#4B4763]">
                  {new Date(log.created_at).toLocaleString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-xs font-bold text-[#17142B]">{log.actor}</p>
              <p className="truncate font-mono text-[11px] text-[#4B4763]">{log.target}</p>
              {log.details && <p className="text-xs text-[#4B4763]">{log.details}</p>}
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] md:block">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-border bg-pale/50 text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Action
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Actor
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Target
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Details / Reason
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedAuditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-pale/30">
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                    {new Date(log.created_at).toLocaleString("en-IN", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">
                    <Badge variant="outline" className="text-xs">
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-foreground">{log.actor}</td>
                  <td
                    className="px-4 py-2.5 font-mono text-xs text-muted-foreground max-w-xs truncate"
                    title={log.target}
                  >
                    {log.target}
                  </td>
                  <td className="px-4 py-2.5 text-foreground max-w-sm truncate" title={log.details}>
                    {log.details}
                  </td>
                </tr>
              ))}
              {filteredAuditLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    No administrative audit events recorded matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filteredAuditLogs.length > 0 && (
          <div className="mt-4">
            <PaginationControls
              page={safeAuditPage}
              total={filteredAuditLogs.length}
              label="audit events"
              onPageChange={setAuditPage}
            />
          </div>
        )}
      </section>

      {/* Diagnostics & Credentials */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#5738F5]" />
            <h3 className="text-lg font-bold">Credentials</h3>
          </div>
          <div className="divide-y divide-border text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">Email Identity</span>
              <span className="font-semibold text-foreground min-w-0 break-all">
                {data.account.email}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">Account User ID</span>
              <span className="font-mono text-xs text-muted-foreground min-w-0 break-all">
                {data.account.id}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">App Role</span>
              <Badge variant="default" className="bg-[#5738F5]">
                Staff Administrator
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">RLS Security Status</span>
              <span className="flex items-center gap-1 font-semibold text-violet-700">
                <Shield className="h-4 w-4" /> Configured in Supabase — not verified here
              </span>
            </div>
          </div>
        </section>

        <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-[#5738F5]" />
            <h3 className="text-lg font-bold">Safeguards</h3>
          </div>
          <div className="divide-y divide-border text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">Anti-Abuse Rate Limiting</span>
              <Badge variant="outline" className="border-violet-300 text-violet-700">
                See limits above — not verified here
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">CSV Injection Sanitization</span>
              <Badge variant="outline" className="border-amber-300 text-amber-700">
                Not audited here
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">Storage File Restriction</span>
              <Badge variant="outline" className="border-amber-300 text-amber-700">
                Not verified here
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-muted-foreground">Platform Fee</span>
              <span className="font-semibold text-foreground">0% Creator Direct</span>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h3 className="text-lg font-bold">Database notes</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Policy notes for reference. This panel does not run verification checks against the
          database.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl bg-pale p-3 text-xs">
            <Shield className="mt-0.5 h-4 w-4 text-[#5738F5] shrink-0" />
            <div>
              <p className="font-semibold">Plan Protection</p>
              <p className="text-muted-foreground">
                Clients cannot update plans directly without admin RPC.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-pale p-3 text-xs">
            <Shield className="mt-0.5 h-4 w-4 text-[#5738F5] shrink-0" />
            <div>
              <p className="font-semibold">Reserved Usernames</p>
              <p className="text-muted-foreground">
                Usernames that collide with static routes are rejected.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-pale p-3 text-xs">
            <Shield className="mt-0.5 h-4 w-4 text-[#5738F5] shrink-0" />
            <div>
              <p className="font-semibold">Account Isolation</p>
              <p className="text-muted-foreground">
                Suspended accounts lose access and their profiles are hidden.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* High-impact platform controls confirmation */}
      <Dialog
        open={platformConfirmOpen}
        onOpenChange={(open) => !busy && setPlatformConfirmOpen(open)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 pr-8 text-lg font-bold text-rose-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              Apply high-impact controls?
            </DialogTitle>
            <DialogDescription className="text-sm">
              {maintenanceMode
                ? "Maintenance mode will lock public pages for non-staff visitors. "
                : ""}
              {!signupsAllowed ? "New registrations will be closed. " : ""}
              These settings apply as soon as you confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={busy}
              onClick={() => setPlatformConfirmOpen(false)}
            >
              Go Back
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="min-h-11"
              disabled={busy}
              onClick={() => void handleSavePlatformSettings()}
            >
              Confirm &amp; Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Revoke Session Confirmation Dialog */}
      <Dialog
        open={sessionRevokeTarget !== null}
        onOpenChange={(open) => !open && !busy && setSessionRevokeTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              Revoke Staff Session?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This signs that staff session out immediately. The staff member will need to sign in
              again.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setSessionRevokeTarget(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={busy || !sessionRevokeTarget}
              onClick={async () => {
                if (!sessionRevokeTarget) return;
                await run({ action: "session_revoke", sessionId: sessionRevokeTarget });
                setSessionRevokeTarget(null);
              }}
            >
              Confirm Revoke
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* P9: Reset Analytics Dialog */}
      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:rounded-2xl max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              Reset Platform Analytics
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This action will permanently delete all raw creator page views and click events across
              QRslice.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4 text-sm">
            <p className="text-muted-foreground">
              User accounts, creator profiles, and link blocks are completely safe and will NOT be
              touched.
            </p>
            <div>
              <label htmlFor="reset-analytics-confirm" className="font-semibold block mb-1">
                Type <span className="font-mono font-bold text-rose-700">RESET</span> to confirm:
              </label>
              <Input
                id="reset-analytics-confirm"
                placeholder="RESET"
                value={resetInput}
                onChange={(e) => setResetInput(e.target.value)}
                className="h-11 font-mono text-sm uppercase"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setResetDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={resetInput !== "RESET" || busy}
                onClick={handleConfirmResetAnalytics}
              >
                Confirm Reset Analytics
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
