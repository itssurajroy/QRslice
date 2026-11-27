-- Migration 0007: Verified Badges (Blue & Gold)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_badge text DEFAULT 'none' CHECK (verified_badge IN ('none', 'blue', 'gold'));
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_category text;

-- Verification applications table for creators applying for blue verified badge
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_badge text NOT NULL DEFAULT 'blue' CHECK (requested_badge IN ('blue', 'gold')),
  category text NOT NULL,
  evidence_url text,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS verification_requests_profile_idx ON public.verification_requests(profile_id);
CREATE INDEX IF NOT EXISTS verification_requests_status_idx ON public.verification_requests(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.verification_requests TO authenticated;
GRANT ALL ON public.verification_requests TO service_role;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can view own verification requests" ON public.verification_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "users can insert verification requests" ON public.verification_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
