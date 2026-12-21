/**
 * Server-side plan gates for features the dashboard sells as paid.
 *
 * UI locks are not a security boundary: every server function that
 * creates or edits a paid feature re-checks the plan here, against the
 * profile row, before writing. Default is deny - a missing profile, an
 * unknown plan value, or a failed role lookup never grants access.
 * Platform admins are exempt, matching the dashboard, which shows them
 * Business privileges.
 */

type AdminClient = {
  from: (table: string) => any;
};

export async function isPlatformAdmin(
  supabaseAdmin: AdminClient,
  userId: string,
): Promise<boolean> {
  const { data: roleRow, error } = await supabaseAdmin
    .from("user_roles")
    .select("role, suspended")
    .eq("user_id", userId)
    .maybeSingle();
  return !error && roleRow?.role === "admin" && !roleRow?.suspended;
}

/**
 * Require an owned profile on the Business plan (or a platform admin).
 * Returns the profile row. Throws with a user-facing upgrade message
 * for Free/Pro, and an authorization error for a profile the caller
 * does not own.
 */
export async function requireBusinessProfile(
  supabaseAdmin: AdminClient,
  userId: string,
  profileId: string,
  featureLabel: string,
): Promise<{ id: string; user_id: string; plan: string }> {
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, user_id, plan")
    .eq("id", profileId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!profile) throw new Error("Unauthorized or profile not found");
  if (profile.plan === "business") return profile;
  if (await isPlatformAdmin(supabaseAdmin, userId)) return profile;
  throw new Error(
    `${featureLabel} is a Business feature (₹299/month). Upgrade to Business to use it.`,
  );
}

/**
 * Analytics history window by plan: Free includes basic counts for the
 * last 7 days; full history is a Pro feature. Mirrors the QR scan
 * entitlement in qr.functions.ts so page and QR analytics agree.
 */
export async function allowedAnalyticsDays(
  supabaseAdmin: AdminClient,
  userId: string,
  plan: string | null | undefined,
  requestedDays: number,
): Promise<number> {
  const requested = Math.min(365, Math.max(1, Math.floor(requestedDays) || 7));
  if (plan === "pro" || plan === "business") return requested;
  if (await isPlatformAdmin(supabaseAdmin, userId)) return requested;
  return Math.min(requested, 7);
}
