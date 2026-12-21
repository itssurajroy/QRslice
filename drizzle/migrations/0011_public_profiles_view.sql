-- Migration 0011: Restrict direct anon read on public.profiles & create public_profiles VIEW
-- Ensures anon cannot list user_id or upi_id from public.profiles.

REVOKE SELECT ON public.profiles FROM anon;

DROP POLICY IF EXISTS "public read profiles" ON public.profiles;
CREATE POLICY "owner read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND public.account_active(user_id));

DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles AS
SELECT
  id,
  username,
  display_name,
  bio,
  avatar_url,
  theme,
  background,
  instagram,
  youtube,
  x_url,
  linkedin,
  plan,
  custom_domain,
  qr_color,
  remove_branding,
  verified_badge,
  verified_at,
  verified_category,
  created_at,
  updated_at
FROM public.profiles
WHERE active = true AND public.account_active(user_id);

REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;
