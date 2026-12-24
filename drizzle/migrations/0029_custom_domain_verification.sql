-- Phase 7: Custom domain DNS verification records (owner-scoped RLS)
-- STATUS: Pending application to live Supabase database.

CREATE TABLE IF NOT EXISTS public.custom_domain_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain text NOT NULL UNIQUE,
  txt_token text NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_domain_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner manages custom domain verifications" ON public.custom_domain_verifications;
CREATE POLICY "owner manages custom domain verifications" ON public.custom_domain_verifications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_id AND p.user_id = auth.uid()
    )
  );
