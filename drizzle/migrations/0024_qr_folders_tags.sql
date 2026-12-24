-- Phase 2: Folders and tags for dynamic QR assignments
-- STATUS: Pending application to live Supabase database.
-- Additive only: preserves existing rows and owner-scoped RLS policies.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS folder text,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS idx_qr_assignments_folder
  ON public.qr_assignments (owner_profile_id, folder)
  WHERE folder IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_qr_assignments_tags_gin
  ON public.qr_assignments USING gin (tags);
