/**
 * Phase 5: UTM URL builder + strict GA4 / Meta Pixel ID validators (paid plans).
 */
export const GA4_ID_RE = /^G-[A-Z0-9]{6,14}$/;
export const META_PIXEL_ID_RE = /^\d{10,20}$/;

export function isValidGa4Id(id: string): boolean {
  return GA4_ID_RE.test(id.trim());
}

export function isValidMetaPixelId(id: string): boolean {
  return META_PIXEL_ID_RE.test(id.trim());
}

export function appendUtmParams(
  rawUrl: string,
  utm: { source?: string; medium?: string; campaign?: string },
): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return rawUrl;
    if (utm.source?.trim()) parsed.searchParams.set("utm_source", utm.source.trim());
    if (utm.medium?.trim()) parsed.searchParams.set("utm_medium", utm.medium.trim());
    if (utm.campaign?.trim()) parsed.searchParams.set("utm_campaign", utm.campaign.trim());
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
