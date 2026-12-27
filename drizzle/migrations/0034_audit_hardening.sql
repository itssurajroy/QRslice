-- Forward-only security hardening migration (audit 2026-12-27)
-- 1) Lock search_path on SECURITY DEFINER functions from 0031 & 0032
-- 2) Require non-suspended admin + AAL2 in guard_verification_tier()
-- 3) Revoke execute on trigger functions from PUBLIC, anon, authenticated
-- 4) Scope testimonials_insert_unapproved policy to authenticated owners

CREATE OR REPLACE FUNCTION public.prevent_self_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner uuid;
BEGIN
  SELECT p.user_id INTO v_owner FROM public.profiles p WHERE p.id = NEW.profile_id;
  IF v_owner IS NOT NULL AND v_owner = NEW.follower_id THEN
    RAISE EXCEPTION 'Cannot follow your own profile';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_profile_follower_count(p_profile_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*)::bigint FROM public.follows f WHERE f.profile_id = p_profile_id;
$$;

CREATE OR REPLACE FUNCTION public.guard_verification_tier()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.verification_tier IS DISTINCT FROM OLD.verification_tier THEN
    IF current_setting('role', true) = 'service_role' THEN
      RETURN NEW;
    END IF;
    IF NOT (
      EXISTS (
        SELECT 1 FROM public.user_roles r
        WHERE r.user_id = auth.uid()
          AND r.role = 'admin'
          AND NOT COALESCE(r.suspended, false)
      )
      AND COALESCE(auth.jwt()->>'aal', 'aal1') = 'aal2'
    ) THEN
      RAISE EXCEPTION 'Only non-suspended AAL2 admins can modify verification_tier';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_self_follow() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_verification_tier() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS testimonials_insert_unapproved ON public.testimonials;
CREATE POLICY testimonials_insert_unapproved
  ON public.testimonials
  FOR INSERT
  TO authenticated
  WITH CHECK (approved = false AND user_id = auth.uid());
