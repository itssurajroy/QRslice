-- Migration 0032: Verification Tier on Profiles (Blue & Gold Verified Tick)
-- Only admin/service_role can grant or revoke verification_tier. Users cannot self-assign.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verification_tier text NOT NULL DEFAULT 'none'
    CHECK (verification_tier IN ('none', 'blue', 'gold'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verified_granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verified_granted_at timestamptz;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verified_reason text;

-- Guard trigger preventing non-admin clients from changing verification_tier
CREATE OR REPLACE FUNCTION public.guard_verification_tier()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF (NEW.verification_tier IS DISTINCT FROM OLD.verification_tier
      OR NEW.verified_granted_by IS DISTINCT FROM OLD.verified_granted_by
      OR NEW.verified_granted_at IS DISTINCT FROM OLD.verified_granted_at
      OR NEW.verified_reason IS DISTINCT FROM OLD.verified_reason) THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND current_setting('role', true) IS DISTINCT FROM 'service_role'
       AND NOT EXISTS (
         SELECT 1 FROM public.user_roles r
         WHERE r.user_id = auth.uid() AND r.role = 'admin'
       ) THEN
      RAISE EXCEPTION 'Only administrators can modify verification tier';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_verification_tier ON public.profiles;
CREATE TRIGGER trg_guard_verification_tier
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_tier();

-- Idempotent Founder of QRslice gold tick for @suraj (if profile exists)
UPDATE public.profiles
SET
  verification_tier = 'gold',
  verified_reason = 'Founder of QRslice',
  verified_granted_at = COALESCE(verified_granted_at, now())
WHERE lower(username) = 'suraj'
  AND verification_tier IS DISTINCT FROM 'gold';
