import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, lazy, Suspense } from "react";
import { toast } from "sonner";
import {
  Download,
  QrCode,
  Smartphone,
  ExternalLink,
  MousePointerClick,
  Eye,
  TrendingUp,
  PieChart as PieIcon,
  BarChart2,
  Clock,
  Globe,
  Compass,
  CalendarDays,
  Wrench,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, useProfile } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { summarize, type Ev } from "@/lib/analytics";
import { publicUrl } from "@/lib/validation";
import { downloadCsv } from "@/lib/csv";
import { isPaid } from "@/lib/plans";
import { checkAccess } from "@/lib/admin";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { getQrAnalytics, scanToClickRate, formatRelativeTime } from "@/lib/qr.functions";
import {
  FREE_TOOLS,
  TOOL_EVENT_LABELS,
  fetchToolUsageSummary,
  toolName,
} from "@/lib/tool-analytics";

const OS_PIE_COLORS = ["#4328D9", "#5738F5", "#7C5CFF", "#A78BFA", "#C4B5FD", "#DDD6FE", "#17142B"];

const LazyDailyTrafficChart = lazy(async () => {
  const { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend } =
    await import("recharts");
  return {
    default: function DailyTrafficChart({
      data,
    }: {
      data: Array<{ day: string; views: number; clicks: number; label: string }>;
    }) {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              fontSize={12}
              width={30}
            />
            <Tooltip />
            <Legend />
            <Bar dataKey="views" name="Views" fill="#B7A8FF" radius={[4, 4, 0, 0]} />
            <Bar dataKey="clicks" name="Clicks" fill="#5738F5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    },
  };
});

const LazyQrTimelineChart = lazy(async () => {
  const { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend } =
    await import("recharts");
  return {
    default: function QrTimelineChart({
      data,
      days,
    }: {
      data: Array<{ date: string; scans: number; uniqueScanners: number }>;
      days: number;
    }) {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tickFormatter={(val) => (days === 1 ? val.slice(11) : val.slice(5))}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              fontSize={12}
              width={32}
            />
            <Tooltip />
            <Legend />
            <Bar dataKey="scans" name="Total Scans" fill="#5738F5" radius={[4, 4, 0, 0]} />
            <Bar
              dataKey="uniqueScanners"
              name="Unique Scanners"
              fill="#B7A8FF"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      );
    },
  };
});

const LazyOsDistributionChart = lazy(async () => {
  const {
    ResponsiveContainer,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
  } = await import("recharts");
  return {
    default: function OsDistributionChart({
      data,
      chartType,
    }: {
      data: Array<{ name: string; count: number; percentage: number }>;
      chartType: "bar" | "pie";
    }) {
      if (chartType === "bar") {
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={data} margin={{ left: 10, right: 20 }}>
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis type="number" allowDecimals={false} fontSize={11} />
              <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={60}
              />
              <Tooltip />
              <Bar dataKey="count" name="Scans" fill="#B7A8FF" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      }
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={36}
              outerRadius={68}
              paddingAngle={3}
            >
              {data.map((_, i) => (
                <Cell key={`cell-${i}`} fill={OS_PIE_COLORS[i % OS_PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      );
    },
  };
});

export const Route = createFileRoute("/_authenticated/dashboard/analytics")({
  head: () => panelHead("Analytics", "Manage your QRslice analytics."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: Analytics,
});

async function fetchEvents(profileId: string, days: number): Promise<Ev[]> {
  try {
    const { getCreatorEvents } = await import("@/lib/public.functions");
    return await getCreatorEvents({ data: { profileId, days } });
  } catch {
    const since = new Date(Date.now() - (days - 1) * 864e5);
    since.setUTCHours(0, 0, 0, 0);
    const out: Ev[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase
        .from("block_events")
        .select("type, block_id, created_at")
        .eq("profile_id", profileId)
        .gte("created_at", since.toISOString())
        .order("created_at")
        .range(from, from + 999);
      // Surface failures instead of reporting them as honest-looking zeros.
      if (error) throw error;
      out.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    return out;
  }
}

/**
 * Free Tools analytics tab: the signed-in user's own free-tool usage.
 * Counts only - tool slug, action and time. QR contents (URLs, UPI IDs,
 * WiFi passwords, vCard fields, bio text, invoice data, scanned text)
 * are never stored, and signed-out tool use is never tracked.
 * Not plan-gated: every signed-in user can see their own tool activity.
 */
function FreeToolsAnalytics() {
  const usage = useQuery({
    queryKey: ["tool-usage-summary"],
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
    queryFn: fetchToolUsageSummary,
  });
  const data = usage.data;
  const perToolBySlug = new Map((data?.perTool ?? []).map((row) => [row.tool_slug, row]));
  const breakdown = FREE_TOOLS.map((tool) => {
    const row = perToolBySlug.get(tool.slug);
    return {
      ...tool,
      total: row?.total ?? 0,
      downloads: row?.downloads ?? 0,
      lastUsedAt: row?.last_used_at ?? null,
    };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const mostUsed = breakdown[0] && breakdown[0].total > 0 ? breakdown[0] : null;
  const maxDaily = Math.max(1, ...(data?.daily ?? []).map((d) => d.count));

  if (usage.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading free tools analytics">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (usage.isError || !data) {
    return (
      <Card>
        <div className="space-y-3 py-6 text-center">
          <p className="text-sm font-bold text-[#17142B]">
            Couldn&rsquo;t load your free tools analytics.
          </p>
          <p className="mx-auto max-w-md text-xs font-medium leading-relaxed text-[#6B6584]">
            Try again. The free tools are not affected.
          </p>
          <Button
            variant="outline"
            className="min-h-11 rounded-full px-5 font-bold focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
            onClick={() => usage.refetch()}
          >
            Try again
          </Button>
        </div>
      </Card>
    );
  }

  const metrics = [
    { label: "Total tool uses", value: data.total },
    { label: "Downloads & exports", value: data.downloads },
    { label: "Last 7 days", value: data.last7 },
    { label: "Last 30 days", value: data.last30 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="qs-card min-w-0 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B6584]">
              {metric.label}
            </p>
            <p className="mt-2 break-words text-xl font-bold text-[#17142B] sm:text-2xl">
              {metric.value.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      <p className="rounded-2xl bg-[#EEEAFE] px-4 py-3 text-xs font-medium leading-relaxed text-[#4B4566]">
        <span className="font-bold text-[#17142B]">What is recorded.</span> QRslice records which
        free tool you used, the action (open, download, copy, scan, calculate, export) and the time
        - never what you typed. URLs, UPI IDs, WiFi passwords, contact details, bio text, invoice
        data and scanned content are never stored. Tool use while signed out is not tracked at all.
        The range selector above applies to page and QR traffic; this tab always shows your last 7
        and 30 days.
      </p>

      {data.total === 0 ? (
        <Card>
          <div className="space-y-3 py-8 text-center">
            <p className="text-sm font-bold text-[#17142B]">No tool activity yet</p>
            <p className="mx-auto max-w-md text-xs font-medium leading-relaxed text-[#6B6584]">
              Use a free tool while signed in and it will appear here.
            </p>
            <a
              href="/tools"
              className="inline-flex min-h-11 items-center rounded-full bg-[#5738F5] px-5 text-sm font-bold text-white shadow-sm outline-none transition hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/35"
            >
              Browse free tools
            </a>
          </div>
        </Card>
      ) : (
        <>
          {mostUsed && (
            <p className="text-sm font-medium text-[#4B4566]">
              Your most-used tool is{" "}
              <span className="font-bold text-[#17142B]" title={mostUsed.name}>
                {mostUsed.name}
              </span>{" "}
              with {mostUsed.total.toLocaleString("en-IN")} {mostUsed.total === 1 ? "use" : "uses"}.
            </p>
          )}

          <Card
            title="Tool activity, last 30 days"
            desc="Recorded actions per day, all free tools combined."
          >
            <div
              className="flex h-32 items-end gap-[3px]"
              role="img"
              aria-label={`Daily free tool activity for the last 30 days. Busiest day: ${maxDaily} ${maxDaily === 1 ? "action" : "actions"}.`}
            >
              {data.daily.map((day) => (
                <div
                  key={day.day}
                  title={`${day.day}: ${day.count} ${day.count === 1 ? "action" : "actions"}`}
                  className="min-w-0 flex-1 rounded-t-md bg-[#5738F5]"
                  style={{ height: `${Math.max(4, Math.round((day.count / maxDaily) * 100))}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-bold text-[#6B6584]">
              <span>{data.daily[0]?.day ?? ""}</span>
              <span>Today</span>
            </div>
          </Card>
        </>
      )}

      <Card
        title="Free tools"
        desc={`All ${FREE_TOOLS.length} tools, most used first. A zero means no recorded use while signed in yet.`}
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {breakdown.map((tool) => (
            <li
              key={tool.slug}
              className="min-w-0 rounded-2xl border border-[#EEEAFE] bg-[#F7F5FF] p-4"
            >
              <a
                href={tool.href}
                title={tool.name}
                className="inline-flex min-h-11 items-center break-words rounded-lg text-sm font-bold leading-snug text-[#4328D9] underline-offset-2 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
              >
                {tool.name}
              </a>
              <dl className="mt-1 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#6B6584]">Uses</dt>
                  <dd className="mt-0.5 text-base font-bold text-[#17142B]">
                    {tool.total.toLocaleString("en-IN")}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#6B6584]">Downloads</dt>
                  <dd className="mt-0.5 text-base font-bold text-[#17142B]">
                    {tool.downloads.toLocaleString("en-IN")}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 break-words text-xs font-medium text-[#6B6584]">
                {tool.lastUsedAt
                  ? `Last used ${new Date(tool.lastUsedAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}`
                  : "Never used yet while signed in"}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title="Recent activity"
        desc="Your latest recorded tool actions. Actions and times only - never the content."
      >
        {data.recent.length === 0 ? (
          <p className="text-sm font-medium text-[#6B6584]">
            Nothing recorded yet. Use any free tool while signed in and your latest actions will
            appear here.
          </p>
        ) : (
          <ul className="grid gap-x-10 xl:grid-cols-2">
            {data.recent.map((event, index) => (
              <li
                key={`${event.created_at}-${event.tool_slug}-${event.event_type}-${index}`}
                className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#EEEAFE] py-2.5"
              >
                <p className="min-w-0 break-words text-sm font-medium text-[#4B4566]">
                  <span className="font-bold text-[#17142B]" title={toolName(event.tool_slug)}>
                    {toolName(event.tool_slug)}
                  </span>{" "}
                  - {TOOL_EVENT_LABELS[event.event_type] ?? event.event_type}
                </p>
                <time
                  dateTime={event.created_at}
                  title={new Date(event.created_at).toLocaleString("en-IN")}
                  className="shrink-0 text-xs font-bold text-[#6B6584]"
                >
                  {new Date(event.created_at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Analytics() {
  const profile = useProfile();
  const access = useQuery({ queryKey: ["account-access"], queryFn: () => checkAccess() });
  const paid = isPaid(profile.plan) || Boolean(access.data?.admin);
  const [days, setDays] = useState(7);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "qr" | "tools">("overview");
  const [distChartType, setDistChartType] = useState<"bar" | "pie">("bar");

  const ev = useQuery({
    queryKey: ["events", profile.id, days],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: () => fetchEvents(profile.id, days),
  });

  const counts = useQuery({
    queryKey: ["event-counts", profile.id, days],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      try {
        const { getCreatorAnalyticsCounts } = await import("@/lib/public.functions");
        return await getCreatorAnalyticsCounts({ data: { profileId: profile.id, days } });
      } catch {
        const { data, error } = await supabase.rpc("creator_event_counts", {
          _profile: profile.id,
          _days: days,
        });
        if (error) throw error;
        return data as { views: number; clicks: number };
      }
    },
  });

  // Dynamic QR Scan analytics query
  const qrAnalyticsQuery = useQuery({
    queryKey: ["qr-analytics", profile.id, days],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      return getQrAnalytics({
        data: {
          profileId: profile.id,
          days,
          granularity: days === 1 ? "hour" : "day",
        },
      });
    },
  });

  const blocks = useQuery(blocksQuery(profile.id));
  const detailed = useMemo(() => summarize(ev.data ?? [], days), [ev.data, days]);
  // One source of truth for totals: server counts when available, otherwise
  // the event list. Never max() two sources — that inflates and drifts.
  const s = {
    ...detailed,
    views: counts.data?.views ?? detailed.views,
    clicks: counts.data?.clicks ?? detailed.clicks,
  };
  const totalsLoading = counts.isLoading && ev.isLoading;
  const totalsError = counts.isError && ev.isError;

  const qrData = qrAnalyticsQuery.data;
  const totalQrScans = qrData?.totalScans ?? 0;
  const scanClickConversion = scanToClickRate(s.clicks, totalQrScans);

  const links = (blocks.data ?? [])
    .filter((b) => b.type === "link" && b.active)
    .map((b) => ({ b, clicks: s.perBlock.get(b.id) ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks);

  const totalEventsCount = ev.data?.length ?? 0;

  // Real click breakdown by block type computed from actual events + blocks
  const blockTypeBreakdown = useMemo(() => {
    const blockById = new Map((blocks.data ?? []).map((b) => [b.id, b]));
    const countsByType = new Map<string, number>();
    const clickEvents = (ev.data ?? []).filter((e) => e.type === "click");
    for (const e of clickEvents) {
      const block = e.block_id ? blockById.get(e.block_id) : undefined;
      const label = block?.type || "other";
      countsByType.set(label, (countsByType.get(label) ?? 0) + 1);
    }
    const total = clickEvents.length;
    return Array.from(countsByType.entries())
      .map(([type, count]) => ({
        type,
        count,
        percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [ev.data, blocks.data]);

  const realReferrers = useMemo(
    () => (qrData?.referrerDistribution ?? []).filter((r) => r.count > 0),
    [qrData?.referrerDistribution],
  );
  const realDevices = useMemo(
    () => (qrData?.deviceDistribution ?? []).filter((d) => d.count > 0),
    [qrData?.deviceDistribution],
  );
  const realOperatingSystems = useMemo(
    () => (qrData?.osDistribution ?? []).filter((o) => o.count > 0),
    [qrData?.osDistribution],
  );

  // Best time to post / engage analysis (F2)
  const bestTimeAnalysis = useMemo(() => {
    const clickEvents = (ev.data ?? []).filter((e) => e.type === "click");
    if (clickEvents.length < 10) {
      return {
        hasData: false,
        totalClicks: clickEvents.length,
        message: `Not enough data yet (${clickEvents.length}/10 clicks recorded). Once your page reaches at least 10 clicks, your peak engagement hours and optimal posting windows will display here.`,
      };
    }

    const hours = new Array(24).fill(0);
    const daysOfWeek = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const dayCounts = new Array(7).fill(0);

    clickEvents.forEach((e) => {
      const dt = new Date(e.created_at);
      hours[dt.getHours()]++;
      dayCounts[dt.getDay()]++;
    });

    let bestHour = 0;
    let maxHourClicks = 0;
    hours.forEach((cnt, hr) => {
      if (cnt > maxHourClicks) {
        maxHourClicks = cnt;
        bestHour = hr;
      }
    });

    let bestDayIdx = 0;
    let maxDayClicks = 0;
    dayCounts.forEach((cnt, d) => {
      if (cnt > maxDayClicks) {
        maxDayClicks = cnt;
        bestDayIdx = d;
      }
    });

    const formatHour = (h: number) => {
      const ampm = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:00 ${ampm}`;
    };

    return {
      hasData: true,
      totalClicks: clickEvents.length,
      peakHour: `${formatHour(bestHour)} – ${formatHour((bestHour + 1) % 24)}`,
      peakDay: daysOfWeek[bestDayIdx],
      clickConcentration: Math.round((maxHourClicks / clickEvents.length) * 100),
    };
  }, [ev.data]);

  function handleDaysChange(d: number) {
    if (d > 7 && !paid) {
      setCheckoutOpen(true);
      return;
    }
    setDays(d);
  }

  function handleExportScanLogs() {
    if (!paid) {
      setCheckoutOpen(true);
      return;
    }
    const logs = qrData?.scanLogs ?? [];
    if (!logs.length) {
      toast("No scan logs recorded for this timeframe.");
      return;
    }
    downloadCsv(`qrslice-scans-${profile.username}-${days}d.csv`, [
      ["Scan ID", "QR Code Slug", "Timestamp", "Device Type", "Operating System", "Referrer"],
      ...logs.map((l) => [
        l.id,
        l.code,
        l.scannedAt,
        l.deviceType || "Unknown",
        l.os || "Unknown",
        l.referrer || "Direct / Camera Scan",
      ]),
    ]);
    toast.success("Scan log exported to CSV.");
  }

  return (
    <div className="space-y-6">
      {/* Header and date range */}
      <div className="flex flex-col gap-4 border-b-2 border-[#DDD3FF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm font-medium text-[#4B4763]">
            Recorded views, clicks and QR scans. Zero means nothing recorded yet.
          </p>
        </div>
        <div className="flex max-w-full flex-wrap gap-1 rounded-xl border-2 border-[#DDD3FF] bg-white p-1.5 shadow-[2px_2px_0_#E4DEFF]">
          {[1, 7, 14, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={days === d}
              onClick={() => handleDaysChange(d)}
              className={`min-h-11 rounded-lg px-3.5 text-xs font-bold transition ${
                days === d
                  ? "border border-[#17142B] bg-[#5738F5] text-white shadow-[1px_1px_0_#17142B]"
                  : "text-[#4B4763] hover:bg-[#EEEAFE] hover:text-[#17142B]"
              }`}
            >
              {d === 1 ? "Last 24h" : `Last ${d}d`}
              {d > 7 && !paid && (
                <span className="ml-1 text-[10px] text-primary font-bold">Pro</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Unified 4 Metric Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="qs-card min-w-0 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between">
            <p className="label-tiny text-muted-foreground uppercase tracking-wider">
              Total Page Views
            </p>
            <Eye className="h-4 w-4 text-muted-foreground/60" />
          </div>
          <p className="mt-2 break-words text-xl font-bold text-foreground sm:text-2xl">
            {totalsLoading ? "…" : totalsError ? "—" : s.views.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            {days === 1 ? "Visits in the last 24 hours" : `Visits in the last ${days} days`}
          </p>
        </div>

        <div className="qs-card min-w-0 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between">
            <p className="label-tiny text-muted-foreground uppercase tracking-wider">
              Total Link Clicks
            </p>
            <MousePointerClick className="h-4 w-4 text-primary/70" />
          </div>
          <p className="mt-2 break-words text-xl font-bold text-foreground sm:text-2xl">
            {totalsLoading ? "…" : totalsError ? "—" : s.clicks.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            {days === 1 ? "Link taps in the last 24 hours" : `Link taps in the last ${days} days`}
          </p>
        </div>

        <div className="qs-card min-w-0 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between">
            <p className="label-tiny text-muted-foreground uppercase tracking-wider">
              QR Camera Scans
            </p>
            <QrCode className="h-4 w-4 text-[#5738F5]" />
          </div>
          <p className="mt-2 break-words text-xl font-bold text-foreground sm:text-2xl">
            {qrAnalyticsQuery.isLoading
              ? "…"
              : qrAnalyticsQuery.isError
                ? "—"
                : totalQrScans.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            {days === 1
              ? "Camera scans in the last 24 hours"
              : `Camera scans in the last ${days} days`}
          </p>
        </div>

        <div className="qs-card min-w-0 rounded-2xl border-2 border-[#DDD3FF] bg-white p-4 shadow-[3px_3px_0_#E4DEFF] sm:p-5">
          <div className="flex items-center justify-between">
            <p className="label-tiny text-muted-foreground uppercase tracking-wider">
              Scan-to-Click Rate
            </p>
            <TrendingUp className="h-4 w-4 text-[#5738F5]" />
          </div>
          <p className="mt-2 break-words text-xl font-bold text-foreground sm:text-2xl">
            {totalsLoading || qrAnalyticsQuery.isLoading
              ? "…"
              : totalsError || qrAnalyticsQuery.isError
                ? "—"
                : scanClickConversion}
          </p>
          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
            Link clicks per QR scan in this range
          </p>
        </div>
      </div>

      {/* Analytics Tabs: Overview & Bio Link Traffic vs Dedicated QR Scans */}
      <div
        className="flex border-b border-border overflow-x-auto no-scrollbar"
        role="tablist"
        aria-label="Analytics sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition ${
            activeTab === "overview"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Eye className="h-4 w-4" />
          Bio Link Traffic
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "qr"}
          onClick={() => setActiveTab("qr")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition ${
            activeTab === "qr"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <QrCode className="h-4 w-4" />
          QR Camera Scans
          {totalQrScans > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              {totalQrScans}
            </span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tools"}
          onClick={() => setActiveTab("tools")}
          className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold outline-none transition focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
            activeTab === "tools"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Wrench className="h-4 w-4" />
          Free Tools
        </button>
      </div>

      {/* Tab 1: Bio Link Traffic */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {(paid ? ev.isLoading : counts.isLoading) ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          ) : totalsError ? (
            <Card>
              <p className="text-destructive">
                Couldn't load analytics. Check your connection and try again.
              </p>
              <Button
                variant="outline"
                className="mt-3"
                onClick={() => {
                  ev.refetch();
                  counts.refetch();
                }}
              >
                Try again
              </Button>
            </Card>
          ) : s.views === 0 && s.clicks === 0 ? (
            <Card>
              <div className="py-8 text-center space-y-3">
                <p className="text-sm font-bold text-foreground">
                  0 events — No traffic recorded yet
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Share your page link or print your QR code to start recording real visitor views
                  and link clicks.
                </p>
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(publicUrl(profile.username));
                      toast("Link copied");
                    } catch {
                      toast.error("Could not copy link.");
                    }
                  }}
                >
                  Copy link
                </Button>
              </div>
            </Card>
          ) : (
            <>
              <Card
                title="Daily views and clicks"
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!paid) {
                        toast.info("CSV export is a Pro feature.");
                        setCheckoutOpen(true);
                        return;
                      }
                      downloadCsv(`qrslice-${profile.username}-${days}d.csv`, [
                        ["date", "views", "clicks"],
                        ...s.daily.map((r) => [r.day, r.views, r.clicks]),
                      ]);
                    }}
                  >
                    <Download className="h-4 w-4" />
                    Download CSV{!paid && <ProBadge asSpan />}
                  </Button>
                }
              >
                <div className="h-64 w-full min-w-0">
                  <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                    <LazyDailyTrafficChart
                      data={s.daily.map((r) => ({ ...r, label: r.day.slice(5) }))}
                    />
                  </Suspense>
                </div>
              </Card>

              <Card title="Links">
                {blocks.isError ? (
                  <p className="text-sm font-semibold text-[#6B6584]">
                    Couldn&rsquo;t load your links.{" "}
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center px-2 font-bold text-[#4328D9] underline"
                      onClick={() => blocks.refetch()}
                    >
                      Try again
                    </button>
                  </p>
                ) : !links.length ? (
                  <p className="text-muted-foreground">No active links yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm">
                      <thead>
                        <tr className="text-left text-muted-foreground text-xs uppercase tracking-wider font-bold border-b border-border">
                          <th className="py-2.5 pr-3">Title</th>
                          <th className="pr-3">URL</th>
                          <th className="pr-3 text-right">Clicks</th>
                          <th className="pr-3 text-right">CTR</th>
                          <th className="text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {links.map(({ b, clicks }) => (
                          <tr key={b.id} className="border-t border-border">
                            <td className="py-2.5 pr-3 font-semibold">{b.title}</td>
                            <td className="max-w-[200px] truncate pr-3 text-muted-foreground text-xs font-mono">
                              {b.url}
                            </td>
                            <td className="pr-3 text-right font-bold text-foreground">{clicks}</td>
                            <td className="pr-3 text-right font-semibold text-[#4328D9]">
                              {s.views > 0 ? `${((clicks / s.views) * 100).toFixed(1)}%` : "0.0%"}
                            </td>
                            <td className="text-right text-muted-foreground">
                              {s.clicks ? `${((clicks / s.clicks) * 100).toFixed(1)}%` : "0.0%"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              {/* Best Time to Post & Engage Card (F2) */}
              <Card
                title="Best Time to Post & Engage"
                desc="Optimal hours and days when your audience is most likely to click your links."
              >
                {bestTimeAnalysis.hasData ? (
                  <div className="grid gap-4 sm:grid-cols-3 py-2">
                    <div className="rounded-2xl border border-border bg-pale/40 p-4 space-y-1">
                      <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider">
                        <Clock className="h-4 w-4" />
                        <span>Peak Hour</span>
                      </div>
                      <p className="text-xl font-bold text-foreground mt-1">
                        {bestTimeAnalysis.peakHour}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Highest click volume observed during this window
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-pale/40 p-4 space-y-1">
                      <div className="flex items-center gap-2 text-[#4328D9] text-xs font-bold uppercase tracking-wider">
                        <CalendarDays className="h-4 w-4" />
                        <span>Top Day of Week</span>
                      </div>
                      <p className="text-xl font-bold text-foreground mt-1">
                        {bestTimeAnalysis.peakDay}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Most receptive audience engagement day
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-pale/40 p-4 space-y-1">
                      <div className="flex items-center gap-2 text-[#5738F5] text-xs font-bold uppercase tracking-wider">
                        <TrendingUp className="h-4 w-4" />
                        <span>Peak Intensity</span>
                      </div>
                      <p className="text-xl font-bold text-foreground mt-1">
                        {bestTimeAnalysis.clickConcentration}%
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Of total clicks concentrated at peak
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 px-4 rounded-xl border border-dashed border-border bg-pale/30 text-center space-y-2">
                    <Clock className="h-8 w-8 text-muted-foreground/60 mx-auto mb-1" />
                    <p className="text-sm font-bold text-foreground">Not enough data yet</p>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      {bestTimeAnalysis.message}
                    </p>
                  </div>
                )}
              </Card>

              {/* Traffic Sources & Devices Breakdown (Real Aggregations Only) */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Card title="Top Referrers" desc="Where recorded visits came from.">
                  {realReferrers.length > 0 ? (
                    <div className="space-y-2 py-2">
                      {realReferrers.map((ref) => (
                        <div
                          key={ref.name}
                          className="flex items-center justify-between gap-2 rounded-lg bg-pale p-2.5 text-xs"
                        >
                          <span className="font-semibold text-foreground truncate" title={ref.name}>
                            {ref.name}
                          </span>
                          <span className="font-mono font-bold text-muted-foreground shrink-0">
                            {ref.count} {ref.count === 1 ? "event" : "events"} ({ref.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 px-3 rounded-xl border border-dashed border-border bg-pale/30 text-center space-y-1.5">
                      <Compass className="h-6 w-6 text-muted-foreground/50 mx-auto" />
                      <p className="text-xs font-bold text-foreground">
                        No referrer data recorded yet.
                      </p>
                      <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                        "Referrer channels appear here once visitors scan your tracked dynamic QR
                        codes."
                      </p>
                    </div>
                  )}
                </Card>

                <Card title="Devices & Operating Systems" desc="Devices used by recorded visitors.">
                  {realDevices.length > 0 || realOperatingSystems.length > 0 ? (
                    <div className="space-y-2 py-2">
                      {realDevices.map((dev) => (
                        <div
                          key={dev.name}
                          className="flex items-center justify-between gap-2 rounded-lg bg-pale p-2.5 text-xs"
                        >
                          <span className="font-semibold text-foreground capitalize">
                            {dev.name}
                          </span>
                          <span className="font-mono font-bold text-muted-foreground shrink-0">
                            {dev.count} {dev.count === 1 ? "event" : "events"} ({dev.percentage}%)
                          </span>
                        </div>
                      ))}
                      {realOperatingSystems.slice(0, 3).map((os) => (
                        <div
                          key={os.name}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5 text-xs"
                        >
                          <span className="font-semibold text-foreground">{os.name}</span>
                          <span className="font-mono font-bold text-muted-foreground shrink-0">
                            {os.count} ({os.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 px-3 rounded-xl border border-dashed border-border bg-pale/30 text-center space-y-1.5">
                      <Smartphone className="h-6 w-6 text-muted-foreground/50 mx-auto" />
                      <p className="text-xs font-bold text-foreground">
                        No device data recorded yet.
                      </p>
                      <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                        "Device and OS counts populate automatically when dynamic QR scans are
                        recorded."
                      </p>
                    </div>
                  )}
                </Card>
              </div>

              {/* Activity by Block Type & Geographic Reach (Honest Real Data / Privacy State) */}
              <Card
                title="Geographic Reach & Event Breakdown"
                desc="Real click distribution across your blocks. Location is not collected."
              >
                <div className="grid gap-4 sm:grid-cols-2 py-2">
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                      Clicks by Block Type ({totalEventsCount} events total)
                    </span>
                    {blockTypeBreakdown.length > 0 ? (
                      blockTypeBreakdown.map((item) => (
                        <div
                          key={item.type}
                          className="flex items-center justify-between rounded-xl border border-border bg-card p-2.5 text-xs"
                        >
                          <span className="font-semibold text-foreground capitalize">
                            {item.type.replace(/_/g, " ")}
                          </span>
                          <span className="font-mono font-bold text-muted-foreground">
                            {item.count} {item.count === 1 ? "click" : "clicks"} ({item.percentage}
                            %)
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-border bg-pale/30 p-4 text-center text-xs text-muted-foreground">
                        0 click events recorded in this timeframe.
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                      Geographic Reach
                    </span>
                    <div className="rounded-xl border border-dashed border-border bg-pale/30 p-5 text-center space-y-1.5">
                      <Globe className="h-6 w-6 text-muted-foreground/50 mx-auto" />
                      <p className="text-xs font-bold text-foreground">Location is not collected</p>
                      <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                        By design: QRslice does not store city or country location for profile
                        events, so there is nothing to show here. This is not missing data.
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Dedicated QR Camera Scans */}
      {activeTab === "qr" && (
        <div className="space-y-6">
          {qrAnalyticsQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
          ) : qrAnalyticsQuery.isError ? (
            <Card>
              <p className="font-bold text-[#17142B]">Couldn&rsquo;t load QR scan analytics</p>
              <p className="mt-1 text-sm font-medium text-[#6B6584]">
                Scans are still being recorded — this is only a dashboard loading problem.
              </p>
              <Button
                variant="outline"
                className="mt-3 rounded-full font-bold"
                onClick={() => qrAnalyticsQuery.refetch()}
              >
                Try again
              </Button>
            </Card>
          ) : (
            <>
              {/* 1. Scan Activity Timeline */}
              <Card
                title="QR Scan Activity Timeline"
                desc={`Camera scans recorded over the last ${qrData?.timeframeDays ?? 7} days.`}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportScanLogs}
                    className="gap-1.5 font-semibold"
                  >
                    <Download className="h-4 w-4" />
                    Export Scan Logs (CSV)
                    {!paid && <span className="label-tiny text-primary">Pro</span>}
                  </Button>
                }
              >
                {(qrData?.timeline?.length ?? 0) === 0 || totalQrScans === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No scans recorded yet. Create a dynamic QR code to see scan analytics.
                  </p>
                ) : (
                  <div className="h-64 w-full min-w-0">
                    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                      <LazyQrTimelineChart data={qrData?.timeline ?? []} days={days} />
                    </Suspense>
                  </div>
                )}
              </Card>

              {/* 2. Device & OS Distribution */}
              <Card
                title="Device & Operating System Distribution"
                desc="Breakdown of scanning devices across iOS, Android, and Desktop environments."
                action={
                  paid ? (
                    <div className="flex gap-1 rounded-lg border border-border bg-pale p-0.5">
                      <button
                        type="button"
                        onClick={() => setDistChartType("bar")}
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                          distChartType === "bar"
                            ? "bg-card text-foreground shadow-2xs font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <BarChart2 className="h-3 w-3" /> Bar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDistChartType("pie")}
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                          distChartType === "pie"
                            ? "bg-card text-foreground shadow-2xs font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <PieIcon className="h-3 w-3" /> Pie
                      </button>
                    </div>
                  ) : undefined
                }
              >
                {paid ? (
                  <div className="grid gap-6 md:grid-cols-2 items-center">
                    {/* OS Chart */}
                    <div className="space-y-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                        Operating Systems
                      </span>
                      <div className="h-52 w-full min-w-0">
                        <Suspense fallback={<Skeleton className="h-52 w-full rounded-xl" />}>
                          <LazyOsDistributionChart
                            data={qrData?.osDistribution ?? []}
                            chartType={distChartType}
                          />
                        </Suspense>
                      </div>
                    </div>

                    {/* Device Category List & Referrers */}
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                          Device Category
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {(qrData?.deviceDistribution ?? []).map((dev) => (
                            <div
                              key={dev.name}
                              className="flex items-center justify-between rounded-xl border border-border bg-card p-3"
                            >
                              <span className="text-xs font-semibold capitalize text-foreground">
                                {dev.name}
                              </span>
                              <span className="text-xs font-mono font-bold text-muted-foreground">
                                {dev.count} ({dev.percentage}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                          Scan Source / Channels
                        </span>
                        <div className="space-y-1.5">
                          {(qrData?.referrerDistribution ?? []).slice(0, 4).map((ref) => (
                            <div
                              key={ref.name}
                              className="flex items-center justify-between rounded-lg bg-pale p-2 text-xs"
                            >
                              <span className="font-medium text-foreground truncate max-w-[200px]">
                                {ref.name}
                              </span>
                              <span className="font-mono font-bold text-muted-foreground">
                                {ref.count} scans ({ref.percentage}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
                    <Smartphone className="h-8 w-8 text-muted-foreground/40 mb-1" />
                    <p className="font-semibold text-foreground text-sm">
                      Device & Operating System breakdowns are part of Pro.
                    </p>
                    <p className="text-xs max-w-sm">
                      See iOS vs Android distribution, desktop visits, and referrer channels with
                      Pro.
                    </p>
                    <ProBadge />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCheckoutOpen(true)}
                      className="mt-1 font-bold"
                    >
                      Upgrade to Pro
                    </Button>
                  </div>
                )}
              </Card>

              {/* 3. Top Performing Dynamic QR Codes Table */}
              <Card
                title="Top Performing Dynamic QR Codes"
                desc="Ranking of dynamic codes by total camera scans and scanner reach."
              >
                {!qrData?.perQrStats?.length ? (
                  <div className="py-8 text-center text-muted-foreground text-xs">
                    No dynamic QR codes found. Create one in the{" "}
                    <a href="/dashboard/qr" className="font-bold text-primary underline">
                      QR codes
                    </a>{" "}
                    to begin tracking individual print performance.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm">
                      <thead>
                        <tr className="text-left text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                          <th className="py-2.5 pr-3">QR Name & Link</th>
                          <th className="pr-3">Destination</th>
                          <th className="pr-3 text-right">Total Scans</th>
                          <th className="pr-3 text-right">Unique</th>
                          <th className="text-right">Last Scanned</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qrData.perQrStats.map((item) => (
                          <tr
                            key={item.code}
                            className="border-b border-border/60 hover:bg-pale/30 transition"
                          >
                            <td className="py-3 pr-3">
                              <p className="font-bold text-foreground">{item.title}</p>
                              <a
                                href={`/r/${item.code}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-xs text-primary hover:underline inline-flex items-center gap-1"
                              >
                                /r/{item.code}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </td>
                            <td className="max-w-[200px] truncate pr-3 text-xs text-muted-foreground font-mono">
                              {item.destinationUrl || "—"}
                            </td>
                            <td className="pr-3 text-right font-mono font-bold text-foreground">
                              {item.totalScans}
                            </td>
                            <td className="pr-3 text-right font-mono text-muted-foreground">
                              {item.uniqueScanners}
                            </td>
                            <td className="text-right text-xs text-muted-foreground">
                              {formatRelativeTime(item.lastScannedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* Free Tools tab */}
      {activeTab === "tools" && <FreeToolsAnalytics />}

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan="pro"
        profileId={profile.id}
      />
    </div>
  );
}
