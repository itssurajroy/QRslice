-- DYNAMIC QRS MIGRATION
-- Defines public.dynamic_qrs table for editable redirect QR codes

CREATE TABLE IF NOT EXISTS public.dynamic_qrs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  destination_url text NOT NULL,
  title text NOT NULL DEFAULT 'Untitled QR',
  qr_style jsonb DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT code_format CHECK (code ~ '^[a-zA-Z0-9_-]{3,64}$')
);

CREATE INDEX IF NOT EXISTS dynamic_qrs_profile_idx ON public.dynamic_qrs(profile_id);
CREATE INDEX IF NOT EXISTS dynamic_qrs_code_idx ON public.dynamic_qrs(code);

GRANT SELECT ON public.dynamic_qrs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dynamic_qrs TO authenticated;
GRANT ALL ON public.dynamic_qrs TO service_role;

ALTER TABLE public.dynamic_qrs ENABLE ROW LEVEL SECURITY;

-- Public can read active dynamic QRs for redirection
CREATE POLICY "public read active dynamic_qrs" ON public.dynamic_qrs
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- Owners can select, insert, update, delete their own dynamic QRs
CREATE POLICY "owner select dynamic_qrs" ON public.dynamic_qrs
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

CREATE POLICY "owner insert dynamic_qrs" ON public.dynamic_qrs
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "owner update dynamic_qrs" ON public.dynamic_qrs
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "owner delete dynamic_qrs" ON public.dynamic_qrs
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

-- TELEMETRY SCANS TABLE
-- Non-blocking telemetry table capturing QR scans, timestamps, devices, and referrers
CREATE TABLE IF NOT EXISTS public.dynamic_qr_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_id uuid REFERENCES public.dynamic_qrs(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL,
  user_agent text,
  device_type text,
  referrer text,
  ip_hash text,
  scanned_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dynamic_qr_scans_qr_idx ON public.dynamic_qr_scans(qr_id);
CREATE INDEX IF NOT EXISTS dynamic_qr_scans_profile_idx ON public.dynamic_qr_scans(profile_id);
CREATE INDEX IF NOT EXISTS dynamic_qr_scans_ip_hash_idx ON public.dynamic_qr_scans(ip_hash);

GRANT SELECT ON public.dynamic_qr_scans TO authenticated;
GRANT ALL ON public.dynamic_qr_scans TO service_role;

ALTER TABLE public.dynamic_qr_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner select dynamic_qr_scans" ON public.dynamic_qr_scans
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));
