import type { Campaign, DynamicQr } from "@/lib/types";

export interface CampaignUtmParams {
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
}

export interface CampaignWithMetrics extends Campaign {
  qrCount: number;
  totalScans: number;
  activeQrCount: number;
}

/**
 * Generates a URL-friendly slug from a campaign name.
 */
export function generateCampaignSlug(name: string): string {
  const sanitized = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return sanitized || `campaign-${Date.now().toString(36)}`;
}

/**
 * Injects campaign UTM parameters into a destination URL.
 * Preserves existing URL parameters and hash fragments.
 */
export function injectUtmParameters(
  destinationUrl: string,
  campaign?: CampaignUtmParams | null,
): string {
  if (!destinationUrl || typeof destinationUrl !== "string") {
    return destinationUrl ?? "";
  }
  const trimmed = destinationUrl.trim();
  if (!campaign) {
    return trimmed;
  }

  const isProtocolRelative = trimmed.startsWith("//");
  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//i.test(trimmed);
  const normalizedUrl = hasScheme
    ? trimmed
    : isProtocolRelative
      ? `https:${trimmed}`
      : `https://${trimmed}`;

  try {
    const parsed = new URL(normalizedUrl);

    if (campaign.utm_source?.trim()) {
      parsed.searchParams.set("utm_source", campaign.utm_source.trim());
    }
    if (campaign.utm_medium?.trim()) {
      parsed.searchParams.set("utm_medium", campaign.utm_medium.trim());
    }
    if (campaign.utm_campaign?.trim()) {
      parsed.searchParams.set("utm_campaign", campaign.utm_campaign.trim());
    }
    if (campaign.utm_term?.trim()) {
      parsed.searchParams.set("utm_term", campaign.utm_term.trim());
    }
    if (campaign.utm_content?.trim()) {
      parsed.searchParams.set("utm_content", campaign.utm_content.trim());
    }

    if (hasScheme) {
      return parsed.toString();
    }
    if (isProtocolRelative) {
      return parsed.toString().replace(/^https?:/, "");
    }
    // Return without prepended https:// if user passed a schemeless URL
    return parsed.toString().replace(/^https?:\/\//, "");
  } catch {
    // Robust fallback query append preserving multiple hash fragments & queries
    const firstHashIdx = trimmed.indexOf("#");
    const baseAndQuery = firstHashIdx === -1 ? trimmed : trimmed.slice(0, firstHashIdx);
    const hash = firstHashIdx === -1 ? "" : trimmed.slice(firstHashIdx + 1);

    const firstQIdx = baseAndQuery.indexOf("?");
    const base = firstQIdx === -1 ? baseAndQuery : baseAndQuery.slice(0, firstQIdx);
    const queryString = firstQIdx === -1 ? "" : baseAndQuery.slice(firstQIdx + 1);

    const params = new URLSearchParams(queryString || "");

    if (campaign.utm_source?.trim()) params.set("utm_source", campaign.utm_source.trim());
    if (campaign.utm_medium?.trim()) params.set("utm_medium", campaign.utm_medium.trim());
    if (campaign.utm_campaign?.trim()) params.set("utm_campaign", campaign.utm_campaign.trim());
    if (campaign.utm_term?.trim()) params.set("utm_term", campaign.utm_term.trim());
    if (campaign.utm_content?.trim()) params.set("utm_content", campaign.utm_content.trim());

    const qs = params.toString();
    const queryPart = qs ? `?${qs}` : "";
    const hashPart = hash ? `#${hash}` : "";
    return `${base}${queryPart}${hashPart}`;
  }
}

/**
 * Calculates aggregated scan totals and QR count for a single campaign.
 */
export function aggregateCampaignMetrics(
  campaign: Campaign,
  dynamicQrs: Array<{
    id: string;
    campaign_id?: string | null;
    total_scans?: number;
    is_active?: boolean;
  }>,
): { qrCount: number; totalScans: number; activeQrCount: number } {
  const matchingQrs = dynamicQrs.filter((qr) => qr.campaign_id === campaign.id);
  const totalScans = matchingQrs.reduce((acc, qr) => acc + (qr.total_scans || 0), 0);
  const activeQrCount = matchingQrs.filter((qr) => qr.is_active !== false).length;

  return {
    qrCount: matchingQrs.length,
    totalScans,
    activeQrCount,
  };
}

/**
 * Calculates metrics across all campaigns and attached dynamic QRs.
 */
export function calculateCampaignAggregations(
  campaigns: Campaign[],
  dynamicQrs: Array<{
    id: string;
    campaign_id?: string | null;
    total_scans?: number;
    is_active?: boolean;
  }>,
): CampaignWithMetrics[] {
  return campaigns.map((campaign) => {
    const metrics = aggregateCampaignMetrics(campaign, dynamicQrs);
    return {
      ...campaign,
      ...metrics,
    };
  });
}
