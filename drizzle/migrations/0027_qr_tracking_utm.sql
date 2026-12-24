-- Phase 5: Per-QR GA4 measurement ID, Meta Pixel ID, and default UTM params (paid plans)
-- STATUS: Pending application to live Supabase database.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS ga4_measurement_id text,
  ADD COLUMN IF NOT EXISTS meta_pixel_id text,
  ADD COLUMN IF NOT EXISTS utm_source text,
  ADD COLUMN IF NOT EXISTS utm_medium text,
  ADD COLUMN IF NOT EXISTS utm_campaign text;
