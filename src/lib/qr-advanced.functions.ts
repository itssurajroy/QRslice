/**
 * Server functions for Dynamic QR Phases 2-5 settings (columns from migrations 0024-0027).
 * Owner-scoped via requireSupabaseAuth + owner_profile_id verification.
 * Never returns password_hash to the client.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { evaluateAndResolveQr, verifySaltedSha256Password } from "./qr-runtime-resolver";
import { isSafeHttpUrl } from "./qr-bulk-csv";
import { isValidGa4Id, isValidMetaPixelId } from "./qr-tracking";
import type { QrRedirectRules } from "./qr-targeting";

const untyped = (c: unknown) => c as any;

async function hashPasswordSalted(password: string): Promise<string> {
  const saltArr = new Uint8Array(16);
  crypto.getRandomValues(saltArr);
  const salt = Array.from(saltArr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${salt}:${hash}`;
}

export interface QrAdvancedSettingsPayload {
  id: string;
  profileId: string;
  folder?: string;
  tags?: string[];
  password?: string;
  clearPassword?: boolean;
  oneTime?: boolean;
  expiresAt?: string | null;
  maxScans?: number | null;
  scanAlertEmailEnabled?: boolean;
  redirectRules?: QrRedirectRules;
  ga4MeasurementId?: string;
  metaPixelId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export const getQrAdvancedSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { id: string; profileId: string }) => ({
    id: String(raw?.id ?? "").trim(),
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: row, error } = await untyped(supabase)
      .from("qr_assignments")
      .select(
        "id, code, label, folder, tags, password_hash, one_time, expires_at, max_scans, scan_alert_email_enabled, redirect_rules, ga4_measurement_id, meta_pixel_id, utm_source, utm_medium, utm_campaign",
      )
      .eq("id", data.id)
      .eq("owner_profile_id", data.profileId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("QR code not found or access denied.");
    return {
      id: row.id as string,
      code: row.code as string,
      label: (row.label ?? "") as string,
      folder: (row.folder ?? "") as string,
      tags: (row.tags ?? []) as string[],
      hasPassword: Boolean(row.password_hash),
      oneTime: Boolean(row.one_time),
      expiresAt: (row.expires_at ?? "") as string,
      maxScans: row.max_scans as number | null,
      scanAlertEmailEnabled: Boolean(row.scan_alert_email_enabled),
      redirectRules: (row.redirect_rules ?? {}) as QrRedirectRules,
      ga4MeasurementId: (row.ga4_measurement_id ?? "") as string,
      metaPixelId: (row.meta_pixel_id ?? "") as string,
      utmSource: (row.utm_source ?? "") as string,
      utmMedium: (row.utm_medium ?? "") as string,
      utmCampaign: (row.utm_campaign ?? "") as string,
    };
  });

export const updateQrAdvancedSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: QrAdvancedSettingsPayload) => {
    const id = String(raw?.id ?? "").trim();
    const profileId = String(raw?.profileId ?? "").trim();
    if (!id || !profileId) throw new Error("Missing QR id or profile id.");

    const ga4 = String(raw?.ga4MeasurementId ?? "").trim();
    if (ga4 && !isValidGa4Id(ga4)) throw new Error("Invalid GA4 Measurement ID (expected G-...).");

    const pixel = String(raw?.metaPixelId ?? "").trim();
    if (pixel && !isValidMetaPixelId(pixel)) {
      throw new Error("Invalid Meta Pixel ID (expected 10-20 digits).");
    }

    const rules: QrRedirectRules = {};
    if (raw?.redirectRules?.mobileUrl?.trim()) {
      if (!isSafeHttpUrl(raw.redirectRules.mobileUrl)) {
        throw new Error("Mobile URL must be a public http/https URL.");
      }
      rules.mobileUrl = raw.redirectRules.mobileUrl.trim();
    }
    if (raw?.redirectRules?.desktopUrl?.trim()) {
      if (!isSafeHttpUrl(raw.redirectRules.desktopUrl)) {
        throw new Error("Desktop URL must be a public http/https URL.");
      }
      rules.desktopUrl = raw.redirectRules.desktopUrl.trim();
    }

    return {
      ...raw,
      id,
      profileId,
      ga4MeasurementId: ga4 || null,
      metaPixelId: pixel || null,
      redirectRules: rules,
      maxScans:
        typeof raw?.maxScans === "number" && raw.maxScans > 0 ? Math.floor(raw.maxScans) : null,
    };
  })
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const patch: Record<string, unknown> = {
      folder: data.folder?.trim() || null,
      tags: (data.tags ?? []).map((t) => t.trim()).filter(Boolean),
      one_time: Boolean(data.oneTime),
      expires_at: data.expiresAt ? new Date(data.expiresAt).toISOString() : null,
      max_scans: data.maxScans,
      scan_alert_email_enabled: Boolean(data.scanAlertEmailEnabled),
      redirect_rules: data.redirectRules,
      ga4_measurement_id: data.ga4MeasurementId,
      meta_pixel_id: data.metaPixelId,
      utm_source: data.utmSource?.trim() || null,
      utm_medium: data.utmMedium?.trim() || null,
      utm_campaign: data.utmCampaign?.trim() || null,
    };
    if (data.clearPassword) {
      patch["password_hash"] = null;
    } else if (data.password?.trim()) {
      patch["password_hash"] = await hashPasswordSalted(data.password.trim());
    }

    const { error } = await untyped(supabase)
      .from("qr_assignments")
      .update(patch)
      .eq("id", data.id)
      .eq("owner_profile_id", data.profileId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Public password gate resolver for protected /r/$code dynamic QR links.
 * Verifies salted SHA-256 password hash, evaluates expiry/one-time/scan-limit,
 * applies redirect_rules + UTM params, and returns only a validated public URL.
 */
export const unlockProtectedQr = createServerFn({ method: "POST" })
  .inputValidator(
    (raw: { code: string; password: string; isMobile?: boolean; country?: string }) => ({
      code: String(raw?.code ?? "")
        .trim()
        .toUpperCase()
        .slice(0, 64),
      password: String(raw?.password ?? ""),
      isMobile: raw?.isMobile,
      country: raw?.country,
    }),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = untyped(supabaseAdmin);
    const { data: row, error } = await db
      .from("qr_assignments")
      .select(
        "id, destination_url, status, password_hash, one_time, expires_at, max_scans, scans_count, redirect_rules, utm_source, utm_medium, utm_campaign",
      )
      .eq("code", data.code)
      .maybeSingle();
    if (error || !row) return { allowed: false as const, reason: "inactive" as const };

    const verified = await verifySaltedSha256Password(data.password, row.password_hash);
    if (!verified) {
      return { allowed: false as const, reason: "password_required" as const };
    }

    const result = evaluateAndResolveQr(
      {
        isActive: row.status === "active",
        passwordHash: row.password_hash,
        oneTime: Boolean(row.one_time),
        expiresAt: row.expires_at,
        maxScans: row.max_scans,
        scanCount: Number(row.scans_count ?? 0),
        defaultDestination: String(row.destination_url ?? ""),
        redirectRules: row.redirect_rules,
        utm: {
          source: row.utm_source ?? undefined,
          medium: row.utm_medium ?? undefined,
          campaign: row.utm_campaign ?? undefined,
        },
      },
      { passwordVerified: true, isMobile: data.isMobile, country: data.country },
    );
    return result;
  });
