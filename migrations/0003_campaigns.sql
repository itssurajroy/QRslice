-- CAMPAIGNS MIGRATION
-- Defines public.campaigns table for organizing dynamic QRs and tracking UTM parameters

CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  utm_source text DEFAULT 'qrslice',
  utm_medium text DEFAULT 'qr',
  utm_campaign text,
  utm_term text,
  utm_content text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Add campaign_id to public.dynamic_qrs
ALTER TABLE public.dynamic_qrs
  ADD COLUMN IF NOT EXISTS campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS campaigns_profile_idx ON public.campaigns(profile_id);
CREATE INDEX IF NOT EXISTS campaigns_slug_idx ON public.campaigns(profile_id, slug);
CREATE INDEX IF NOT EXISTS dynamic_qrs_campaign_idx ON public.dynamic_qrs(campaign_id);

GRANT SELECT ON public.campaigns TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

-- Public can read active campaigns for UTM tracking / resolution
CREATE POLICY "public read active campaigns" ON public.campaigns
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- Owners can select, insert, update, delete their own campaigns
CREATE POLICY "owner select campaigns" ON public.campaigns
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

CREATE POLICY "owner insert campaigns" ON public.campaigns
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "owner update campaigns" ON public.campaigns
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "owner delete campaigns" ON public.campaigns
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));
