-- Migration 0012: RLS authorization hardening (security audit slice 2)
-- Safe & idempotent. Apply after 0011 in the Supabase SQL editor.
--
-- 1. Products: the "public read products" policy applied to anon AND
--    authenticated, while authenticated holds a table-wide SELECT grant
--    (migration 0000). Any signed-in user could therefore read every
--    published paid product row including file_url, bypassing the anon
--    column grant from 0009. Restrict the public policy to anon (whose
--    column grant excludes file_url); owners still read their own rows
--    through "owner write products", and the public page / storefront
--    server functions query as anon or service_role.
DROP POLICY IF EXISTS "public read products" ON public.products;
CREATE POLICY "public read products" ON public.products
  FOR SELECT TO anon
  USING (
    status = 'published'
    AND public.profile_public(profile_id)
    AND public.profile_paid(profile_id)
  );

-- 2. Verification requests: the insert policy only checked
--    user_id = auth.uid(), so a user could file a request against another
--    creator's profile and insert it pre-approved (status = 'approved'
--    with reviewer fields set). Require profile ownership and a pending,
--    unreviewed row. Also drop the unused UPDATE/DELETE grants (no policy
--    allowed them, but least privilege should not rely on that alone).
DROP POLICY IF EXISTS "users can insert verification requests"
  ON public.verification_requests;
CREATE POLICY "users can insert verification requests"
  ON public.verification_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.owns_profile(profile_id)
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );
REVOKE UPDATE, DELETE ON public.verification_requests FROM authenticated;

-- 3. Dynamic QRs: campaign_id was a plain FK, so server functions that
--    accept a campaignId could link a QR to another profile's campaign
--    (cross-tenant integrity / IDOR). Enforce same-profile linkage in the
--    database so every write path is covered.
CREATE OR REPLACE FUNCTION public.dynamic_qrs_campaign_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.campaign_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.campaigns c
    WHERE c.id = NEW.campaign_id AND c.profile_id = NEW.profile_id
  ) THEN
    RAISE EXCEPTION 'Campaign does not belong to this profile';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS dynamic_qrs_campaign_guard_trg ON public.dynamic_qrs;
CREATE TRIGGER dynamic_qrs_campaign_guard_trg
  BEFORE INSERT OR UPDATE OF campaign_id, profile_id ON public.dynamic_qrs
  FOR EACH ROW EXECUTE FUNCTION public.dynamic_qrs_campaign_guard();

-- 4. Helper functions from migration 0003 kept the default EXECUTE grant
--    to PUBLIC. Revoke it and grant only the roles that need each helper:
--    anon needs the helpers used inside public-read RLS policies
--    (blocks public-read also calls owns_profile, which returns false
--    for anon because auth.uid() is null); my_plan is authenticated only.
REVOKE ALL ON FUNCTION public.account_active(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.owns_profile(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.profile_public(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.profile_paid(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.my_plan() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.account_active(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.profile_public(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.profile_paid(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owns_profile(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.my_plan()
  TO authenticated, service_role;
