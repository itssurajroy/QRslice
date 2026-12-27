import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAal2, requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { redisRateLimit } from "./redis";

async function getAdminClientIfConfigured() {
  const { hasSupabaseAdminConfig, supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  return hasSupabaseAdminConfig() ? supabaseAdmin : null;
}

export interface LiveLeaderboardRow {
  id: string;
  username: string;
  displayName: string;
  followers: number;
  scans: number;
  verificationTier: "none" | "blue" | "gold";
  verifiedReason: string | null;
}

/**
 * Public leaderboard backed by real Supabase profiles, follows, and scan events.
 * Never returns fake counts or inactive profiles.
 */
export const getLeaderboardFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<LiveLeaderboardRow[]> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) return [];

    const { data: profiles, error } = await admin
      .from("profiles")
      .select("id, username, display_name, verification_tier, verified_reason" as "*")
      .eq("active", true)
      .limit(50);

    if (error || !profiles || profiles.length === 0) return [];

    const rows = profiles as unknown as Array<Record<string, unknown>>;
    const profileIds = rows
      .map((p) => (typeof p.id === "string" ? p.id : ""))
      .filter((id) => id.length > 0);
    if (profileIds.length === 0) return [];

    const [{ data: followRows }, { data: qrRows }] = await Promise.all([
      admin
        .from("follows" as "profiles")
        .select("profile_id" as "*")
        .in("profile_id" as "id", profileIds)
        .limit(5000),
      admin
        .from("dynamic_qrs")
        .select("profile_id, scan_count" as "*")
        .in("profile_id" as "id", profileIds)
        .limit(5000),
    ]);

    const followerCounts = new Map<string, number>();
    if (Array.isArray(followRows)) {
      for (const f of followRows as unknown as Array<Record<string, unknown>>) {
        const pid = typeof f.profile_id === "string" ? f.profile_id : null;
        if (pid) followerCounts.set(pid, (followerCounts.get(pid) ?? 0) + 1);
      }
    }

    const scanCounts = new Map<string, number>();
    if (Array.isArray(qrRows)) {
      for (const q of qrRows as unknown as Array<Record<string, unknown>>) {
        const pid = typeof q.profile_id === "string" ? q.profile_id : null;
        const sc = typeof q.scan_count === "number" ? q.scan_count : 0;
        if (pid) scanCounts.set(pid, (scanCounts.get(pid) ?? 0) + sc);
      }
    }

    return rows
      .map((p) => {
        const id = typeof p.id === "string" ? p.id : "";
        const rawTier = p.verification_tier;
        const tier: "none" | "blue" | "gold" =
          rawTier === "gold" || rawTier === "blue" ? rawTier : "none";
        return {
          id,
          username: typeof p.username === "string" ? p.username : "",
          displayName:
            typeof p.display_name === "string" && p.display_name.trim()
              ? p.display_name.trim()
              : `@${typeof p.username === "string" ? p.username : ""}`,
          followers: followerCounts.get(id) ?? 0,
          scans: scanCounts.get(id) ?? 0,
          verificationTier: tier,
          verifiedReason: typeof p.verified_reason === "string" ? p.verified_reason : null,
        };
      })
      .filter((r) => r.username.length > 0)
      .sort(
        (a, b) =>
          b.followers - a.followers || b.scans - a.scans || a.username.localeCompare(b.username),
      );
  },
);

const subscribeSchema = z.object({
  profileId: z.string().uuid(),
  email: z.string().trim().email().max(254),
  consent: z.literal(true),
});

/**
 * Public consent-gated email subscription capture.
 * Stores into profile_subscriptions; emails remain private to profile owner via RLS.
 */
export const subscribeToProfileFn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => subscribeSchema.parse(data))
  .handler(async ({ data }): Promise<{ ok: boolean; alreadySubscribed?: boolean }> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) throw new Error("Service unavailable");

    // Verify target profile exists and is publicly visible before inserting.
    const { data: pubProfile } = await admin
      .from("public_profiles" as "profiles")
      .select("id")
      .eq("id", data.profileId)
      .maybeSingle();
    if (!pubProfile) {
      throw new Error("Profile not found or unavailable.");
    }

    // Per-profile rate limit (fail closed when rejected).
    const rl = await redisRateLimit(`sub:${data.profileId}`, 20, 60);
    if (rl && !rl.allowed) {
      throw new Error("Too many subscription requests. Please try again shortly.");
    }

    const normalizedEmail = data.email.toLowerCase();
    const { error } = await admin.from("profile_subscriptions" as "profiles").insert({
      profile_id: data.profileId,
      email: normalizedEmail,
      consent: true,
      notify_updates: true,
    } as never);

    if (error) {
      if (error.code === "23505") {
        return { ok: true, alreadySubscribed: true };
      }
      throw new Error("Could not save subscription. Please try again.");
    }
    return { ok: true };
  });

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Owner-only CSV export of email subscribers for the caller's profiles.
 */
export const getMySubscribersCsvFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ count: number; csv: string }> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) return { count: 0, csv: "profile_username,email,consent,created_at\n" };

    const { data: myProfiles } = await admin
      .from("profiles")
      .select("id, username")
      .eq("user_id", context.userId);

    if (!myProfiles || myProfiles.length === 0) {
      return { count: 0, csv: "profile_username,email,consent,created_at\n" };
    }

    const idToUsername = new Map(myProfiles.map((p) => [p.id, p.username]));
    const profileIds = myProfiles.map((p) => p.id);

    const { data: subs } = await admin
      .from("profile_subscriptions" as "profiles")
      .select("profile_id, email, consent, created_at" as "*")
      .in("profile_id" as "id", profileIds)
      .order("created_at", { ascending: false });

    const rows = (subs ?? []) as unknown as Array<Record<string, unknown>>;
    const header = "profile_username,email,consent,created_at";
    const lines = rows.map((r) => {
      const pid = typeof r.profile_id === "string" ? r.profile_id : "";
      const uname = idToUsername.get(pid) ?? "";
      const email = typeof r.email === "string" ? r.email : "";
      const consent = r.consent ? "true" : "false";
      const createdAt = typeof r.created_at === "string" ? r.created_at : "";
      return [uname, email, consent, createdAt].map(escapeCsvCell).join(",");
    });

    return { count: rows.length, csv: [header, ...lines].join("\n") + "\n" };
  });

const setVerificationTierSchema = z.object({
  profileId: z.string().uuid(),
  tier: z.enum(["none", "blue", "gold"]),
  reason: z.string().trim().max(240).optional(),
});

/**
 * Admin AAL2-only verification tick grant/revoke mutation.
 * Enforces requireAal2 + admin role check in user_roles before updating profiles.
 */
export const setVerificationTierAdminFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => setVerificationTierSchema.parse(data))
  .handler(async ({ context, data }): Promise<{ ok: boolean; tier: "none" | "blue" | "gold" }> => {
    requireAal2(context);
    const admin = await getAdminClientIfConfigured();
    if (!admin) throw new Error("Service unavailable");

    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .eq("suspended", false)
      .maybeSingle();

    if (!roleRow) {
      throw new Error("Forbidden: admin role required");
    }

    const { error } = await admin
      .from("profiles")
      .update({
        verification_tier: data.tier,
        verified_reason: data.tier === "none" ? null : data.reason || null,
        verified_granted_by: data.tier === "none" ? null : context.userId,
        verified_granted_at: data.tier === "none" ? null : new Date().toISOString(),
      } as never)
      .eq("id", data.profileId);

    if (error) throw new Error(error.message);
    return { ok: true, tier: data.tier };
  });

/**
 * Authenticated, fail-soft welcome email sender (invoked once after signup/onboarding).
 * Graceful no-op when RESEND_API_KEY is not configured.
 */
export const sendWelcomeEmailFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ sent: boolean; skipped?: boolean }> => {
    try {
      const admin = await getAdminClientIfConfigured();
      if (!admin) return { sent: false, skipped: true };
      const { data: profile } = await admin
        .from("profiles")
        .select("username")
        .eq("user_id", context.userId)
        .maybeSingle();
      const { data: userData } = await admin.auth.admin.getUserById(context.userId);
      const email = userData?.user?.email;
      const username = profile?.username;
      if (!email || !username) return { sent: false, skipped: true };
      const { sendWelcomeEmail } = await import("@/lib/email-senders.server");
      const res = await sendWelcomeEmail(email, username);
      return { sent: res.sent, skipped: res.skipped };
    } catch {
      return { sent: false, skipped: true };
    }
  });

export interface ApprovedTestimonialRow {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  rating: number | null;
}

/**
 * Public read of approved real testimonials only (never returns pending rows).
 */
export const getApprovedTestimonialsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ApprovedTestimonialRow[]> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) return [];
    const { data, error } = await admin
      .from("testimonials" as "profiles")
      .select("id, name, role, quote, rating" as "*")
      .eq("approved" as "active", true)
      .order("created_at", { ascending: false })
      .limit(12);
    if (error || !data) return [];
    return (data as unknown as Array<Record<string, unknown>>).map((r) => ({
      id: String(r.id ?? ""),
      name: String(r.name ?? ""),
      role: typeof r.role === "string" ? r.role : null,
      quote: String(r.quote ?? ""),
      rating: typeof r.rating === "number" ? r.rating : null,
    }));
  },
);

const submitTestimonialSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().max(80).optional(),
  quote: z.string().trim().min(10).max(400),
  rating: z.number().int().min(1).max(5).optional(),
});

/**
 * Authenticated testimonial submission (always stored with approved = false).
 */
export const submitTestimonialFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => submitTestimonialSchema.parse(data))
  .handler(async ({ context, data }): Promise<{ ok: boolean }> => {
    const admin = await getAdminClientIfConfigured();
    if (!admin) throw new Error("Service unavailable");
    const { error } = await admin.from("testimonials" as "profiles").insert({
      user_id: context.userId,
      name: data.name,
      role: data.role || null,
      quote: data.quote,
      rating: data.rating ?? null,
      approved: false,
    } as never);
    if (error) throw new Error("Could not submit review.");
    return { ok: true };
  });

const approveTestimonialSchema = z.object({
  id: z.string().uuid(),
  approved: z.boolean(),
});

/**
 * Admin AAL2-only approve/reject testimonial mutation.
 */
export const setTestimonialApprovalAdminFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => approveTestimonialSchema.parse(data))
  .handler(async ({ context, data }): Promise<{ ok: boolean; approved: boolean }> => {
    requireAal2(context);
    const admin = await getAdminClientIfConfigured();
    if (!admin) throw new Error("Service unavailable");
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .eq("suspended", false)
      .maybeSingle();
    if (!roleRow) throw new Error("Forbidden: admin role required");
    const { error } = await admin
      .from("testimonials" as "profiles")
      .update({ approved: data.approved } as never)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true, approved: data.approved };
  });

export interface AdminTestimonialRow {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  approved: boolean;
  created_at: string;
}

/**
 * Admin AAL2-only list of all testimonials (pending and approved).
 */
export const listTestimonialsAdminFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminTestimonialRow[]> => {
    requireAal2(context);
    const admin = await getAdminClientIfConfigured();
    if (!admin) throw new Error("Service unavailable");
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .eq("suspended", false)
      .maybeSingle();
    if (!roleRow) throw new Error("Forbidden: admin role required");
    const { data, error } = await admin
      .from("testimonials" as "profiles")
      .select("id, name, role, quote, approved, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as AdminTestimonialRow[];
  });
