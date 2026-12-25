import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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
  verificationTier: "none" | "blue" | "gold";
  verifiedReason: string | null;
}

/**
 * Public leaderboard backed by real Supabase profiles & follows counts.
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
    const { data: followRows } = await admin
      .from("follows" as "profiles")
      .select("profile_id" as "*");

    const counts = new Map<string, number>();
    if (Array.isArray(followRows)) {
      for (const f of followRows as unknown as Array<Record<string, unknown>>) {
        const pid = typeof f.profile_id === "string" ? f.profile_id : null;
        if (pid) counts.set(pid, (counts.get(pid) ?? 0) + 1);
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
          followers: counts.get(id) ?? 0,
          verificationTier: tier,
          verifiedReason: typeof p.verified_reason === "string" ? p.verified_reason : null,
        };
      })
      .filter((r) => r.username.length > 0)
      .sort((a, b) => b.followers - a.followers || a.username.localeCompare(b.username));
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
