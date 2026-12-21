import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ALL_TOOLS, type ToolSlug } from "@/lib/tools-catalog";

/**
 * Free-tools analytics for signed-in users (20 Dec 2026).
 *
 * Privacy contract: an event stores ONLY the tool slug, the event type,
 * the signed-in user's id and a timestamp. QR payload contents are never
 * sent or stored - no URLs, UPI IDs, WiFi passwords, vCard fields, bio
 * text, invoice data or scanned content. Signed-out visitors are not
 * tracked at all: no fingerprinting and no anonymous events. Tracking is
 * fire-and-forget; a failure (for example migrations 0013/0014 not applied yet)
 * never breaks the tool the user is using, and it never grants premium.
 */

/**
 * Derived from the central tools catalog (src/lib/tools-catalog.ts), so
 * new tools appear in analytics automatically. The dashboard Free Tools
 * breakdown maps over this list.
 */
export const FREE_TOOLS: ReadonlyArray<{ slug: ToolSlug; name: string; href: string }> =
  ALL_TOOLS.map((tool) => ({ slug: tool.slug, name: tool.name, href: tool.href }));

export type { ToolSlug };

export type ToolEventType =
  | "open"
  | "generate"
  | "download_png"
  | "download_svg"
  | "download"
  | "copy"
  | "scan"
  | "calculate"
  | "export";

export const TOOL_EVENT_LABELS: Record<ToolEventType, string> = {
  open: "Opened",
  generate: "Generated",
  download_png: "Downloaded PNG",
  download_svg: "Downloaded SVG",
  download: "Downloaded file",
  copy: "Copied",
  scan: "Scanned a QR code",
  calculate: "Calculated",
  export: "Exported / printed",
};

export function toolName(slug: string): string {
  return FREE_TOOLS.find((t) => t.slug === slug)?.name ?? slug;
}

// The tool_usage_events table ships in migration 0013, so it is not in the
// generated Database types yet. This narrow local shape keeps the calls
// typed without regenerating types by hand.
interface ToolUsageClient {
  auth: {
    getSession: () => Promise<{
      data: { session: { user: { id: string } } | null };
    }>;
  };
  from: (table: "tool_usage_events") => {
    insert: (row: {
      user_id: string;
      tool_slug: ToolSlug;
      event_type: ToolEventType;
    }) => Promise<{ error: unknown }>;
  };
  rpc: (fn: "tool_usage_summary") => Promise<{ data: unknown; error: { message?: string } | null }>;
}

const client = supabase as unknown as ToolUsageClient;

// "open" counts once per tool per page load. "generate" and "calculate"
// are throttled so live-typing tools never write an event per keystroke.
// Explicit clicks (download, copy, scan, export) always count.
const openedThisLoad = new Set<ToolSlug>();
const lastThrottledAt = new Map<string, number>();
const THROTTLE_MS = 30_000;

/** Record one tool event for the signed-in user. No-op when signed out. */
export function trackToolEvent(toolSlug: ToolSlug, eventType: ToolEventType): void {
  if (typeof window === "undefined") return;
  if (eventType === "open") {
    if (openedThisLoad.has(toolSlug)) return;
    openedThisLoad.add(toolSlug);
  }
  if (eventType === "generate" || eventType === "calculate") {
    const key = `${toolSlug}:${eventType}`;
    const now = Date.now();
    if (now - (lastThrottledAt.get(key) ?? 0) < THROTTLE_MS) return;
    lastThrottledAt.set(key, now);
  }
  void (async () => {
    try {
      const { data } = await client.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return; // Signed out: tools work, nothing is tracked.
      // RLS also enforces user_id = auth.uid(), so a stale local session
      // can never write an event for somebody else.
      await client
        .from("tool_usage_events")
        .insert({ user_id: userId, tool_slug: toolSlug, event_type: eventType });
    } catch {
      // Fire-and-forget by design: analytics must never break a free tool.
    }
  })();
}

/** Count one "open" event when a tool page mounts (signed-in users only). */
export function useToolOpen(toolSlug: ToolSlug): void {
  useEffect(() => {
    trackToolEvent(toolSlug, "open");
  }, [toolSlug]);
}

export interface ToolUsagePerTool {
  tool_slug: string;
  total: number;
  downloads: number;
  last_used_at: string | null;
}

export interface ToolUsageRecent {
  tool_slug: string;
  event_type: ToolEventType;
  created_at: string;
}

export interface ToolUsageSummary {
  total: number;
  downloads: number;
  last7: number;
  last30: number;
  perTool: ToolUsagePerTool[];
  recent: ToolUsageRecent[];
  daily: Array<{ day: string; count: number }>;
}

/**
 * Load the signed-in user's own tool-usage summary (migration 0013 RPC).
 * Throws on failure so the dashboard can show an honest error + retry
 * instead of fake zeros.
 */
export async function fetchToolUsageSummary(): Promise<ToolUsageSummary> {
  const { data, error } = await client.rpc("tool_usage_summary");
  if (error) throw new Error(error.message ?? "Could not load tool analytics.");
  const raw = (data ?? {}) as Partial<ToolUsageSummary>;
  return {
    total: raw.total ?? 0,
    downloads: raw.downloads ?? 0,
    last7: raw.last7 ?? 0,
    last30: raw.last30 ?? 0,
    perTool: raw.perTool ?? [],
    recent: raw.recent ?? [],
    daily: raw.daily ?? [],
  };
}
