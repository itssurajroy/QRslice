-- Phase 4: Geo + device targeting and A/B split redirect rules (JSONB)
-- STATUS: Pending application to live Supabase database.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS redirect_rules jsonb NOT NULL DEFAULT '{}'::jsonb;
