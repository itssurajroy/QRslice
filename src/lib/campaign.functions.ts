import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { generateCampaignSlug } from "@/lib/campaigns";

export interface CreateCampaignInput {
  profileId: string;
  name: string;
  slug?: string;
  description?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  is_active?: boolean;
}

export interface UpdateCampaignInput {
  id: string;
  profileId: string;
  name?: string;
  slug?: string;
  description?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  is_active?: boolean;
}

export interface DeleteCampaignInput {
  id: string;
  profileId: string;
}

export interface AssignQrToCampaignInput {
  qrId: string;
  profileId: string;
  campaignId: string | null;
}

/**
 * Lists all campaigns for an authenticated creator profile.
 */
export const listCampaignsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: { profileId: string }) => ({
    profileId: String(d.profileId),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!profile) throw new Error("Unauthorized or profile not found");

    let campaigns: any[] = [];
    try {
      const { data: records, error } = await supabaseAdmin
        .from("campaigns")
        .select("*")
        .eq("profile_id", data.profileId)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("campaigns query error:", error.message);
        return [];
      }
      campaigns = records ?? [];
    } catch {
      return [];
    }
    return campaigns;
  });

/**
 * Creates a new campaign with UTM configuration for tracking.
 */
export const createCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: CreateCampaignInput) => {
    const name = String(d.name ?? "").trim();
    if (!name) throw new Error("Campaign name is required");
    const slug = d.slug?.trim() ? generateCampaignSlug(d.slug) : generateCampaignSlug(name);
    return {
      profileId: String(d.profileId),
      name: name.slice(0, 100),
      slug,
      description: d.description ? String(d.description).trim().slice(0, 500) : null,
      utm_source: d.utm_source ? String(d.utm_source).trim() : "qrslice",
      utm_medium: d.utm_medium ? String(d.utm_medium).trim() : "qr",
      utm_campaign: d.utm_campaign ? String(d.utm_campaign).trim() : slug,
      utm_term: d.utm_term ? String(d.utm_term).trim() : null,
      utm_content: d.utm_content ? String(d.utm_content).trim() : null,
      is_active: typeof d.is_active === "boolean" ? d.is_active : true,
    };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!profile) throw new Error("Unauthorized or profile not found");
    // Campaigns are a Business feature in the dashboard; enforce it
    // here too so the API cannot be used to bypass the UI lock.
    const { requireBusinessProfile } = await import("./plan-gate.server");
    await requireBusinessProfile(
      supabaseAdmin,
      context.userId,
      data.profileId,
      "Marketing campaigns",
    );

    const { data: created, error } = await supabaseAdmin
      .from("campaigns")
      .insert({
        profile_id: data.profileId,
        name: data.name,
        slug: data.slug,
        description: data.description,
        utm_source: data.utm_source,
        utm_medium: data.utm_medium,
        utm_campaign: data.utm_campaign,
        utm_term: data.utm_term,
        utm_content: data.utm_content,
        is_active: data.is_active,
      })
      .select()
      .single();

    if (error) throw error;
    return created;
  });

/**
 * Updates an existing campaign.
 */
export const updateCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: UpdateCampaignInput) => ({
    id: String(d.id),
    profileId: String(d.profileId),
    name: d.name ? String(d.name).trim().slice(0, 100) : undefined,
    slug: d.slug ? generateCampaignSlug(d.slug) : undefined,
    description:
      d.description !== undefined
        ? d.description
          ? String(d.description).trim().slice(0, 500)
          : null
        : undefined,
    utm_source:
      d.utm_source !== undefined ? (d.utm_source ? String(d.utm_source).trim() : null) : undefined,
    utm_medium:
      d.utm_medium !== undefined ? (d.utm_medium ? String(d.utm_medium).trim() : null) : undefined,
    utm_campaign:
      d.utm_campaign !== undefined
        ? d.utm_campaign
          ? String(d.utm_campaign).trim()
          : null
        : undefined,
    utm_term:
      d.utm_term !== undefined ? (d.utm_term ? String(d.utm_term).trim() : null) : undefined,
    utm_content:
      d.utm_content !== undefined
        ? d.utm_content
          ? String(d.utm_content).trim()
          : null
        : undefined,
    is_active: typeof d.is_active === "boolean" ? d.is_active : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!profile) throw new Error("Unauthorized or profile not found");
    const { requireBusinessProfile } = await import("./plan-gate.server");
    await requireBusinessProfile(
      supabaseAdmin,
      context.userId,
      data.profileId,
      "Marketing campaigns",
    );

    const updates: Database["public"]["Tables"]["campaigns"]["Update"] = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.slug !== undefined) updates.slug = data.slug;
    if (data.description !== undefined) updates.description = data.description;
    if (data.utm_source !== undefined) updates.utm_source = data.utm_source;
    if (data.utm_medium !== undefined) updates.utm_medium = data.utm_medium;
    if (data.utm_campaign !== undefined) updates.utm_campaign = data.utm_campaign;
    if (data.utm_term !== undefined) updates.utm_term = data.utm_term;
    if (data.utm_content !== undefined) updates.utm_content = data.utm_content;
    if (data.is_active !== undefined) updates.is_active = data.is_active;

    const { data: updated, error } = await supabaseAdmin
      .from("campaigns")
      .update(updates)
      .eq("id", data.id)
      .eq("profile_id", data.profileId)
      .select()
      .single();

    if (error) throw error;
    return updated;
  });

/**
 * Deletes a campaign.
 */
export const deleteCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: DeleteCampaignInput) => ({
    id: String(d.id),
    profileId: String(d.profileId),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!profile) throw new Error("Unauthorized or profile not found");

    const { error } = await supabaseAdmin
      .from("campaigns")
      .delete()
      .eq("id", data.id)
      .eq("profile_id", data.profileId);

    if (error) throw error;
    return { ok: true, id: data.id };
  });

/**
 * Assigns or unassigns a dynamic QR to a campaign.
 */
export const assignQrToCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: AssignQrToCampaignInput) => ({
    qrId: String(d.qrId),
    profileId: String(d.profileId),
    campaignId: d.campaignId ? String(d.campaignId) : null,
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id")
      .eq("id", data.profileId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!profile) throw new Error("Unauthorized or profile not found");
    const { requireBusinessProfile } = await import("./plan-gate.server");
    await requireBusinessProfile(
      supabaseAdmin,
      context.userId,
      data.profileId,
      "Marketing campaigns",
    );

    // The service-role update below bypasses RLS, so verify ownership of
    // both sides explicitly: the QR and (when assigning) the campaign
    // must belong to this profile, never another creator's.
    const { data: ownedQr, error: qrError } = await supabaseAdmin
      .from("dynamic_qrs")
      .select("id")
      .eq("id", data.qrId)
      .eq("profile_id", data.profileId)
      .maybeSingle();
    if (qrError) throw qrError;
    if (!ownedQr) throw new Error("Dynamic QR not found for this profile");

    if (data.campaignId !== null) {
      const { data: ownedCampaign, error: campaignError } = await supabaseAdmin
        .from("campaigns")
        .select("id")
        .eq("id", data.campaignId)
        .eq("profile_id", data.profileId)
        .maybeSingle();
      if (campaignError) throw campaignError;
      if (!ownedCampaign) throw new Error("Campaign not found for this profile");
    }

    const { data: updated, error } = await supabaseAdmin
      .from("dynamic_qrs")
      .update({ campaign_id: data.campaignId })
      .eq("id", data.qrId)
      .eq("profile_id", data.profileId)
      .select()
      .single();

    if (error) throw error;
    return updated;
  });
