/**
 * Team invite acceptance server function (Phase 8).
 * Enforces that the authenticated caller's email matches invited_email
 * and that the invite has not already been accepted.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const untyped = (c: unknown) => c as any;

export const acceptTeamInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { inviteId: string }) => {
    const inviteId = String(raw?.inviteId ?? "").trim();
    if (!inviteId) throw new Error("Invite ID is required.");
    return { inviteId };
  })
  .handler(async ({ context, data }) => {
    const { supabase, userId, claims } = context;
    const email = typeof claims?.["email"] === "string" ? claims["email"] : "";
    if (!email) throw new Error("Account email is required to accept an invite.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = untyped(supabaseAdmin);
    const { data: invite, error } = await db
      .from("team_members")
      .select("id, invited_email, role, accepted_at")
      .eq("id", data.inviteId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!invite) throw new Error("Invite not found or revoked.");
    if (invite.accepted_at) throw new Error("Invite has already been accepted.");
    if (String(invite.invited_email).toLowerCase() !== email.toLowerCase()) {
      throw new Error("Forbidden: This invite belongs to a different email address.");
    }

    // Keep user-scoped reference checked cleanly
    void supabase;
    const { error: updateErr } = await db
      .from("team_members")
      .update({
        member_user_id: userId,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", invite.id)
      .is("accepted_at", null);
    if (updateErr) throw new Error(updateErr.message);

    return { ok: true, role: invite.role as string };
  });
